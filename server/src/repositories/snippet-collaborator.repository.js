import { databasePool } from "../config/database.js";
import { AppError } from "../errors/app-error.js";

const collaboratorColumns = `
  sc.id,
  sc.snippet_id AS snippetId,
  sc.user_id AS userId,
  u.name,
  u.email,
  sc.created_by AS createdBy,
  sc.created_at AS createdAt
`;

const isDuplicateEntryError = (error) =>
  error?.code === "ER_DUP_ENTRY" || error?.errno === 1062;

export const listSnippetCollaborators = async (snippetId) => {
  const [rows] = await databasePool.execute(
    `SELECT ${collaboratorColumns}
    FROM snippet_collaborators sc
    INNER JOIN users u ON u.id = sc.user_id
    WHERE sc.snippet_id = ?
    ORDER BY sc.created_at ASC, sc.id ASC`,
    [snippetId],
  );

  return rows;
};

export const addSnippetCollaborator = async ({
  snippetId,
  userId,
  createdBy,
}) => {
  try {
    await databasePool.execute(
      `INSERT INTO snippet_collaborators (snippet_id, user_id, created_by)
      VALUES (?, ?, ?)`,
      [snippetId, userId, createdBy],
    );
  } catch (error) {
    if (isDuplicateEntryError(error)) {
      throw new AppError("User already has access to this snippet", {
        statusCode: 409,
        code: "COLLABORATOR_EXISTS",
      });
    }

    throw error;
  }

  return listSnippetCollaborators(snippetId);
};
