import jwt from "jsonwebtoken";
import { config } from "../config/env.js";

/**
 * @param {object} payload
 * @param {string} payload.sub
 * @param {string} payload.role
 * @param {string} [payload.studentId]
 * @param {string} [payload.companyId]
 * @param {string} [payload.universityId]
 */
export function signToken(payload) {
  return jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });
}

/**
 * @param {string} token
 */
export function verifyToken(token) {
  return /** @type {import('jsonwebtoken').JwtPayload & { sub: string; role: string; studentId?: string; companyId?: string; universityId?: string }} */ (
    jwt.verify(token, config.jwt.secret)
  );
}
