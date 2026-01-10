import { env } from "../config/env.js";

export const notFoundHandler = (request, response) => {
  response.status(404).json({
    success: false,
    error: {
      message: `Route not found: ${request.method} ${request.originalUrl}`,
    },
  });
};

export const errorHandler = (error, request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  const statusCode =
    Number.isInteger(error.statusCode) && error.statusCode >= 400
      ? error.statusCode
      : 500;

  const message =
    statusCode === 500 && env.nodeEnv === "production"
      ? "Internal server error"
      : error.message || "Internal server error";

  const payload = {
    success: false,
    error: {
      message,
    },
  };

  if (env.nodeEnv !== "production" && error.stack) {
    payload.error.stack = error.stack;
  }

  response.status(statusCode).json(payload);
};
