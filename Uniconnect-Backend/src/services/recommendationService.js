import { query } from "../config/db.js";
import { config } from "../config/env.js";
import { rerankInternshipsWithOpenAi } from "./recommendationAiRerankService.js";
import { createHash } from "node:crypto";

const RULE_FALLBACK_MAX = 30;
const MAX_SAME_COMPANY = 2;

/**
 * @param {string} pref
 * @param {string} internshipType
 */
function internshipTypeCompatible(pref, internshipType) {
  const p = String(pref || "ANY").toUpperCase();
  const t = String(internshipType || "").toUpperCase();
  if (p === "ANY") return true;
  if (p === "MIXED") return ["ONSITE", "ONLINE", "MIXED"].includes(t);
  if (p === "ONSITE") return t === "ONSITE" || t === "MIXED";
  if (p === "ONLINE") return t === "ONLINE" || t === "MIXED";
  return true;
}

/**
 * @param {string} pref
 * @param {string} internshipType
 */
function typeMatches(pref, internshipType) {
  return internshipTypeCompatible(pref, internshipType);
}

/**
 * @param {import('pg').QueryResultRow} row
 */
function haystackRow(row) {
  return `${row.title || ""} ${row.description || ""} ${row.requirements || ""} ${row.location || ""}`.toLowerCase();
}

/**
 * @param {import('pg').QueryResultRow} row
 */
function titleHay(row) {
  return String(row.title || "").toLowerCase();
}

/**
 * @param {import('pg').QueryResultRow} row
 */
function bodyHay(row) {
  return `${row.description || ""} ${row.requirements || ""} ${row.location || ""}`.toLowerCase();
}

/**
 * @param {string} raw
 */
function parseInterestTokens(raw) {
  return String(raw || "")
    .split(/[,;\n]+/)
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length >= 3)
    .slice(0, 32);
}

/**
 * Compile word-boundary regex for career keywords to avoid substring false positives.
 * @param {string[]} tokens
 */
function buildWordBoundaryRegexes(tokens) {
  return tokens.map((kw) => {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return { kw, re: new RegExp(`(?<![a-z])${escaped}(?![a-z])`) };
  });
}

/**
 * Tokens from student program (major) for listing text match. CV field-of-study stays in lexicalTextBoost only.
 * @param {string|null|undefined} program
 */
function majorSearchTokens(program) {
  const out = [];
  const p = String(program || "")
    .trim()
    .toLowerCase();
  if (p.length >= 3) {
    for (const w of p.split(/[\s,/]+/).filter((x) => x.length >= 3)) {
      out.push(w);
    }
    if (p.length >= 5) out.push(p);
  }
  return [...new Set(out)].slice(0, 24);
}

/**
 * @param {string} hay
 * @param {string[]} tokens
 */
function countTokenHits(hay, tokens) {
  let n = 0;
  for (const t of tokens) {
    if (t.length >= 3 && hay.includes(t)) n += 1;
  }
  return n;
}

/**
 * Student program (major) vs internship text — title hits weighted higher.
 * @param {import('pg').QueryResultRow} row
 * @param {string|null|undefined} program
 */
function majorProgramBoost(row, program) {
  const tokens = majorSearchTokens(program);
  if (!tokens.length) return 0;
  const title = titleHay(row);
  const body = bodyHay(row);
  let pts = 0;
  for (const t of tokens) {
    if (t.length < 3) continue;
    if (title.includes(t)) pts += 8;
    else if (body.includes(t)) pts += 5;
  }
  return Math.min(22, pts);
}

/**
 * Preferred location + university city/country (soft signal only).
 * @param {string} hay
 * @param {string} preferredLocation
 * @param {string|null|undefined} uniCity
 * @param {string|null|undefined} uniCountry
 */
