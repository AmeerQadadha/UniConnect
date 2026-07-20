import fs from "node:fs/promises";
import OpenAI from "openai";
import { config } from "../config/env.js";
import { query } from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import { extractPlainTextFromCvBuffer } from "./cvAnalysisService.js";
import { resolveCvDiskPathFromRow } from "./studentService.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * @param {string} text
 * @param {number} max
 */
function truncate(text, max) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max)}...`;
}

/**
 * Heuristics for contact/profile markers in extracted CV text.
 * @param {string} text
 */
function detectProfileSignals(text) {
  const raw = String(text || "");
  const lower = raw.toLowerCase();
  const compact = lower.replace(/\s+/g, " ");
  const squashed = lower.replace(/\s+/g, "");
  return {
    hasEmailToken:
      /\bemail\b/.test(compact) ||
      /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(raw),
    hasLinkedInToken:
      /\blinked\s*in\b|\blinkedin\b/.test(compact) ||
      squashed.includes("linkedin") ||
      compact.includes("linkedin.com"),
    hasGitHubToken:
      /\bgit\s*hub\b|\bgithub\b/.test(compact) ||
      squashed.includes("github") ||
      compact.includes("github.com"),
    hasPortfolioToken:
      /\bportfolio\b|\bbehance\b|\bdribbble\b|\bgitlab\b/.test(compact),
    hasUrlLikeText:
      /https?:\/\//i.test(raw) ||
      /\bwww\./i.test(raw) ||
      /\.[a-z]{2,}(\/|$)/i.test(raw),
  };
}

/**
 * Heuristics for whether the CV is technical/programming oriented.
 * @param {string} text
 */
function detectTechnicalSignals(text) {
  const compact = String(text || "").toLowerCase().replace(/\s+/g, " ");
  const technicalPatterns = [
    /\bsoftware\b/,
    /\bdeveloper\b/,
    /\bprogrammer\b/,
    /\bengineering\b/,
    /\bcomputer science\b/,
    /\bweb\b/,
    /\bfrontend\b/,
    /\bbackend\b/,
    /\bfull[- ]?stack\b/,
    /\bdevops\b/,
    /\bcloud\b/,
    /\bcyber\b/,
    /\bmachine learning\b/,
    /\bdata science\b/,
    /\bpython\b|\bjava\b|\bjavascript\b|\btypescript\b|\bc\+\+\b|\breact\b|\bnode\b/,
  ];
  const matched = technicalPatterns.filter((re) => re.test(compact)).length;
  return {
    technicalLikely: matched >= 2,
    matchedSignals: matched,
  };
}

/**
 * @param {{ notes?: unknown, atsReadability?: unknown, internshipReadiness?: unknown }} parsed
 * @param {{ technicalLikely?: boolean }} [opts]
 */
function normalizeNotes(parsed, opts = {}) {
  const base = Array.isArray(parsed?.notes)
    ? parsed.notes.map((n) => String(n).trim()).filter(Boolean)
    : [];
  const technicalLikely = Boolean(opts.technicalLikely);
  const ats = String(parsed?.atsReadability || "").trim();
  const readiness = String(parsed?.internshipReadiness || "").trim();

  if (ats) base.push(`ATS readability: ${ats}.`);
  if (readiness) base.push(`Internship readiness: ${readiness}.`);

  const deduped = [];
  const seen = new Set();
  for (const line of base) {
    if (!technicalLikely && /\bmissing\b.*\bgithub\b|\bgithub\b.*\bmissing\b/i.test(line)) {
      continue;
    }
    const key = line.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(line);
  }
  return deduped.slice(0, 12);
}

/**
 * @param {string} studentId
 * @param {string | undefined} cvFileId
 */
async function getStudentCvRow(studentId, cvFileId) {
  if (cvFileId) {
    if (!UUID_RE.test(cvFileId)) {
      throw new AppError(400, "INVALID_CV_FILE_ID", "cvFileId must be a valid UUID.");
    }
    const { rows } = await query(
      `SELECT id, student_id, file_name, mime_type, uploaded_at
       FROM cv_files
       WHERE student_id = $1::uuid AND id = $2::uuid
       LIMIT 1`,
      [studentId, cvFileId]
    );
    return rows[0] || null;
  }

  const { rows } = await query(
    `SELECT id, student_id, file_name, mime_type, uploaded_at
     FROM cv_files
     WHERE student_id = $1::uuid
     ORDER BY is_primary DESC NULLS LAST, uploaded_at DESC
     LIMIT 1`,
    [studentId]
  );
  return rows[0] || null;
}

/**
 * Generate concise AI notes for one student's CV.
 * @param {{ studentId: string, cvFileId?: string }} input
 */
export async function generateCvAiNotesForStudent(input) {
  if (!config.openaiApiKey) {
    throw new AppError(
      503,
      "AI_NOT_CONFIGURED",
      "AI CV notes are currently unavailable. OPENAI_API_KEY is not configured."
    );
  }

  const row = await getStudentCvRow(input.studentId, input.cvFileId);
  if (!row) {
    throw new AppError(404, "CV_NOT_FOUND", "No CV found for this student.");
  }

  let buffer;
  try {
    buffer = await fs.readFile(resolveCvDiskPathFromRow(row));
  } catch {
    throw new AppError(404, "CV_FILE_NOT_FOUND", "CV file is not available on server disk.");
  }

  const plainText = await extractPlainTextFromCvBuffer(buffer, row.mime_type, row.file_name);
  if (!plainText) {
    throw new AppError(
      422,
      "CV_TEXT_NOT_EXTRACTED",
      "Could not extract readable text from this CV. Upload a text-based PDF or DOCX."
    );
  }

  const client = new OpenAI({ apiKey: config.openaiApiKey });
  const model = config.openaiModel || "gpt-4o-mini";
  const cvExcerpt = truncate(plainText, 14000);
  const profileSignals = detectProfileSignals(plainText);
  const technicalSignals = detectTechnicalSignals(plainText);

  try {
    const completion = await client.chat.completions.create({
      model,
      temperature: 0.2,
      max_tokens: 700,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are an internship CV reviewer. Produce concise, practical feedback for a student CV. " +
            "Focus on CV structure and formatting, missing sections, education placement, technical projects, ATS friendliness, " +
            "achievement wording, skills relevance, and portfolio/GitHub presence. " +
            "When checking portfolio/GitHub presence, detect links even if they appear as plain words (not clickable), such as " +
            "\"linkedin\", \"linked in\", \"github\", \"portfolio\", \"behance\", \"gitlab\", \"http\", \"www\", \"linkedin.com\", \"github.com\". " +
            "If CV text contains headings like \"Email LinkedIn GitHub\" with URL-like values, treat those profiles as present and do not mark them missing. " +
            "If technicalLikely=true, check GitHub presence and add a missing GitHub note if absent. " +
            "If technicalLikely=false, do NOT require GitHub; prefer checking LinkedIn/portfolio/general profile links instead. " +
            "Return ONLY JSON with shape: {\"notes\": string[], \"atsReadability\": \"Good|Medium|Poor\", \"internshipReadiness\": \"High|Medium|Low\"}. " +
            "Each note must be short action-oriented text similar to: " +
            "\"Move Education above Experience.\", \"Add 1-2 technical projects.\", \"Include measurable achievements.\", \"Missing GitHub or LinkedIn link.\"",
        },
        {
          role: "user",
          content:
            `Analyze this student CV and generate short internship-readiness insights. ` +
            `Also check for URL-like tokens and profile words (e.g., linkedin, github, portfolio) even if links are not clickable.\n\n` +
            `Detected technical signals: ${JSON.stringify(technicalSignals)}\n` +
            `Detected text markers (from parser): ${JSON.stringify(profileSignals)}\n\n` +
            `CV text:\n${cvExcerpt}`,
        },
      ],
    });

    const raw = completion.choices?.[0]?.message?.content;
    if (!raw) {
      throw new AppError(502, "AI_EMPTY_RESPONSE", "OpenAI returned an empty response.");
    }

    /** @type {{ notes?: unknown, atsReadability?: unknown, internshipReadiness?: unknown }} */
    const parsed = JSON.parse(raw);
    const notes = normalizeNotes(parsed, { technicalLikely: technicalSignals.technicalLikely });
    if (notes.length === 0) {
      throw new AppError(502, "AI_NOTES_PARSE_FAILED", "Could not parse AI notes response.");
    }

    return {
      cvFileId: row.id,
      fileName: row.file_name,
      model,
      notes,
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(502, "AI_NOTES_FAILED", "Could not generate AI CV notes right now.");
  }
}
