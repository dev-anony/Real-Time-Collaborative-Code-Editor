import { databasePool } from "../config/database.js";

const snippetColumns = `
  s.id,
  s.user_id AS userId,
  owner.name AS ownerName,
  owner.email AS ownerEmail,
  s.title,
  s.language,
  s.code,
  s.created_at AS createdAt,
  s.updated_at AS updatedAt
`;

const firstRow = (rows) => rows[0] || null;

export const listSnippetsByUser = async (userId) => {
  const [rows] = await databasePool.execute(
    `SELECT
      s.id,
      s.user_id AS userId,
      owner.name AS ownerName,
      owner.email AS ownerEmail,
      s.title,
      s.language,
      s.created_at AS createdAt,
      s.updated_at AS updatedAt,
      CASE
        WHEN s.user_id = ? THEN 'owner'
        ELSE 'collaborator'
      END AS accessRole
    FROM snippets s
    INNER JOIN users owner ON owner.id = s.user_id
    LEFT JOIN snippet_collaborators sc
      ON sc.snippet_id = s.id AND sc.user_id = ?
    WHERE s.user_id = ? OR sc.user_id = ?
    ORDER BY s.updated_at DESC, s.id DESC`,
    [userId, userId, userId, userId],
  );

  return rows;
};

export const findSnippetById = async (id, userId, executor = databasePool) => {
  const [rows] = await executor.execute(
    `SELECT
      ${snippetColumns},
      CASE
        WHEN s.user_id = ? THEN 'owner'
        ELSE 'collaborator'
      END AS accessRole
    FROM snippets s
    INNER JOIN users owner ON owner.id = s.user_id
    WHERE s.id = ?
      AND (
        s.user_id = ?
        OR EXISTS (
          SELECT 1
          FROM snippet_collaborators sc
          WHERE sc.snippet_id = s.id AND sc.user_id = ?
        )
      )
    LIMIT 1`,
    [userId, id, userId, userId],
  );

  return firstRow(rows);
};

export const findSnippetOwnedByUser = async (
  id,
  userId,
  executor = databasePool,
) => {
  const [rows] = await executor.execute(
    `SELECT ${snippetColumns}, 'owner' AS accessRole
    FROM snippets s
    INNER JOIN users owner ON owner.id = s.user_id
    WHERE s.id = ? AND s.user_id = ?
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
    WHERE id = ?
      AND (
        user_id = ?
        OR EXISTS (
          SELECT 1
          FROM snippet_collaborators sc
          WHERE sc.snippet_id = snippets.id AND sc.user_id = ?
        )
      )`,
    [title, language, code, id, userId, userId],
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
