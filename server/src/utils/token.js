import jwt from "jsonwebtoken";

import { env } from "../config/env.js";
import { AppError } from "../errors/app-error.js";

const requireJwtSecret = () => {
  if (!env.jwt.secret) {
    throw new Error("JWT_SECRET must be configured");
  }

  if (Buffer.byteLength(env.jwt.secret, "utf8") < 32) {
    throw new Error("JWT_SECRET must be at least 32 bytes");
  }

  return env.jwt.secret;
};

export const createAccessToken = (userId) =>
  jwt.sign({}, requireJwtSecret(), {
    subject: String(userId),
    expiresIn: env.jwt.expiresIn,
    issuer: env.jwt.issuer,
    audience: env.jwt.audience,
    algorithm: "HS256",
  });

export const verifyAccessToken = (token) => {
  try {
    const payload = jwt.verify(token, requireJwtSecret(), {
      issuer: env.jwt.issuer,
      audience: env.jwt.audience,
      algorithms: ["HS256"],
    });

    if (!payload.sub) {
      throw new AppError("Invalid access token", {
        statusCode: 401,
        code: "INVALID_TOKEN",
      });
    }

    return payload;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (
      error instanceof jwt.JsonWebTokenError ||
      error instanceof jwt.TokenExpiredError ||
      error instanceof jwt.NotBeforeError
    ) {
      throw new AppError("Invalid or expired access token", {
        statusCode: 401,
        code: "INVALID_TOKEN",
      });
    }

    throw error;
  }
};
