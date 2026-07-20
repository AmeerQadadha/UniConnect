const SKILL_KEYWORDS = [
  "react",
  "javascript",
  "typescript",
  "html",
  "css",
  "node",
  "python",
  "fastapi",
  "sql",
  "docker",
  "linux",
  "networking",
  "security",
  "wireshark",
  "pandas",
  "machine learning",
  "data analysis",
  "devops",
  "git",
  "react native",
  "mobile ui",
  "communication",
  "content writing"
];

const DUMMY_MAX_RESULTS = 30;

function normalize(text) {
  return String(text || "").toLowerCase();
}

export function extractSkillsFromCV(cvText) {
  const text = normalize(cvText);
  return SKILL_KEYWORDS.filter((skill) => text.includes(skill));
}

/**
 * @param {string} pref
 * @param {string} apiInternshipType ONSITE | ONLINE | MIXED
 */
export function internshipTypeCompatible(pref, apiInternshipType) {
  const p = String(pref || "ANY").toUpperCase();
  const t = String(apiInternshipType || "").toUpperCase();
  if (p === "ANY") return true;
  if (p === "MIXED") return ["ONSITE", "ONLINE", "MIXED"].includes(t);
  if (p === "ONSITE") return t === "ONSITE" || t === "MIXED";
  if (p === "ONLINE") return t === "ONLINE" || t === "MIXED";
  return true;
}

/**
 * @param {string} uiType Remote | Onsite | Mixed from mapRowToInternship
 */
function uiTypeToApi(uiType) {
  const u = String(uiType || "").toLowerCase();
  if (u === "remote") return "ONLINE";
  if (u === "mixed") return "MIXED";
  return "ONSITE";
}

/**
 * @param {string} raw
 */
function parseCareerKeywords(raw) {
  return String(raw || "")
    .split(/[,;\n]+/)
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length >= 3)
    .slice(0, 32);
}

function haystackInternship(internship) {
  return `${internship.jobTitle || ""} ${internship.description || ""} ${internship.location || ""} ${(internship.requirements || []).join(" ")}`.toLowerCase();
}

/**
 * @param {string|null|undefined} program
 */
function majorTokens(program) {
  const p = String(program || "")
    .trim()
    .toLowerCase();
  if (p.length < 3) return [];
  const words = p.split(/[\s,/]+/).filter((x) => x.length >= 3);
  const out = [...words];
  if (p.length >= 5) out.push(p);
  return [...new Set(out)].slice(0, 16);
}

/**
 * @param {string} hay
 * @param {string[]} tokens
 */
function countHits(hay, tokens) {
  let n = 0;
  for (const t of tokens) {
    if (t.length >= 3 && hay.includes(t)) n += 1;
  }
  return n;
}

/**
 * @param {string} hay
 * @param {string} preferredLocation
 * @param {string} uniCity
 * @param {string} uniCountry
 */
function locationSoftScore(hay, preferredLocation, uniCity, uniCountry) {
  const parts = [];
  if (preferredLocation?.trim()) {
    parts.push(
      ...String(preferredLocation)
        .split(/[,;/]+|\s+/)
        .map((s) => s.trim().toLowerCase())
        .filter((s) => s.length >= 2)
    );
  }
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
 * Fallback ranking when API recommendations are empty (aligned with backend signals).
 * @param {object[]} internships
 * @param {string} cvText
 * @param {string[]} fallbackSkills
 * @param {object} [prefs]
 * @param {string} [prefs.preferredLocation]
 * @param {string} [prefs.internshipTypePreference]
 * @param {string} [prefs.careerInterestsKeywords]
 * @param {string} [prefs.major] student program / major
 * @param {string} [prefs.universityCity]
 * @param {string} [prefs.universityCountry]
 */
export function getDummyRecommendations(internships, cvText, fallbackSkills = [], prefs = {}) {
  const extracted = extractSkillsFromCV(cvText);
  const candidateSkills = [...new Set([...fallbackSkills, ...extracted].map(normalize))];
  const typePref = String(prefs.internshipTypePreference || "ANY").toUpperCase();
  const preferredLocation = prefs.preferredLocation != null ? String(prefs.preferredLocation) : "";
  const careerKeywords = parseCareerKeywords(prefs.careerInterestsKeywords != null ? String(prefs.careerInterestsKeywords) : "");
  const major = prefs.major != null ? String(prefs.major) : "";
  const uniCity = prefs.universityCity != null ? String(prefs.universityCity) : "";
  const uniCountry = prefs.universityCountry != null ? String(prefs.universityCountry) : "";
  const majorTok = majorTokens(major);

  const ranked = internships
    .filter((internship) => {
      const apiT = uiTypeToApi(internship.type);
      if (typePref !== "ANY" && !internshipTypeCompatible(typePref, apiT)) return false;
      return true;
    })
    .map((internship) => {
      const hay = haystackInternship(internship);
      const requirements = (internship.requirements || []).map(normalize);
      const matches = requirements.filter((req) =>
        candidateSkills.some((skill) => req.includes(skill) || skill.includes(req))
      );
      const overlap = matches.length;
      const base = requirements.length || 1;
      const skillPart = overlap === 0 ? 8 : Math.min(92, Math.round((overlap / base) * 85));
      let kwHits = 0;
      for (const kw of careerKeywords) {
        if (hay.includes(kw)) kwHits += 1;
      }
      const kwBoost = Math.min(16, kwHits * 4);
      const majorHits = countHits(hay, majorTok);
      const majorBoost = Math.min(22, majorHits * 5);
      const locBoost = locationSoftScore(hay, preferredLocation, uniCity, uniCountry);
      let cvSkillInListing = 0;
      const titleL = String(internship.jobTitle || "").toLowerCase();
      for (const sk of candidateSkills) {
        if (sk.length < 3) continue;
        if (titleL.includes(sk)) cvSkillInListing += 12;
        else if (hay.includes(sk)) cvSkillInListing += 5;
      }
      cvSkillInListing = Math.min(42, cvSkillInListing);
      let score = Math.min(100, 1 + skillPart + kwBoost + majorBoost + locBoost + cvSkillInListing);
      if (overlap >= 1) score = Math.min(100, score + 6);
      return {
        internshipId: internship.id,
        score: Math.round(score),
        skillOverlap: overlap,
        matchedSkills: matches,
        profileKeywordHits: kwHits
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, DUMMY_MAX_RESULTS)
    .map(({ profileKeywordHits: _h, ...rest }) => rest);

  return ranked;
}
