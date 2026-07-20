/**
 * cvRuleAnalyzer.js
 * =================================================================
 * Deterministic, rule-based CV analyzer.
 *
 * PRIVACY & DESIGN NOTE
 * ---------------------
 * CV / resume content is NEVER sent to any external AI provider from
 * this module. All analysis here is fully local, deterministic, and
 * auditable. This guarantees:
 *   - Privacy: candidate data stays on this server.
 *   - Consistency: the same CV always produces the same result.
 *   - Auditability: every score is explained by visible rules below.
 *
 * Two public entry points are exposed:
 *   1) analyzeCvText(plainText)
 *      Extracts a structured profile from a CV (skills, field of study,
 *      experience years, education level, certifications, languages,
 *      internship-type preference, location preferences, summary). This
 *      replaces the previous OpenAI-based extraction in the upload flow.
 *
 *   2) scoreCvAgainstJob(plainText, jobSpec)
 *      Scores a CV against a specific job/internship spec and returns
 *      the structured fit JSON (matched/missing skills, experience match,
 *      education match, certification match, total score, recommendation).
 *
 * SCORING WEIGHTS (visible, editable)
 * -----------------------------------
 *   Required skills:    40 points
 *   Preferred skills:   20 points
 *   Experience:         20 points
 *   Education:          10 points
 *   Certifications:     10 points
 *   ─────────────────────────────────
 *   Total:             100 points
 *
 * Recommendation thresholds (inclusive lower bound):
 *   Strong Match: >= 80
 *   Good Match:   >= 60
 *   Weak Match:   >= 40
 *   Not Match:    <  40
 */

// ─────────────────────────────────────────────────────────────────
// SCORING WEIGHTS — edit here to retune the analyzer.
// ─────────────────────────────────────────────────────────────────
export const SCORING_WEIGHTS = {
  requiredSkills: 40,
  preferredSkills: 20,
  experience: 20,
  education: 10,
  certifications: 10,
};

export const RECOMMENDATION_THRESHOLDS = {
  strong: 80,
  good: 60,
  weak: 40,
};

