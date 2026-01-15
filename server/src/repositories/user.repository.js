import { databasePool } from "../config/database.js";
import { AppError } from "../errors/app-error.js";

const publicUserColumns = `
  id,
  name,
  email,
  created_at AS createdAt,
  updated_at AS updatedAt
`;

const authenticationUserColumns = `
  ${publicUserColumns},
  password_hash AS passwordHash
`;

const firstRow = (rows) => rows[0] || null;

const isDuplicateEntryError = (error) =>
  error?.code === "ER_DUP_ENTRY" || error?.errno === 1062;

export const findUserById = async (id) => {
  const [rows] = await databasePool.execute(
    `SELECT ${publicUserColumns} FROM users WHERE id = ? LIMIT 1`,
    [id],
  );

  return firstRow(rows);
};

export const findUserByEmail = async (email) => {
  const [rows] = await databasePool.execute(
    `SELECT ${authenticationUserColumns} FROM users WHERE email = ? LIMIT 1`,
    [email],
  );

  return firstRow(rows);
};

export const createUser = async ({ name, email, passwordHash }) => {
  try {
    const [result] = await databasePool.execute(
      "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
      [name, email, passwordHash],
    );

    return findUserById(result.insertId);
  } catch (error) {
    if (isDuplicateEntryError(error)) {
      throw new AppError("An account with this email already exists", {
        statusCode: 409,
        code: "EMAIL_IN_USE",
      });
    }

    throw error;
  }
};