function locationSoftBoost(hay, preferredLocation, uniCity, uniCountry) {
  const parts = [];
  if (preferredLocation?.trim()) parts.push(...parseLocationTokens(preferredLocation));
  const c = String(uniCity || "")
    .trim()
    .toLowerCase();
  if (c.length >= 2) parts.push(c);
  const co = String(uniCountry || "")
    .trim()
    .toLowerCase();
  if (co.length >= 2) parts.push(co);
  const uniq = [...new Set(parts)].filter((t) => t.length >= 2).slice(0, 16);
  if (!uniq.length) return 0;
  let hits = 0;
  for (const t of uniq) {
    if (hay.includes(t)) hits += 1;
  }
  return Math.min(20, hits * 3);
}

/**
 * @param {string} raw
 */
function parseLocationTokens(raw) {
  return String(raw || "")
    .split(/[,;/]+|\s+/)
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length >= 2)
    .slice(0, 12);
}

/**
 * CV analysis field-of-study + skill strings vs listing — title weighted higher.
 * Skips skills already in cvDbSkillNames (those are scored by listingTextCvSignalBoost).
 * @param {import('pg').QueryResultRow} row
 * @param {Record<string, unknown>} analysis
 * @param {Set<string>} cvDbSkillSet lowercased DB skill names to exclude
 */
function lexicalTextBoost(row, analysis, cvDbSkillSet) {
  const title = titleHay(row);
  const body = bodyHay(row);
  let pts = 0;
  const fos = String(analysis?.fieldOfStudy || "")
    .toLowerCase()
    .trim();
  if (fos.length >= 5) {
    if (title.includes(fos)) pts += 16;
    else if (body.includes(fos)) pts += 12;
    else {
      for (const w of fos.split(/\s+/)) {
        if (w.length >= 4) {
          if (title.includes(w)) pts += 6;
          else if (body.includes(w)) pts += 4;
        }
      }
    }
  }
  const sk = Array.isArray(analysis?.skills) ? analysis.skills : [];
  const seen = new Set();
  for (const s of sk) {
    const t = String(s).toLowerCase().trim();
    if (t.length < 3 || seen.has(t) || cvDbSkillSet.has(t)) continue;
    seen.add(t);
    if (title.includes(t)) pts += 6;
    else if (body.includes(t)) pts += 3;
  }
  return Math.min(30, pts);
}

/**
 * Career keyword matching with word-boundary awareness.
 * @param {import('pg').QueryResultRow} row
 * @param {{ kw: string, re: RegExp }[]} kwRegexes
 */
function profileCareerKeywordHits(row, kwRegexes) {
  if (!kwRegexes.length) return { hits: 0, pts: 0 };
  const hay = haystackRow(row);
  let hits = 0;
  let pts = 0;
  for (const { re } of kwRegexes) {
    if (re.test(hay)) {
      hits += 1;
      pts += 4;
    }
  }
  return { hits, pts: Math.min(16, pts) };
}

/**
 * @param {number} overlap
 * @param {number} totalSkillsOnInternship
 */
function skillScore(overlap, totalSkillsOnInternship) {
  if (overlap === 0) return totalSkillsOnInternship > 0 ? 5 : 18;
  if (totalSkillsOnInternship > 0) {
    return Math.round(28 + (68 * overlap) / totalSkillsOnInternship);
  }
  return Math.min(65, 22 + overlap * 12);
}

/**
 * CV-linked skill names + analysis skill strings appearing anywhere in the listing (esp. title).
 * Fixes low scores when internship_skills UUIDs do not overlap but the role text matches CV skills.
 * @param {string} hay
 * @param {string} title
 * @param {string[]} tokens lowercased unique tokens (length >= 3)
 */
function listingTextCvSignalBoost(hay, title, tokens) {
  const t = String(title || "").toLowerCase();
  let pts = 0;
  const seen = new Set();
  for (const tok of tokens) {
    if (tok.length < 3 || seen.has(tok)) continue;
    seen.add(tok);
    const inTitle = t.includes(tok);
    const inHay = hay.includes(tok);
    if (inTitle) pts += 10;
    else if (inHay) pts += 6;
  }
  return Math.min(45, pts);
}

