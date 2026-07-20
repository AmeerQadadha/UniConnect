/**
 * cvAnalysisService.js
 * =================================================================
 * Reads an uploaded CV from disk, extracts plain text, runs the
 * deterministic rule-based analyzer, and persists the structured
 * profile + skill links back to the database.
 *
 * PRIVACY NOTE
 * ------------
 * CV content is analyzed locally by `cvRuleAnalyzer.js`. No CV text,
 * resume text, candidate information, or job-fit data is ever sent
 * to OpenAI or any external AI provider from this module.
 *
 * The OpenAI API (when configured) is reserved for unrelated optional
 * features only — e.g. internship-recommendation reranking. It is
 * never used to judge, score, or summarize CVs.
 */

import fs from "node:fs/promises";
import { createRequire } from "node:module";
import mammoth from "mammoth";
import { query, withTransaction } from "../config/db.js";
import { canonicalSkillName } from "../utils/skillCanonical.js";
import { resolveCvDiskPathFromRow } from "./studentService.js";
import { analyzeCvText } from "./cvRuleAnalyzer.js";

const require = createRequire(import.meta.url);
/** @type {(b: Buffer) => Promise<{ text: string }>} */
const pdfParse = require("pdf-parse");

const ANALYZER_TAG = "rules-v1";

/**
 * Extract plain text from a PDF / DOCX buffer.
 * Used by upload + re-analyze flows.
 * @param {Buffer} buffer
 * @param {string|null|undefined} mimeType
 * @param {string|null|undefined} fileName
 */
export async function extractPlainTextFromCvBuffer(buffer, mimeType, fileName) {
  const mime = String(mimeType || "").toLowerCase();
  const name = String(fileName || "").toLowerCase();
  if (mime.includes("pdf") || name.endsWith(".pdf")) {
    const data = await pdfParse(buffer);
    return String(data?.text || "").trim();
  }
  if (mime.includes("wordprocessingml") || name.endsWith(".docx")) {
    const { value } = await mammoth.extractRawText({ buffer });
    return String(value || "").trim();
  }
  if (mime.includes("msword") || name.endsWith(".doc")) {
    return "";
  }
  return "";
}

/**
 * Resolve or create a skill row. Always looks up case-insensitively first so CV skills
 * join the same UUIDs as `internship_skills` (PostgreSQL UNIQUE on `name` is case-sensitive).
 * @param {string} name
 */
async function ensureSkillIdByName(name) {
  const trimmed = String(name).trim().slice(0, 120);
  if (!trimmed) return null;
  const label = canonicalSkillName(trimmed);
  if (!label) return null;
  const { rows: existing } = await query(
    `SELECT id FROM skills WHERE LOWER(TRIM(name)) = LOWER(TRIM($1)) LIMIT 1`,
    [label]
  );
  if (existing[0]?.id) return String(existing[0].id);
  const { rows: ins } = await query(
    `INSERT INTO skills (name) VALUES ($1)
     ON CONFLICT (name) DO UPDATE SET name = skills.name
     RETURNING id`,
    [label]
  );
  return ins[0]?.id ? String(ins[0].id) : null;
}

/**
 * @param {string} cvFileId
 * @param {object} parsed   Output of analyzeCvText()
 * @param {string} analyzer Tag identifying which analyzer produced it (e.g. "rules-v1")
 */
async function persistAnalysis(cvFileId, parsed, analyzer) {
  const now = new Date().toISOString();
  const analysisJson = {
    fieldOfStudy: parsed.fieldOfStudy,
    summary: parsed.summary,
    skills: Array.isArray(parsed.skills) ? parsed.skills : [],
    internshipTypePreference: parsed.internshipTypePreference,
    locationPreferences: Array.isArray(parsed.locationPreferences) ? parsed.locationPreferences : [],
    languages: Array.isArray(parsed.languages) ? parsed.languages : [],
    experienceYears: Number(parsed.experienceYears) || 0,
    educationLevel: parsed.educationLevel || "Unknown",
    certifications: Array.isArray(parsed.certifications) ? parsed.certifications : [],
    model: analyzer,
    promptVersion: 1,
    extractedAt: now,
  };

  const skillNames = [...new Set(analysisJson.skills.map((s) => String(s).trim()).filter(Boolean))];
  const skillIds = [];
  for (const n of skillNames.slice(0, 40)) {
    const id = await ensureSkillIdByName(n);
    if (id) skillIds.push(id);
  }

  await withTransaction(async (client) => {
    await client.query(`DELETE FROM cv_file_skills WHERE cv_file_id = $1::uuid`, [cvFileId]);
    for (const sid of [...new Set(skillIds)]) {
      await client.query(
        `INSERT INTO cv_file_skills (cv_file_id, skill_id) VALUES ($1::uuid, $2::uuid)
         ON CONFLICT (cv_file_id, skill_id) DO NOTHING`,
        [cvFileId, sid]
      );
    }
    await client.query(
      `UPDATE cv_files
       SET analysis_json = $2::jsonb,
           analyzed_at = now(),
           analysis_error = NULL,
           analysis_version = 1
       WHERE id = $1::uuid`,
      [cvFileId, JSON.stringify(analysisJson)]
    );
  });
}

/**
 * Reads CV from disk, extracts text, runs rule-based analysis,
 * updates cv_files + cv_file_skills.
 * @param {string} cvFileId
 */
export async function runCvAnalysisForFileId(cvFileId) {
  const { rows } = await query(
    `SELECT id, student_id, file_name, mime_type FROM cv_files WHERE id = $1::uuid`,
    [cvFileId]
  );
  if (rows.length === 0) {
    return;
  }
  const row = rows[0];
  const diskPath = resolveCvDiskPathFromRow(row);
  let buffer;
  try {
    buffer = await fs.readFile(diskPath);
  } catch {
    await query(`UPDATE cv_files SET analysis_error = $2, analyzed_at = now() WHERE id = $1::uuid`, [
      cvFileId,
      "CV file is not available on disk for analysis.",
    ]);
    return;
  }

  const plain = await extractPlainTextFromCvBuffer(buffer, row.mime_type, row.file_name);
  if (!plain) {
    await query(`UPDATE cv_files SET analysis_error = $2, analyzed_at = now() WHERE id = $1::uuid`, [
      cvFileId,
      "Could not extract text from this file type, or the document is empty.",
    ]);
    return;
  }

  try {
    const parsed = analyzeCvText(plain);
    await persistAnalysis(cvFileId, parsed, ANALYZER_TAG);
  } catch (err) {
    const msg = err instanceof Error ? err.message.slice(0, 500) : "Analysis failed";
    await query(`UPDATE cv_files SET analysis_error = $2, analyzed_at = now() WHERE id = $1::uuid`, [
      cvFileId,
      msg,
    ]);
    console.error("[cv-analysis]", cvFileId, err);
  }
}

/**
 * Fire-and-forget background analysis (non-blocking for upload response).
 * Always runs — no AI key required, since analysis is rule-based.
 * @param {string} cvFileId
 */
export function queueCvAnalysis(cvFileId) {
  setImmediate(() => {
    runCvAnalysisForFileId(cvFileId).catch((e) => console.error("[cv-analysis] queue", cvFileId, e));
  });
}
