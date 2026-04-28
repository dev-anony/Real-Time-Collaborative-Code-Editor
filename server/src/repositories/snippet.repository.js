import { databasePool } from "../config/database.js";

const snippetColumns = `
  id,
  user_id AS userId,
  title,
  language,
  code,
  created_at AS createdAt,
  updated_at AS updatedAt
`;

const firstRow = (rows) => rows[0] || null;

export const listSnippetsByUser = async (userId) => {
  const [rows] = await databasePool.execute(
    `SELECT
      id,
      title,
      language,
      created_at AS createdAt,
      updated_at AS updatedAt
    FROM snippets
    WHERE user_id = ?
    ORDER BY updated_at DESC, id DESC`,
    [userId],
  );

  return rows;
};

export const findSnippetById = async (id, userId, executor = databasePool) => {
  const [rows] = await executor.execute(
    `SELECT ${snippetColumns}
    FROM snippets
    WHERE id = ? AND user_id = ?
    LIMIT 1`,
    [id, userId],
  );

  return firstRow(rows);
};

export const createSnippet = async (
  { userId, title, language, code },
  executor = databasePool,
) => {
  const [result] = await executor.execute(
    `INSERT INTO snippets (user_id, title, language, code)
    VALUES (?, ?, ?, ?)`,
    [userId, title, language, code],
  );

  return findSnippetById(result.insertId, userId, executor);
};

export const updateSnippet = async (
  {
    id,
    userId,
    title,
    language,
    code,
  },
  executor = databasePool,
) => {
  const [result] = await executor.execute(
    `UPDATE snippets
    SET title = ?, language = ?, code = ?
    WHERE id = ? AND user_id = ?`,
    [title, language, code, id, userId],
  );

  return result.affectedRows > 0
    ? findSnippetById(id, userId, executor)
    : null;
};

export const deleteSnippet = async (id, userId) => {
  const [result] = await databasePool.execute(
    "DELETE FROM snippets WHERE id = ? AND user_id = ?",
    [id, userId],
  );

  return result.affectedRows > 0;
};