/**
 * @param {Record<string, unknown>} analysis
 * @param {string[]} cvDbSkillNames lowercased names from cv_file_skills join skills
 */
function mergeCvListingTokens(analysis, cvDbSkillNames) {
  const out = new Set(cvDbSkillNames);
  const sk = Array.isArray(analysis?.skills) ? analysis.skills : [];
  for (const s of sk) {
    const v = String(s).toLowerCase().trim();
    if (v.length >= 3) out.add(v);
  }
  return [...out];
}

/**
 * @param {unknown} v
 */
function normalizeProfileTypePref(v) {
  const u = String(v ?? "ANY")
    .trim()
    .toUpperCase();
  if (["ONSITE", "ONLINE", "MIXED", "ANY"].includes(u)) return u;
  return "ANY";
}

/**
 * Diversify results so no single company dominates the top results.
 * @param {Array<{ internshipId: string, score: number }>} sorted
 * @param {Map<string, import('pg').QueryResultRow>} rowById
 */
function diversifyByCompany(sorted, rowById) {
  const companyCounts = new Map();
  const result = [];
  const deferred = [];
  for (const item of sorted) {
    const row = rowById.get(item.internshipId);
    const companyId = String(row?.company_id || "unknown");
    const count = companyCounts.get(companyId) || 0;
    if (count < MAX_SAME_COMPANY) {
      companyCounts.set(companyId, count + 1);
      result.push(item);
    } else {
      deferred.push(item);
    }
  }
  return [...result, ...deferred];
}

/**
 * Open internships ranked for the student using:
 * - UUID skill overlap (cv_file_skills vs internship_skills)
 * - Intern type (profile hard filter when not ANY; scoring uses profile or CV preference)
 * - Major/program + CV field-of-study vs listing text
 * - Location (preferred text + university city/country) vs listing text (soft)
 * - CV analysis skills vs listing text (soft)
 * - Career interest keywords from profile (soft)
 * - CV skill names (from cv_file_skills + analysis) vs listing title/body (strong signal when UUID overlap is 0)
 * @param {string} studentId students.id
 */
