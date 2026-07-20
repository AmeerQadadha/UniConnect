import { asyncHandler } from "../utils/asyncHandler.js";
import { checkDb, checkDbNow } from "../services/healthService.js";

export const getHealth = asyncHandler(async (req, res) => {
  const result = await checkDb();
  if (result.database !== "ok") {
    return res.status(503).json({
      status: "degraded",
      database: "error",
    });
  }
  return res.json({
    status: "ok",
    database: "ok",
  });
});

export const getHealthDb = asyncHandler(async (req, res) => {
  const result = await checkDbNow();
  if (!result.ok) {
    return res.status(503).json({
      ok: false,
      error: result.error,
    });
  }
  return res.json({
    ok: true,
    now: result.now,
  });
});