// ─────────────────────────────────────────────────────────────────
// SKILL DICTIONARY
// Each entry: canonical name + array of regex word-boundary patterns
// (case-insensitive). Order does not matter; first match counts.
// To add a new skill: push a row here. No other code change required.
// ─────────────────────────────────────────────────────────────────
const SKILL_DICTIONARY = [
  { name: "JavaScript", patterns: [/\bjavascript\b/i, /\bjs\b/i, /\becmascript\b/i] },
  { name: "TypeScript", patterns: [/\btypescript\b/i, /\bts\b/i] },
  { name: "React", patterns: [/\breact(?:\s*js)?\b/i, /\breactjs\b/i] },
  { name: "React Native", patterns: [/\breact\s*native\b/i] },
  { name: "Node.js", patterns: [/\bnode(?:\.js)?\b/i, /\bnodejs\b/i, /\bexpress(?:\.js)?\b/i] },
  { name: "Next.js", patterns: [/\bnext(?:\.js)?\b/i, /\bnextjs\b/i] },
  { name: "Vue.js", patterns: [/\bvue(?:\.js)?\b/i, /\bvuejs\b/i] },
  { name: "Angular", patterns: [/\bangular(?:\s*js)?\b/i] },
  { name: "Python", patterns: [/\bpython\b/i] },
  { name: "Java", patterns: [/\bjava\b(?!\s*script)/i] },
  { name: "Spring Boot", patterns: [/\bspring\s*boot\b/i, /\bspring\b/i] },
  { name: "C++", patterns: [/\bc\+\+\b/i, /\bcpp\b/i] },
  { name: "C#", patterns: [/\bc#\b/i, /\bcsharp\b/i] },
  { name: ".NET", patterns: [/\b\.net\b/i, /\bdotnet\b/i] },
  { name: "Go", patterns: [/\bgolang\b/i, /\bgo\s+lang\b/i] },
  { name: "Rust", patterns: [/\brust\b/i] },
  { name: "PHP", patterns: [/\bphp\b/i] },
  { name: "Laravel", patterns: [/\blaravel\b/i] },
  { name: "Django", patterns: [/\bdjango\b/i] },
  { name: "FastAPI", patterns: [/\bfast\s*api\b/i] },
  { name: "SQL", patterns: [/\bsql\b/i, /\bmysql\b/i] },
  { name: "PostgreSQL", patterns: [/\bpostgres(?:ql)?\b/i, /\bpsql\b/i] },
  { name: "MongoDB", patterns: [/\bmongo(?:db)?\b/i] },
  { name: "Redis", patterns: [/\bredis\b/i] },
  { name: "Kafka", patterns: [/\bkafka\b/i] },
  { name: "Elasticsearch", patterns: [/\belasticsearch\b/i, /\belk\b/i] },
  { name: "Docker", patterns: [/\bdocker\b/i] },
  { name: "Kubernetes", patterns: [/\bkubernetes\b/i, /\bk8s\b/i] },
  { name: "Terraform", patterns: [/\bterraform\b/i] },
  { name: "CI/CD", patterns: [/\bci\s*\/?\s*cd\b/i, /\bjenkins\b/i, /\bgithub\s*actions\b/i] },
  { name: "AWS", patterns: [/\baws\b/i, /\bamazon\s+web\s+services\b/i] },
  { name: "Azure", patterns: [/\bazure\b/i] },
  { name: "Linux", patterns: [/\blinux\b/i, /\bunix\b/i, /\bbash\b/i] },
  { name: "Git", patterns: [/\bgit\b/i, /\bgithub\b/i, /\bgitlab\b/i] },
  { name: "REST APIs", patterns: [/\brest(?:ful)?\s*api[s]?\b/i, /\brest\s+services\b/i] },
  { name: "GraphQL", patterns: [/\bgraphql\b/i] },
  { name: "HTML", patterns: [/\bhtml5?\b/i] },
  { name: "CSS", patterns: [/\bcss3?\b/i, /\btailwind\b/i, /\bsass\b/i] },
  { name: "Agile", patterns: [/\bagile\b/i, /\bscrum\b/i, /\bkanban\b/i] },
  { name: "Software Testing", patterns: [/\bunit\s*test/i, /\bjest\b/i, /\bcypress\b/i, /\bpytest\b/i, /\bsoftware\s+testing\b/i] },
  { name: "Cybersecurity", patterns: [/\bcyber\s*security\b/i, /\bcybersecurity\b/i, /\binfosec\b/i, /\bpenetration\s+test/i] },
  { name: "Mobile Development", patterns: [/\bmobile\s+(?:development|app)\b/i, /\bios\b/i, /\bandroid\b/i] },
  { name: "Flutter", patterns: [/\bflutter\b/i, /\bdart\b/i] },
  { name: "Machine Learning", patterns: [/\bmachine\s+learning\b/i, /\bml\b/i] },
  { name: "Deep Learning", patterns: [/\bdeep\s+learning\b/i, /\bpytorch\b/i, /\btensorflow\b/i] },
  { name: "Data Analysis", patterns: [/\bdata\s+analysis\b/i, /\bdata\s+analytics\b/i] },
  { name: "Pandas", patterns: [/\bpandas\b/i] },
  { name: "NumPy", patterns: [/\bnumpy\b/i] },
  { name: "Scikit-learn", patterns: [/\bscikit[-\s]?learn\b/i, /\bsklearn\b/i] },
  { name: "Computer Vision", patterns: [/\bcomputer\s+vision\b/i, /\bopencv\b/i] },
  { name: "Algorithms", patterns: [/\balgorithms?\b/i, /\bdsa\b/i] },
  { name: "Data Structures", patterns: [/\bdata\s+structures\b/i] },
  { name: "Microsoft Excel", patterns: [/\bms\s*excel\b/i, /\bmicrosoft\s+excel\b/i] },
  { name: "Excel", patterns: [/\bexcel\b/i] },
  { name: "Power BI", patterns: [/\bpower\s*bi\b/i] },
  { name: "Tableau", patterns: [/\btableau\b/i] },
  { name: "SEO", patterns: [/\bseo\b/i, /\bsearch\s+engine\s+optimization\b/i] },
  { name: "Content Writing", patterns: [/\bcontent\s+writing\b/i, /\bcopywriting\b/i] },
  { name: "Social Media", patterns: [/\bsocial\s+media\b/i] },
  { name: "Google Analytics", patterns: [/\bgoogle\s+analytics\b/i] },
  { name: "Adobe Illustrator", patterns: [/\billustrator\b/i] },
  { name: "Adobe Photoshop", patterns: [/\bphotoshop\b/i] },
  { name: "Figma", patterns: [/\bfigma\b/i] },
  { name: "UI/UX Design", patterns: [/\bui\s*\/?\s*ux\b/i, /\buser\s+experience\b/i, /\buser\s+interface\b/i] },
  { name: "Branding", patterns: [/\bbranding\b/i] },
  { name: "Video Editing", patterns: [/\bvideo\s+editing\b/i, /\bpremiere\s+pro\b/i] },
  { name: "After Effects", patterns: [/\bafter\s+effects\b/i] },
  { name: "AutoCAD", patterns: [/\bautocad\b/i] },
  { name: "Revit", patterns: [/\brevit\b/i] },
  { name: "ETABS", patterns: [/\betabs\b/i] },
  { name: "Structural Analysis", patterns: [/\bstructural\s+analysis\b/i] },
  { name: "Site Supervision", patterns: [/\bsite\s+supervision\b/i] },
  { name: "Primavera P6", patterns: [/\bprimavera\b/i] },
  { name: "MATLAB", patterns: [/\bmatlab\b/i] },
  { name: "GIS", patterns: [/\bgis\b/i, /\bqgis\b/i, /\barcgis\b/i] },
  { name: "Remote Sensing", patterns: [/\bremote\s+sensing\b/i] },
  { name: "Environmental Impact Assessment", patterns: [/\benvironmental\s+impact\b/i] },
  { name: "Patient Care", patterns: [/\bpatient\s+care\b/i] },
  { name: "Clinical Documentation", patterns: [/\bclinical\s+documentation\b/i] },
  { name: "HIPAA Compliance", patterns: [/\bhipaa\b/i] },
  { name: "Medical Imaging", patterns: [/\bmedical\s+imaging\b/i, /\bradiolog/i] },
  { name: "Bioinformatics", patterns: [/\bbioinformatics\b/i, /\bgenom/i] },
  { name: "Financial Modeling", patterns: [/\bfinancial\s+modeling\b/i] },
  { name: "Accounting", patterns: [/\baccounting\b/i] },
  { name: "Market Research", patterns: [/\bmarket\s+research\b/i] },
  { name: "Procurement", patterns: [/\bprocurement\b/i] },
  { name: "Inventory Management", patterns: [/\binventory\s+management\b/i] },
  { name: "Customer Service", patterns: [/\bcustomer\s+service\b/i] },
  { name: "Event Planning", patterns: [/\bevent\s+planning\b/i] },
  { name: "Project Management", patterns: [/\bproject\s+management\b/i, /\bpmp\b/i] },
  { name: "Report Writing", patterns: [/\breport\s+writing\b/i, /\btechnical\s+writing\b/i] },
  { name: "Research Methods", patterns: [/\bresearch\s+methods?\b/i, /\bresearch\s+methodology\b/i] },
  { name: "Public Speaking", patterns: [/\bpublic\s+speaking\b/i, /\bpresentation\s+skills\b/i] },
  { name: "Teaching", patterns: [/\bteaching\b/i, /\binstructor\b/i, /\btutor(?:ing)?\b/i] },
  { name: "Blockchain", patterns: [/\bblockchain\b/i, /\bsolidity\b/i, /\bsmart\s+contract/i] },
];

// ─────────────────────────────────────────────────────────────────
// EDUCATION LEVEL DETECTION
// Ordered from highest to lowest; first match wins.
// ─────────────────────────────────────────────────────────────────
const EDUCATION_LEVELS = [
  { level: "PhD", rank: 4, patterns: [/\bph\.?\s*d\b/i, /\bdoctorate\b/i, /\bdoctoral\b/i] },
  { level: "Master", rank: 3, patterns: [/\bm\.?\s*sc\b/i, /\bmaster['']?s?\b/i, /\bm\.?\s*eng\b/i, /\bm\.?b\.?a\b/i] },
  { level: "Bachelor", rank: 2, patterns: [/\bb\.?\s*sc\b/i, /\bb\.?\s*a\b/i, /\bbachelor['']?s?\b/i, /\bb\.?\s*eng\b/i, /\bundergraduate\b/i] },
  { level: "Diploma", rank: 1, patterns: [/\bdiploma\b/i, /\bassociate['']?s?\s+degree\b/i] },
];

// ─────────────────────────────────────────────────────────────────
// LANGUAGE DETECTION
// ─────────────────────────────────────────────────────────────────
const LANGUAGE_DICTIONARY = [
  "English", "Arabic", "French", "Spanish", "German", "Italian", "Portuguese",
  "Russian", "Turkish", "Hebrew", "Chinese", "Mandarin", "Japanese", "Korean",
  "Hindi", "Urdu", "Dutch", "Greek", "Persian", "Farsi",
];

// ─────────────────────────────────────────────────────────────────
// FIELD-OF-STUDY HEURISTICS
// ─────────────────────────────────────────────────────────────────
const FIELD_OF_STUDY_PATTERNS = [
  /\b(?:bachelor|master|b\.?sc|m\.?sc|degree)\s+(?:of\s+|in\s+)([A-Z][A-Za-z &\-]{3,60})/i,
  /\bmajor(?:ing)?\s+in\s+([A-Z][A-Za-z &\-]{3,60})/i,
  /\bstudying\s+([A-Z][A-Za-z &\-]{3,60})/i,
  /\bfield\s+of\s+study\s*[:\-]\s*([A-Za-z &\-]{3,60})/i,
];

// ─────────────────────────────────────────────────────────────────
// LOCATION PREFERENCE CLUES
// ─────────────────────────────────────────────────────────────────
const KNOWN_CITIES = [
  "Ramallah", "Nablus", "Jerusalem", "Bethlehem", "Hebron", "Gaza", "Haifa",
  "Jenin", "Tulkarm", "Jericho", "Amman", "Beirut", "Cairo", "Dubai", "Riyadh",
  "Istanbul", "Doha", "London", "Berlin", "Paris", "Madrid",
];

// ─────────────────────────────────────────────────────────────────
// INTERNSHIP TYPE PREFERENCE CLUES
// ─────────────────────────────────────────────────────────────────
const REMOTE_PATTERNS = [/\bremote\b/i, /\bonline\s+(?:work|internship)\b/i, /\bwork\s+from\s+home\b/i, /\bwfh\b/i];
const ONSITE_PATTERNS = [/\bon[-\s]?site\b/i, /\bin[-\s]?office\b/i, /\bin[-\s]?person\b/i];
const HYBRID_PATTERNS = [/\bhybrid\b/i, /\bmixed\b/i, /\bmix\s+of\s+(?:remote|onsite|on-site)/i];

// ─────────────────────────────────────────────────────────────────
// CERTIFICATION PATTERNS
// ─────────────────────────────────────────────────────────────────
const CERTIFICATION_PATTERNS = [
  /\bcertified\s+([A-Z][A-Za-z0-9 \-]{2,60})/g,
  /\bcertification\s+(?:in\s+)?([A-Z][A-Za-z0-9 \-]{2,60})/g,
  /\b([A-Z]{2,}(?:-[A-Z0-9]+)?)\s+certif/gi,
];

// Known short certifications (uppercase acronyms detected directly).
const KNOWN_CERTIFICATIONS = [
  "AWS Certified", "Azure Fundamentals", "CCNA", "CCNP", "CKA", "CKAD",
  "PMP", "Scrum Master", "Six Sigma", "ITIL", "CompTIA Security+", "OSCP",
  "CISSP", "CEH", "Google Cloud", "TOEFL", "IELTS",
];

// =================================================================
// PUBLIC API #1 — Extract structured profile from a CV
// =================================================================

/**
 * Analyze a CV's plain text and return a structured profile.
 * Pure function. No network calls. Deterministic.
 *
 * @param {string} plainText CV text content
 * @returns {{
 *   fieldOfStudy: string,
 *   summary: string,
 *   skills: string[],
 *   internshipTypePreference: 'ONSITE'|'ONLINE'|'MIXED'|'ANY',
 *   locationPreferences: string[],
 *   languages: string[],
 *   experienceYears: number,
 *   educationLevel: 'PhD'|'Master'|'Bachelor'|'Diploma'|'Unknown',
 *   certifications: string[]
 * }}
 */
export function analyzeCvText(plainText) {
  const text = String(plainText || "");
  if (!text.trim()) {
    return emptyProfile();
  }

  return {
    fieldOfStudy: detectFieldOfStudy(text),
    summary: buildSummary(text),
    skills: detectSkills(text),
    internshipTypePreference: detectInternshipTypePreference(text),
    locationPreferences: detectLocationPreferences(text),
    languages: detectLanguages(text),
    experienceYears: detectExperienceYears(text),
    educationLevel: detectEducationLevel(text),
    certifications: detectCertifications(text),
  };
}

function emptyProfile() {
  return {
    fieldOfStudy: "",
    summary: "",
    skills: [],
    internshipTypePreference: "ANY",
    locationPreferences: [],
    languages: [],
    experienceYears: 0,
    educationLevel: "Unknown",
    certifications: [],
  };
}

const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{3,4}\b/g;
const URL_RE = /\bhttps?:\/\/\S+|\bwww\.\S+/i;
const SECTION_HEADER_RE =
  /^(profile|summary|objective|experience|employment|education|skills|projects|certifications|languages|contact|references)\b/i;

/**
 * Deterministic contact hints for student signup (no external AI).
 * @param {string} plainText
 * @returns {{
 *   fullName: string,
 *   email: string,
 *   phone: string,
 *   confidence: { fullName: 'low'|'medium', email: 'low'|'medium' }
 * }}
 */
export function extractSignupHintsFromCvText(plainText) {
  const text = String(plainText || "");
  const emailMatch = text.match(EMAIL_RE);
  const email = emailMatch?.[0] ? emailMatch[0].trim().toLowerCase() : "";

  const phoneMatch = text.match(PHONE_RE);
  const phone = phoneMatch?.[0] ? phoneMatch[0].trim().slice(0, 40) : "";

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let fullName = "";
  for (const line of lines.slice(0, 8)) {
    if (line.length > 80) continue;
    if (EMAIL_RE.test(line) || PHONE_RE.test(line) || URL_RE.test(line)) continue;
    if (SECTION_HEADER_RE.test(line)) continue;
    if (/^\d+$/.test(line)) continue;
    const words = line.split(/\s+/).filter(Boolean);
    if (words.length < 2 || words.length > 5) continue;
    if (!/^[\p{L}\s'.-]+$/u.test(line)) continue;
    if (words.some((w) => w.length > 2 && w === w.toUpperCase() && !/^[A-Z]{2,3}$/.test(w))) continue;
    fullName = line.slice(0, 120);
    break;
  }

  if (!fullName && lines[0] && lines[0].length <= 80 && !EMAIL_RE.test(lines[0]) && !URL_RE.test(lines[0])) {
    const w = lines[0].split(/\s+/).filter(Boolean);
    if (w.length >= 1 && w.length <= 5 && /^[\p{L}\s'.-]+$/u.test(lines[0])) {
      fullName = lines[0].slice(0, 120);
    }
  }

  return {
    fullName,
    email,
    phone,
    confidence: {
      fullName: fullName && fullName.split(/\s+/).length >= 2 ? "medium" : fullName ? "low" : "low",
      email: email ? "medium" : "low",
    },
  };
}

// =================================================================
// PUBLIC API #2 — Score a CV against a job spec
// =================================================================

/**
 * @typedef {object} JobSpec
 * @property {string[]} [requiredSkills]      Canonical skill names that are mandatory.
 * @property {string[]} [preferredSkills]     Nice-to-have skill names.
 * @property {number}   [minExperienceYears]  Minimum years required.
 * @property {string}   [minEducationLevel]   'Diploma' | 'Bachelor' | 'Master' | 'PhD'
 * @property {string[]} [requiredCertifications]  List of certification names.
 */

/**
 * @typedef {object} CvFitResult
 * @property {number}   score
 * @property {string}   recommendation
 * @property {string[]} matched_required_skills
 * @property {string[]} missing_required_skills
 * @property {string[]} matched_preferred_skills
 * @property {boolean}  experience_match
 * @property {boolean}  education_match
 * @property {boolean}  certification_match
 * @property {string[]} notes
 */

/**
 * Score a CV against a job specification.
 * Pure function. Deterministic. No external calls.
 *
 * @param {string} plainText
 * @param {JobSpec} jobSpec
 * @returns {CvFitResult}
 */
export function scoreCvAgainstJob(plainText, jobSpec) {
  const profile = analyzeCvText(plainText);
  const spec = normalizeJobSpec(jobSpec);
  const notes = [];

  // ─── Required skills (weight: SCORING_WEIGHTS.requiredSkills) ───
  const cvSkillSet = new Set(profile.skills.map((s) => s.toLowerCase()));
  const matchedRequired = spec.requiredSkills.filter((s) => cvSkillSet.has(s.toLowerCase()));
  const missingRequired = spec.requiredSkills.filter((s) => !cvSkillSet.has(s.toLowerCase()));
  const requiredScore =
    spec.requiredSkills.length === 0
      ? SCORING_WEIGHTS.requiredSkills
      : Math.round(SCORING_WEIGHTS.requiredSkills * (matchedRequired.length / spec.requiredSkills.length));
  if (missingRequired.length > 0) {
    notes.push(`Missing required skills: ${missingRequired.join(", ")}`);
  }

  // ─── Preferred skills (weight: SCORING_WEIGHTS.preferredSkills) ───
  const matchedPreferred = spec.preferredSkills.filter((s) => cvSkillSet.has(s.toLowerCase()));
  const preferredScore =
    spec.preferredSkills.length === 0
      ? SCORING_WEIGHTS.preferredSkills
      : Math.round(SCORING_WEIGHTS.preferredSkills * (matchedPreferred.length / spec.preferredSkills.length));

  // ─── Experience (weight: SCORING_WEIGHTS.experience) ───
  let experienceMatch = true;
  let experienceScore = SCORING_WEIGHTS.experience;
  if (spec.minExperienceYears > 0) {
    if (profile.experienceYears >= spec.minExperienceYears) {
      experienceScore = SCORING_WEIGHTS.experience;
    } else if (profile.experienceYears > 0) {
      experienceMatch = false;
      experienceScore = Math.round(
        SCORING_WEIGHTS.experience * (profile.experienceYears / spec.minExperienceYears)
      );
      notes.push(
        `Experience below threshold: has ${profile.experienceYears} year(s), needs ${spec.minExperienceYears}.`
      );
    } else {
      experienceMatch = false;
      experienceScore = 0;
      notes.push(`No detectable experience; required ${spec.minExperienceYears} year(s).`);
    }
  }

  // ─── Education (weight: SCORING_WEIGHTS.education) ───
  let educationMatch = true;
  let educationScore = SCORING_WEIGHTS.education;
  if (spec.minEducationLevel && spec.minEducationLevel !== "Unknown") {
    const requiredRank = rankForEducationLevel(spec.minEducationLevel);
    const cvRank = rankForEducationLevel(profile.educationLevel);
    if (cvRank >= requiredRank) {
      educationScore = SCORING_WEIGHTS.education;
    } else if (cvRank > 0) {
      educationMatch = false;
      educationScore = Math.round(SCORING_WEIGHTS.education * (cvRank / requiredRank));
      notes.push(`Education below required level: has ${profile.educationLevel}, needs ${spec.minEducationLevel}.`);
    } else {
      educationMatch = false;
      educationScore = 0;
      notes.push(`No detectable education level; required ${spec.minEducationLevel}.`);
    }
  }

  // ─── Certifications (weight: SCORING_WEIGHTS.certifications) ───
  let certificationMatch = true;
  let certificationScore = SCORING_WEIGHTS.certifications;
  if (spec.requiredCertifications.length > 0) {
    const cvCerts = profile.certifications.map((c) => c.toLowerCase());
    const matchedCerts = spec.requiredCertifications.filter((c) =>
      cvCerts.some((cc) => cc.includes(c.toLowerCase()))
    );
    if (matchedCerts.length === spec.requiredCertifications.length) {
      certificationScore = SCORING_WEIGHTS.certifications;
    } else if (matchedCerts.length > 0) {
      certificationMatch = false;
      certificationScore = Math.round(
        SCORING_WEIGHTS.certifications * (matchedCerts.length / spec.requiredCertifications.length)
      );
      const missingCerts = spec.requiredCertifications.filter(
        (c) => !cvCerts.some((cc) => cc.includes(c.toLowerCase()))
      );
      notes.push(`Missing certifications: ${missingCerts.join(", ")}`);
    } else {
      certificationMatch = false;
      certificationScore = 0;
      notes.push(`No required certifications found. Required: ${spec.requiredCertifications.join(", ")}`);
    }
  }

  const totalScore = Math.min(
    100,
    Math.max(0, requiredScore + preferredScore + experienceScore + educationScore + certificationScore)
  );

  return {
    score: totalScore,
    recommendation: recommendationFromScore(totalScore),
    matched_required_skills: matchedRequired,
    missing_required_skills: missingRequired,
    matched_preferred_skills: matchedPreferred,
    experience_match: experienceMatch,
    education_match: educationMatch,
    certification_match: certificationMatch,
    notes,
  };
}

function normalizeJobSpec(spec) {
  return {
    requiredSkills: Array.isArray(spec?.requiredSkills) ? spec.requiredSkills.filter(Boolean) : [],
    preferredSkills: Array.isArray(spec?.preferredSkills) ? spec.preferredSkills.filter(Boolean) : [],
    minExperienceYears: Number(spec?.minExperienceYears) || 0,
    minEducationLevel: typeof spec?.minEducationLevel === "string" ? spec.minEducationLevel : "",
    requiredCertifications: Array.isArray(spec?.requiredCertifications)
      ? spec.requiredCertifications.filter(Boolean)
      : [],
  };
}

function rankForEducationLevel(level) {
  const found = EDUCATION_LEVELS.find((e) => e.level.toLowerCase() === String(level).toLowerCase());
  return found ? found.rank : 0;
}

function recommendationFromScore(score) {
  if (score >= RECOMMENDATION_THRESHOLDS.strong) return "Strong Match";
  if (score >= RECOMMENDATION_THRESHOLDS.good) return "Good Match";
  if (score >= RECOMMENDATION_THRESHOLDS.weak) return "Weak Match";
  return "Not Match";
}

// =================================================================
// INTERNAL DETECTORS — each rule is small and auditable.
// =================================================================

/**
 * Skill detection: word-boundary regex against curated dictionary.
 * Counts each canonical skill at most once.
 */
function detectSkills(text) {
  const found = new Set();
  for (const entry of SKILL_DICTIONARY) {
    for (const re of entry.patterns) {
      if (re.test(text)) {
        found.add(entry.name);
        break;
      }
    }
  }
  return [...found].slice(0, 40);
}

/**
 * Education level: highest-ranked matching pattern wins.
 */
function detectEducationLevel(text) {
  for (const lvl of EDUCATION_LEVELS) {
    for (const re of lvl.patterns) {
      if (re.test(text)) return lvl.level;
    }
  }
  return "Unknown";
}

/**
 * Years of experience: looks for "N years of experience" or
 * "N+ years" patterns; returns the largest detected number.
 */
function detectExperienceYears(text) {
  const patterns = [
    /(\d{1,2})\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:experience|exp)\b/gi,
    /\bexperience\s*[:\-]\s*(\d{1,2})\+?\s*(?:years?|yrs?)/gi,
  ];
  let max = 0;
  for (const re of patterns) {
    for (const m of text.matchAll(re)) {
      const n = parseInt(m[1], 10);
      if (Number.isFinite(n) && n > max && n < 50) max = n;
    }
  }
  return max;
}

/**
 * Certifications: combine pattern-based and known-list matches.
 */
function detectCertifications(text) {
  const out = new Set();

  for (const re of CERTIFICATION_PATTERNS) {
    for (const m of text.matchAll(re)) {
      const cand = String(m[1] || "").trim();
      if (cand.length >= 3 && cand.length <= 60) out.add(cand);
    }
  }

  for (const cert of KNOWN_CERTIFICATIONS) {
    const re = new RegExp(`\\b${cert.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    if (re.test(text)) out.add(cert);
  }

  return [...out].slice(0, 15);
}

/**
 * Field of study: first matching heuristic pattern wins.
 */
function detectFieldOfStudy(text) {
  for (const re of FIELD_OF_STUDY_PATTERNS) {
    const m = text.match(re);
    if (m && m[1]) {
      return m[1].replace(/\s+/g, " ").trim().slice(0, 80);
    }
  }
  return "";
}

/**
 * Internship type preference:
 *   - explicit "remote" mentions → ONLINE
 *   - explicit "hybrid"/"mixed" → MIXED
 *   - explicit "on-site" mentions → ONSITE
 *   - otherwise ANY
 * Mixed wins over a single bias to avoid mislabeling candidates that
 * mention multiple modes.
 */
function detectInternshipTypePreference(text) {
  const hasRemote = REMOTE_PATTERNS.some((re) => re.test(text));
  const hasOnsite = ONSITE_PATTERNS.some((re) => re.test(text));
  const hasHybrid = HYBRID_PATTERNS.some((re) => re.test(text));
  if (hasHybrid || (hasRemote && hasOnsite)) return "MIXED";
  if (hasRemote) return "ONLINE";
  if (hasOnsite) return "ONSITE";
  return "ANY";
}

/**
 * Location preferences: scan a curated list of cities; also pick up
 * "willing to relocate" / "open to relocate" phrases.
 */
function detectLocationPreferences(text) {
  const out = new Set();
  for (const city of KNOWN_CITIES) {
    const re = new RegExp(`\\b${city}\\b`, "i");
    if (re.test(text)) out.add(city);
  }
  if (/\b(?:willing|open)\s+to\s+relocate\b/i.test(text)) out.add("Open to relocate");
  return [...out].slice(0, 8);
}

/**
 * Languages: scan curated language list (case-insensitive).
 */
function detectLanguages(text) {
  const out = new Set();
  for (const lang of LANGUAGE_DICTIONARY) {
    const re = new RegExp(`\\b${lang}\\b`, "i");
    if (re.test(text)) out.add(lang);
  }
  return [...out].slice(0, 10);
}

/**
 * Summary: take the first non-empty sentence that mentions a profession
 * or education keyword. Falls back to the first 240 characters.
 */
function buildSummary(text) {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return "";
  const sentences = cleaned.split(/(?<=[.!?])\s+/).filter((s) => s.length >= 30 && s.length <= 320);
  const keywordRe = /\b(student|intern|developer|engineer|designer|analyst|manager|bachelor|master|major|graduate|aspiring)\b/i;
  for (const s of sentences) {
    if (keywordRe.test(s)) return s.slice(0, 240);
  }
  return cleaned.slice(0, 240);
}
