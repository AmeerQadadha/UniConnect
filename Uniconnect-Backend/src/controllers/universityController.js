import * as universityService from "../services/universityService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getList = asyncHandler(async (_req, res) => {
  const data = await universityService.listUniversities();
  return res.json({ data });
});
