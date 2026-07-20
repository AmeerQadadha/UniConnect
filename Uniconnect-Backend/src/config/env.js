const required = (name) => {
  const v = process.env[name];
  if (v === undefined || v === "") {
    if (process.env.NODE_ENV === "production") {
      throw new Error(`Missing required environment variable: ${name}`);
    }
  }
  return v;
};

const isProd = process.env.NODE_ENV === "production";

if (isProd) {
  required("DATABASE_URL");
  required("JWT_SECRET");
}

export const config = {
  port: parseInt(process.env.PORT || "4001", 10),
  /** Optional absolute or relative URL for CV download links (e.g. http://localhost:4001). If unset, derived from each request Host. */
  publicApiBaseUrl: (process.env.PUBLIC_API_BASE_URL || "").replace(/\/$/, ""),
  /**
   * Optional API key reserved for non-CV features only (e.g. internship rerank).
   * CV analysis is rule-based and never uses this key — see cvRuleAnalyzer.js.
   */
  openaiApiKey: (process.env.OPENAI_API_KEY || "").trim(),
  openaiModel: (process.env.OPENAI_MODEL || "gpt-4o-mini").trim(),
  /**
   * Hard gate for using AI in CV analysis. MUST stay false. CV analysis is
   * implemented by cvRuleAnalyzer.js (deterministic rules, no AI). This flag
   * exists only to document the design intent and block any future regression.
   * Setting it to "true" has no effect because cvAnalysisService.js no longer
   * imports OpenAI; it will simply continue to use the rule-based analyzer.
   */
  useAiForCvAnalysis: ["1", "true", "yes"].includes((process.env.USE_AI_FOR_CV_ANALYSIS ?? "false").trim().toLowerCase()),
  /** false / 0 / no → disable OpenAI rerank on recommendations despite API key set. Otherwise on when OPENAI_API_KEY is set. */
  openRecommendationAiRerank: !["false", "0", "no"].includes((process.env.OPENAI_RANK_INTERNSHIPS ?? "").trim().toLowerCase()),
  /** Rule-based top-N open internships fetched from DB and passed to OpenAI (clamped). */
  recommendationAiCandidateCap: Math.min(
    48,
    Math.max(10, parseInt(process.env.OPENAI_RECOMMENDATION_CANDIDATES || "40", 10) || 40)
  ),
  /** How many internships the student sees after AI picks (when OpenAI succeeds). Default 5. Clamped 1–15. */
  recommendationAiFinalTopK: Math.min(
    15,
    Math.max(1, parseInt(process.env.OPENAI_RECOMMENDATION_TOP_K || "5", 10) || 5)
  ),
  nodeEnv: process.env.NODE_ENV || "development",
  jwt: {
    secret: process.env.JWT_SECRET || (isProd ? null : "dev-only-change-in-production"),
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  },
  bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || "12", 10),
  corsOrigin: process.env.CORS_ORIGIN || "*",
  resend: {
    apiKey: (process.env.RESEND_API_KEY || "").trim(),
    fromEmail: (process.env.RESEND_FROM_EMAIL || "UniConnect <noreply@ruya.ps>").trim(),
  },
  support: {
    inboxEmail: (process.env.SUPPORT_INBOX_EMAIL || "mohammedoth1232@gmail.com").trim(),
  },
  emailOtp: {
    expiresMinutes: Math.min(30, Math.max(5, parseInt(process.env.EMAIL_OTP_EXPIRES_MINUTES || "10", 10) || 10)),
    sendWindowMinutes: Math.min(60, Math.max(5, parseInt(process.env.EMAIL_OTP_SEND_WINDOW_MINUTES || "15", 10) || 15)),
    maxSendsPerWindow: Math.min(10, Math.max(1, parseInt(process.env.EMAIL_OTP_MAX_SENDS_PER_WINDOW || "3", 10) || 3)),
    verificationTokenMinutes: Math.min(60, Math.max(10, parseInt(process.env.EMAIL_OTP_TOKEN_MINUTES || "30", 10) || 30)),
    pepper: process.env.EMAIL_OTP_PEPPER || process.env.JWT_SECRET || "dev-only-change-in-production",
    /** Off in development by default; set EMAIL_OTP_DISABLE_LIMITS=false to enforce in dev. */
    limitsDisabled: (() => {
      const v = (process.env.EMAIL_OTP_DISABLE_LIMITS ?? "").trim().toLowerCase();
      if (["1", "true", "yes"].includes(v)) return true;
      if (["0", "false", "no"].includes(v)) return false;
      return process.env.NODE_ENV !== "production";
    })(),
  },
};

if (isProd && !config.jwt.secret) {
  throw new Error("JWT_SECRET is required in production");
}
