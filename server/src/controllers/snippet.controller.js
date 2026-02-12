import { AppError } from "../errors/app-error.js";
import {
  createSnippet,
  deleteSnippet,
  findSnippetById,
  listSnippetsByUser,
  updateSnippet,
} from "../repositories/snippet.repository.js";
import {
  validateSnippetId,
  validateSnippetInput,
} from "../validators/snippet.validator.js";

const notFoundError = () =>
  new AppError("Snippet not found", {
    statusCode: 404,
    code: "SNIPPET_NOT_FOUND",
  });

export const listSnippets = async (request, response) => {
  const snippets = await listSnippetsByUser(request.auth.userId);

  response.status(200).json({
    success: true,
    data: { snippets },
  });
};

export const getSnippet = async (request, response) => {
  const id = validateSnippetId(request.params.id);
  const snippet = await findSnippetById(id, request.auth.userId);

  if (!snippet) {
    throw notFoundError();
  }

  response.status(200).json({
    success: true,
    data: { snippet },
  });
};

export const addSnippet = async (request, response) => {
  const input = validateSnippetInput(request.body);
  const snippet = await createSnippet({
    userId: request.auth.userId,
    ...input,
  });

  response.status(201).json({
    success: true,
    data: { snippet },
  });
};

export const editSnippet = async (request, response) => {
  const id = validateSnippetId(request.params.id);
  const input = validateSnippetInput(request.body);
  const snippet = await updateSnippet({
    id,
    userId: request.auth.userId,
    ...input,
  });

  if (!snippet) {
    throw notFoundError();
  }

  response.status(200).json({
    success: true,
    data: { snippet },
  });
};

export const removeSnippet = async (request, response) => {
  const id = validateSnippetId(request.params.id);
  const wasDeleted = await deleteSnippet(id, request.auth.userId);

  if (!wasDeleted) {
    throw notFoundError();
  }

  response.status(204).send();
};
