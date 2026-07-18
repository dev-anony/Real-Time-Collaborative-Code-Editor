import { AppError } from "../errors/app-error.js";

const supportedLanguages = new Set(["javascript", "python", "cpp"]);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validationError = (details) =>
  new AppError("Invalid snippet input", {
    statusCode: 400,
    code: "VALIDATION_ERROR",
    details,
  });

export const validateSnippetId = (value) => {
  const id = Number(value);

  if (!Number.isSafeInteger(id) || id < 1) {
    throw validationError({ id: "Snippet ID must be a positive integer" });
  }

  return id;
};

export const validateSnippetInput = (input) => {
  const title = typeof input?.title === "string" ? input.title.trim() : "";
  const language =
    typeof input?.language === "string" ? input.language.trim() : "";
  const code = input?.code;
  const errors = {};

  if (!title) {
    errors.title = "Title is required";
  } else if (title.length > 150) {
    errors.title = "Title must not exceed 150 characters";
  }

  if (!supportedLanguages.has(language)) {
    errors.language = "Choose a supported language";
  }

  if (typeof code !== "string") {
    errors.code = "Code must be a string";
  }

  if (Object.keys(errors).length > 0) {
    throw validationError(errors);
  }

  return { title, language, code };
};

export const validateCollaboratorInput = (input) => {
  const email =
    typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";
  const errors = {};

  if (!email) {
    errors.email = "Email is required";
  } else if (email.length > 255 || !EMAIL_PATTERN.test(email)) {
    errors.email = "Enter a valid email address";
  }

  if (Object.keys(errors).length > 0) {
    throw validationError(errors);
  }

  return { email };
};
