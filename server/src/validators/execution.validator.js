import { env } from "../config/env.js";
import { AppError } from "../errors/app-error.js";

export const supportedExecutionLanguages = Object.freeze([
  "javascript",
  "python",
  "cpp",
]);

const supportedLanguageSet = new Set(supportedExecutionLanguages);

const validationError = (details) =>
  new AppError("Invalid execution input", {
    statusCode: 400,
    code: "VALIDATION_ERROR",
    details,
  });

const byteLength = (value) => Buffer.byteLength(value, "utf8");

const normalizeLanguage = (value) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";

export const validateExecutionInput = (input) => {
  const language = normalizeLanguage(input?.language);
  const code = input?.code;
  const stdin = input?.stdin ?? "";
  const errors = {};

  if (!supportedLanguageSet.has(language)) {
    errors.language = "Choose a supported execution language";
  }

  if (typeof code !== "string") {
    errors.code = "Code must be a string";
  } else if (!code.trim()) {
    errors.code = "Code is required";
  } else if (byteLength(code) > env.execution.maxCodeBytes) {
    errors.code = `Code must not exceed ${env.execution.maxCodeBytes} bytes`;
  }

  if (typeof stdin !== "string") {
    errors.stdin = "Standard input must be a string";
  } else if (byteLength(stdin) > env.execution.maxStdinBytes) {
    errors.stdin =
      `Standard input must not exceed ${env.execution.maxStdinBytes} bytes`;
  }

  if (Object.keys(errors).length > 0) {
    throw validationError(errors);
  }

  return {
    language,
    code,
    stdin,
  };
};