async function buildInternshipRecommendationsForStudent(studentId) {
  const { rows: spRows } = await query(
    `SELECT s.preferred_location,
            s.internship_type_preference,
            s.career_interests_keywords,
            s.program,
            u.city AS university_city,
            u.country AS university_country
     FROM students s
     LEFT JOIN universities u ON u.id = s.university_id
     WHERE s.id = $1::uuid`,
    [studentId]
  );
  const sp = spRows[0] || {};
  const profileTypePref = normalizeProfileTypePref(sp.internship_type_preference);
  const preferredLocation = sp.preferred_location != null ? String(sp.preferred_location) : "";
  const interestTokens = parseInterestTokens(sp.career_interests_keywords != null ? String(sp.career_interests_keywords) : "");
  const studentProgram = sp.program != null ? String(sp.program) : "";
  const universityCity = sp.university_city != null ? String(sp.university_city) : "";
  const universityCountry = sp.university_country != null ? String(sp.university_country) : "";

  const { rows: cvPick } = await query(
    `SELECT id, analysis_json, analyzed_at, analysis_error
     FROM cv_files
     WHERE student_id = $1::uuid
     ORDER BY is_primary DESC NULLS LAST, uploaded_at DESC
     LIMIT 1`,
    [studentId]
  );
  const cvRow = cvPick[0];
  if (!cvRow) {
    return { cvFileId: null, analysisPending: false, items: [] };
  }

  let analysis = {};
  if (cvRow.analysis_json != null) {
    try {
      analysis = typeof cvRow.analysis_json === "string" ? JSON.parse(cvRow.analysis_json) : cvRow.analysis_json;
    } catch {
      analysis = {};
    }
  }
  const analysisTypePref = normalizeProfileTypePref(analysis?.internshipTypePreference);
  const hardTypePref = profileTypePref !== "ANY" ? profileTypePref : "ANY";
  const scoringTypePref = profileTypePref !== "ANY" ? profileTypePref : analysisTypePref;
  const analysisPending = false;

  const { rows: cvSkillNameRows } = await query(
    `SELECT lower(trim(sk.name)) AS nm
     FROM cv_file_skills cfs
     INNER JOIN skills sk ON sk.id = cfs.skill_id
     WHERE cfs.cv_file_id = $1::uuid`,
    [cvRow.id]
  );
  const cvDbSkillNames = [
    ...new Set(
      cvSkillNameRows
        .map((x) => String(x.nm || "").trim())
        .filter((n) => n.length >= 2)
    ),
  ];
  const cvDbSkillSet = new Set(cvDbSkillNames);
  const cvListingTokens = mergeCvListingTokens(analysis, cvDbSkillNames);
  const kwRegexes = buildWordBoundaryRegexes(interestTokens);

  const { rows } = await query(
    `SELECT i.id,
            i.company_id,
            i.university_id,
            i.title,
            i.description,
            i.requirements,
            i.location,
            i.internship_type,
            i.start_date,
            i.end_date,
            i.application_deadline,
            i.status,
            i.created_at,
            i.updated_at,
            c.name AS company_name,
            COALESCE(m.skill_overlap, 0)::int AS skill_overlap,
            COALESCE(m.matched_names, '') AS matched_names,
            COALESCE(tot.sc, 0)::int AS internship_skill_total
     FROM internships i
     JOIN companies c ON c.id = i.company_id
     LEFT JOIN (
       SELECT ins.internship_id,
              COUNT(DISTINCT ins.skill_id)::int AS skill_overlap,
              string_agg(sk.name, '|' ORDER BY sk.name) AS matched_names
       FROM internship_skills ins
       INNER JOIN skills sk ON sk.id = ins.skill_id
       INNER JOIN cv_file_skills cfs ON cfs.skill_id = ins.skill_id AND cfs.cv_file_id = $1::uuid
       GROUP BY ins.internship_id
     ) m ON m.internship_id = i.id
     LEFT JOIN (
       SELECT internship_id, COUNT(*)::int AS sc FROM internship_skills GROUP BY internship_id
     ) tot ON tot.internship_id = i.id
     WHERE i.status = 'open'
     ORDER BY i.created_at DESC`,
    [cvRow.id]
  );

  const filteredRows = rows.filter((r) => {
    if (hardTypePref !== "ANY" && !internshipTypeCompatible(hardTypePref, r.internship_type)) {
      return false;
    }
    return true;
  });

  const items = filteredRows.map((r) => {
    const overlap = Number(r.skill_overlap) || 0;
    const total = Number(r.internship_skill_total) || 0;
    const typeOk = typeMatches(scoringTypePref, r.internship_type);
    const hay = haystackRow(r);
    const kw = profileCareerKeywordHits(r, kwRegexes);
    const majorPts = majorProgramBoost(r, studentProgram);
    const locPts = locationSoftBoost(hay, preferredLocation, universityCity, universityCountry);
    const textCvPts = listingTextCvSignalBoost(hay, r.title, cvListingTokens);

    const primaryScore = skillScore(overlap, total) + lexicalTextBoost(r, analysis, cvDbSkillSet);
    const secondaryRaw = kw.pts + majorPts + locPts + textCvPts;
    const secondaryScore = 35 * (1 - Math.exp(-secondaryRaw / 30));
    let score = primaryScore + Math.round(secondaryScore);

    if (overlap >= 1) score += 6;
    const prefU = String(scoringTypePref || "ANY").toUpperCase();
    if (typeOk) score = Math.min(100, score + 8);
    else if (prefU !== "ANY") score = Math.max(5, score - 8);

    if (r.application_deadline) {
      const daysLeft = (new Date(r.application_deadline) - Date.now()) / 86400000;
      if (daysLeft > 0 && daysLeft <= 7) score = Math.min(100, score + 5);
      else if (daysLeft > 7 && daysLeft <= 21) score = Math.min(100, score + 2);
    }

    score = Math.min(100, Math.max(1, Math.round(score)));

    const matchedSkills = String(r.matched_names || "")
      .split("|")
      .map((s) => s.trim())
      .filter(Boolean);

    return {
      internshipId: String(r.id),
      score,
      skillOverlap: overlap,
      internshipTypeMatch: typeOk,
      matchedSkills,
    };
  });

  items.sort((a, b) => b.score - a.score);

  const rowById = new Map(filteredRows.map((r) => [String(r.id), r]));
  const sorted = diversifyByCompany(items, rowById);

  /** @type {'rules' | 'openai'} */
  let rankingMethod = "rules";
  /** @type {typeof sorted} */
  let trimmed = sorted.slice(0, RULE_FALLBACK_MAX);

  if (config.openaiApiKey && config.openRecommendationAiRerank && sorted.length > 0) {
    const cap = Math.min(config.recommendationAiCandidateCap, sorted.length);
    const topForAi = sorted.slice(0, cap);
    const snippet = (row) =>
      `${String(row?.description || "").replace(/\s+/g, " ").trim()}\n${String(row?.requirements || "").replace(/\s+/g, " ").trim()}`;

    const aiCandidates = topForAi.map((item) => {
      const row = rowById.get(item.internshipId);
      return {
        internshipId: item.internshipId,
        title: row?.title ?? "",
        companyName: row?.company_name ?? "",
        internshipType: String(row?.internship_type ?? ""),
        location: row?.location ?? "",
        snippet: snippet(row).slice(0, 1500),
      };
    });

    const studentBrief = {
      majorProgram: studentProgram || null,
      profilePreferredLocation: preferredLocation || null,
      internshipTypePreferenceScoring: scoringTypePref,
      internshipTypePreferenceProfile: profileTypePref,
      careerInterestsKeywords: sp.career_interests_keywords != null ? String(sp.career_interests_keywords) : null,
      universityCity,
      universityCountry,
      cvSummary: String(analysis?.summary ?? "").slice(0, 1000),
      fieldOfStudy: analysis?.fieldOfStudy ?? null,
      skillsFromCvAnalysis: Array.isArray(analysis.skills) ? analysis.skills.slice(0, 35) : [],
      internshipTypePreferenceFromCv: analysisTypePref,
      locationPreferencesFromCv: Array.isArray(analysis.locationPreferences) ? analysis.locationPreferences.slice(0, 12) : [],
    };

    const aiRanking = await rerankInternshipsWithOpenAi({
      studentBrief,
      candidates: aiCandidates,
      pickTopN: config.recommendationAiFinalTopK,
    });

    if (aiRanking?.length) {
      const ruleMap = new Map(sorted.map((it) => [it.internshipId, it]));
      const topK = config.recommendationAiFinalTopK;
      const merged = [];
      const seen = new Set();
      for (const ai of aiRanking) {
        if (merged.length >= topK) break;
        const base = ruleMap.get(ai.internshipId);
        if (!base || seen.has(ai.internshipId)) continue;
        seen.add(ai.internshipId);
        merged.push({ ...base, score: ai.score });
      }
      for (const it of sorted) {
        if (merged.length >= topK) break;
        if (seen.has(it.internshipId)) continue;
        seen.add(it.internshipId);
        merged.push(it);
      }
      trimmed = merged.slice(0, topK);
      rankingMethod = "openai";
    }
  }

  return {
    cvFileId: String(cvRow.id),
    analysisPending,
    items: trimmed,
    rankingMethod,
  };
}

