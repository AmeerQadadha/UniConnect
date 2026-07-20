import OpenAI from "openai";
import { config } from "../config/env.js";

const MODEL = () => config.openaiModel || "gpt-4o-mini";

/**
 * Truncate noisy description/requirements text for prompts.
 * @param {string} text
 * @param {number} max
 */
function excerpt(text, max) {
  const s = String(text || "")
    .replace(/\s+/g, " ")
    .trim();
  if (s.length <= max) return s;
  return `${s.slice(0, max)}…`;
}

/**
 * @typedef {{ internshipId: string, title?: string, companyName?: string, internshipType?: string, location?: string, snippet?: string }} CandidateCard
 */

/**
 * @typedef {{ internshipId: string, score: number, skillOverlap: number, internshipTypeMatch: boolean, matchedSkills?: string[] }} RuleItem
 */

/**
 * Uses OpenAI to rerank internships for a student. Only returns internshipIds that were supplied.
 *
 * @param {object} input
 * @param {Record<string, unknown>} input.studentBrief
 * @param {CandidateCard[]} input.candidates
 * @param {number} [input.pickTopN] internships the model must return (best-first), capped by candidate count
 * @returns {Promise<{ internshipId: string, score: number }[] | null>} null when skipped or failure
 */
export async function rerankInternshipsWithOpenAi(input) {
  const key = config.openaiApiKey;
  if (!key || !config.openRecommendationAiRerank) {
    return null;
  }

  const { studentBrief, candidates, pickTopN = 5 } = input;
  if (!candidates?.length) return null;

  const wanted = Math.min(candidates.length, Math.max(1, Math.round(Number(pickTopN)) || 5));

  const allowed = new Set(candidates.map((c) => String(c.internshipId)));
  const client = new OpenAI({ apiKey: key });

  const studentJson = JSON.stringify(studentBrief).slice(0, 6000);
  const listingJson = JSON.stringify(
    candidates.map((c) => ({
      id: String(c.internshipId),
      title: excerpt(c.title, 220),
      company: excerpt(c.companyName, 120),
      type: String(c.internshipType || ""),
      location: excerpt(c.location, 80),
      text: excerpt(c.snippet, 650),
    })),
    null,
    0
  );

  try {
    const completion = await client.chat.completions.create({
      model: MODEL(),
      temperature: 0.25,
      max_tokens: 1200,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You analyze internship listings for ONE student by fit (skills, major/field, work arrangement, geography). " +
            `Choose the student's SINGLE BEST internships from the candidates: return EXACTLY min(${wanted}, number of candidates) items in rankings — ` +
            "best match first with the highest numeric score. Lower positions get lower scores. " +
            "Return ONLY JSON: {\"rankings\":[{\"internshipId\":\"uuid\",\"score\":1-100},...]} " +
            "Each internshipId MUST appear at most once and MUST equal an id field from the candidate list — never invent ids.",
        },
        {
          role: "user",
          content: `Return the top ${wanted} internships for this student (or fewer only if fewer candidates).\n\nStudent profile JSON:\n${studentJson}\n\nOpen internship candidates:\n${listingJson}`,
        },
      ],
    });

    const raw = completion.choices?.[0]?.message?.content;
    if (!raw) return null;
    /** @type {{ rankings?: { internshipId?: string; score?: number }[] }} */
    const parsed = JSON.parse(raw);
    const arr = Array.isArray(parsed.rankings) ? parsed.rankings : [];
    /** @type {{ internshipId: string, score: number }[]} */
    const out = [];
    const dup = new Set();
    for (const row of arr) {
      const id = String(row.internshipId || "").trim();
      if (!id || !allowed.has(id) || dup.has(id)) continue;
      dup.add(id);
      const sc = Number(row.score);
      if (!Number.isFinite(sc)) continue;
      out.push({ internshipId: id, score: Math.min(100, Math.max(1, Math.round(sc))) });
    }
    if (out.length === 0) return null;
    return out.slice(0, wanted);
  } catch {
    return null;
  }
}
