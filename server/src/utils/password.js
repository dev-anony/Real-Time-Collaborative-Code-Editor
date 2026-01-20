import bcrypt from "bcrypt";

const PASSWORD_SALT_ROUNDS = 12;

export const hashPassword = (password) =>
  bcrypt.hash(password, PASSWORD_SALT_ROUNDS);

export const verifyPassword = (password, passwordHash) =>
  bcrypt.compare(password, passwordHash);
