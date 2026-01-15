import { AppError } from "../errors/app-error.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_BYTES = 72;

const validationError = (details) =>
  new AppError("Invalid authentication input", {
    statusCode: 400,
    code: "VALIDATION_ERROR",
    details,
  });

const isRecord = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const normalizeName = (value) =>
  typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";

const normalizeEmail = (value) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";

const validateName = (name, errors) => {
  if (!name) {
    errors.name = "Name is required";
  } else if (name.length < 2 || name.length > 100) {
    errors.name = "Name must be between 2 and 100 characters";
  }
};

const validateEmail = (email, errors) => {
  if (!email) {
    errors.email = "Email is required";
  } else if (email.length > 255 || !EMAIL_PATTERN.test(email)) {
    errors.email = "Enter a valid email address";
  }
};

const validatePassword = (password, errors) => {
  if (typeof password !== "string" || password.length === 0) {
    errors.password = "Password is required";
    return;
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  } else if (Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES) {
    errors.password = `Password must not exceed ${MAX_PASSWORD_BYTES} bytes`;
  } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.password = "Password must include at least one letter and one number";
  }
};

const ensureObjectInput = (input) => {
  if (!isRecord(input)) {
    throw validationError({
      body: "Request body must be a JSON object",
    });
  }
};

export const validateRegistrationInput = (input) => {
  ensureObjectInput(input);

  const name = normalizeName(input.name);
  const email = normalizeEmail(input.email);
  const password = input.password;
  const errors = {};

  validateName(name, errors);
  validateEmail(email, errors);
  validatePassword(password, errors);

  if (Object.keys(errors).length > 0) {
    throw validationError(errors);
  }

  return { name, email, password };
};

export const validateLoginInput = (input) => {
  ensureObjectInput(input);

  const email = normalizeEmail(input.email);
  const password = input.password;
  const errors = {};

  validateEmail(email, errors);

  if (typeof password !== "string" || password.length === 0) {
    errors.password = "Password is required";
  }

  if (Object.keys(errors).length > 0) {
    throw validationError(errors);
  }

  return { email, password };
};
