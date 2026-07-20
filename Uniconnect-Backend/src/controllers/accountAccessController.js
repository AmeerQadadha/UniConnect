import * as accountAccessService from "../services/accountAccessService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getMeAccessState = asyncHandler(async (req, res) => {
  const data = await accountAccessService.getAccountAccessState(req.user.id);
  return res.json(data);
});