/**
 * @param {string} studentId
 */
async function getRecommendationCacheFingerprint(studentId) {
  const { rows: studentRows } = await query(
    `SELECT s.preferred_location,
            s.internship_type_preference,
            s.career_interests_keywords,
            s.program,
            u.city AS university_city,
            u.country AS university_country
     FROM students s
     LEFT JOIN universities u ON u.id = s.university_id
     WHERE s.id = $1::uuid`,
    [studentId]
  );
  const sp = studentRows[0] || {};

  const { rows: cvRows } = await query(
    `SELECT id, analyzed_at, analysis_error
     FROM cv_files
     WHERE student_id = $1::uuid
     ORDER BY is_primary DESC NULLS LAST, uploaded_at DESC
     LIMIT 1`,
    [studentId]
  );
  const cvRow = cvRows[0] || null;

  const { rows: internshipMarkerRows } = await query(
    `SELECT COUNT(*)::int AS open_count, COALESCE(MAX(updated_at), to_timestamp(0)) AS open_max_updated_at
     FROM internships
     WHERE status = 'open'`
  );
  const marker = internshipMarkerRows[0] || {};

  const keyPayload = {
    preferredLocation: String(sp.preferred_location || ""),
    internshipTypePreference: normalizeProfileTypePref(sp.internship_type_preference),
    careerInterestsKeywords: String(sp.career_interests_keywords || ""),
    program: String(sp.program || ""),
    universityCity: String(sp.university_city || ""),
    universityCountry: String(sp.university_country || ""),
    cvFileId: cvRow?.id ? String(cvRow.id) : null,
    cvAnalyzedAt: cvRow?.analyzed_at ? new Date(cvRow.analyzed_at).toISOString() : null,
    cvAnalysisError: cvRow?.analysis_error ? String(cvRow.analysis_error) : null,
    openInternshipsCount: Number(marker.open_count) || 0,
    openInternshipsMaxUpdatedAt: marker.open_max_updated_at
      ? new Date(marker.open_max_updated_at).toISOString()
      : null,
    aiRerankEnabled: Boolean(config.openaiApiKey && config.openRecommendationAiRerank),
    recommendationTopK: Number(config.recommendationAiFinalTopK) || 5,
  };

  const cacheKey = createHash("sha256").update(JSON.stringify(keyPayload)).digest("hex");
  const analysisPending = false;
  return { cacheKey, cvFileId: cvRow?.id ? String(cvRow.id) : null, analysisPending };
}

