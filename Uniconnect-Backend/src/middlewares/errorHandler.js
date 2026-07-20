import { AppError } from "../utils/AppError.js";

/**
 * @param {Error & { isJoi?: boolean; code?: string; statusCode?: number; details?: unknown }} err
 * @param {import('express').Request} _req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} _next
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err.isJoi || err.name === "ValidationError") {
    return res.status(400).json({
      code: "VALIDATION_ERROR",
      message: err.message,
      details: "details" in err ? err.details : undefined,
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      code: err.code,
      message: err.message,
      ...(err.details != null ? { details: err.details } : {}),
    });
  }

  const maybeCode = err && typeof err === "object" && "code" in err ? String(/** @type {{ code?: string }} */ (err).code) : "";
  if (maybeCode === "LIMIT_FILE_SIZE") {
    return res.status(400).json({
      code: "FILE_TOO_LARGE",
      message: "File too large (max 10 MB)",
    });
  }
  if (maybeCode === "LIMIT_UNEXPECTED_FILE") {
    return res.status(400).json({
      code: "INVALID_UPLOAD",
      message: "Unexpected file field",
    });
  }
  if (err instanceof Error && String(err.message).includes("Only PDF")) {
    return res.status(400).json({
      code: "INVALID_FILE_TYPE",
      message: err.message,
    });
  }

  const pgCode = err && typeof err === "object" && "code" in err ? String(/** @type {{ code?: string }} */ (err).code) : undefined;
  if (pgCode === "23505") {
    return res.status(409).json({
      code: "CONFLICT",
      message: "A record with that value already exists",
    });
  }

  if (pgCode === "23503") {
    return res.status(400).json({
      code: "FOREIGN_KEY_ERROR",
      message: "Invalid reference in request",
    });
  }

  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    console.error(err);
  } else {
    console.error(err.message);
  }
  return res.status(500).json({
    code: "INTERNAL_ERROR",
    message: isProd ? "Internal server error" : err.message,
  });
}