/**
 * @param {string} studentId students.id
 * @param {{ forceRefresh?: boolean }} [options]
 */
export async function listInternshipRecommendationsForStudent(studentId, options = {}) {
  const forceRefresh = Boolean(options?.forceRefresh);
  const fingerprint = await getRecommendationCacheFingerprint(studentId);

  if (!forceRefresh) {
    const { rows: cacheRows } = await query(
      `SELECT cache_key, cv_file_id, ranking_method, items_json
       FROM student_recommendation_cache
       WHERE student_id = $1::uuid
         AND (expires_at IS NULL OR expires_at > now())`,
      [studentId]
    );
    const cache = cacheRows[0];
    if (cache && String(cache.cache_key || "") === fingerprint.cacheKey) {
      const cachedItems = Array.isArray(cache.items_json) ? cache.items_json : [];
      return {
        cvFileId: cache.cv_file_id ? String(cache.cv_file_id) : fingerprint.cvFileId,
        analysisPending: fingerprint.analysisPending,
        items: cachedItems,
        rankingMethod: String(cache.ranking_method || "rules"),
        cached: true,
      };
    }
  }

  const fresh = await buildInternshipRecommendationsForStudent(studentId);
  await query(
    `INSERT INTO student_recommendation_cache (
       student_id, cv_file_id, cache_key, ranking_method, items_json, generated_at
     )
     VALUES ($1::uuid, $2::uuid, $3, $4, $5::jsonb, now())
     ON CONFLICT (student_id)
     DO UPDATE SET
       cv_file_id = EXCLUDED.cv_file_id,
       cache_key = EXCLUDED.cache_key,
       ranking_method = EXCLUDED.ranking_method,
       items_json = EXCLUDED.items_json,
       generated_at = now()`,
    [
      studentId,
      fresh.cvFileId || null,
      fingerprint.cacheKey,
      fresh.rankingMethod || "rules",
      JSON.stringify(Array.isArray(fresh.items) ? fresh.items : []),
    ]
  );

  return { ...fresh, cached: false };
}
