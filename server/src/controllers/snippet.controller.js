import { AppError } from "../errors/app-error.js";
import { withTransaction } from "../database/transaction.js";
import {
  createSnippet,
  deleteSnippet,
  findSnippetById,
  listSnippetsByUser,
  updateSnippet,
} from "../repositories/snippet.repository.js";
import {
  createSnippetVersion,
  findSnippetVersionDetail,
  listSnippetVersions,
  snippetVersionChangeTypes,
} from "../repositories/snippet-version.repository.js";
import {
  validateSnippetId,
  validateSnippetInput,
} from "../validators/snippet.validator.js";

const notFoundError = () =>
  new AppError("Snippet not found", {
    statusCode: 404,
    code: "SNIPPET_NOT_FOUND",
  });

const versionNotFoundError = () =>
  new AppError("Snippet version not found", {
    statusCode: 404,
    code: "SNIPPET_VERSION_NOT_FOUND",
  });

const parseHistoryLimit = (value) => {
  const limit = Number.parseInt(value ?? "20", 10);

  if (!Number.isSafeInteger(limit)) {
    return 20;
  }

  return Math.min(Math.max(limit, 1), 100);
};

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

export const listSnippetHistory = async (request, response) => {
  const id = validateSnippetId(request.params.id);
  const snippet = await findSnippetById(id, request.auth.userId);

  if (!snippet) {
    throw notFoundError();
  }

  const snippetVersions = await listSnippetVersions({
    snippetId: id,
    userId: request.auth.userId,
    limit: parseHistoryLimit(request.query.limit),
  });

  response.status(200).json({
    success: true,
    data: { snippet, snippetVersions },
  });
};

export const getSnippetHistoryVersion = async (request, response) => {
  const id = validateSnippetId(request.params.id);
  const versionId = validateSnippetId(request.params.versionId);
  const snippetVersion = await findSnippetVersionDetail({
    snippetId: id,
    versionId,
    userId: request.auth.userId,
  });

  if (!snippetVersion) {
    throw versionNotFoundError();
  }

  response.status(200).json({
    success: true,
    data: { snippetVersion },
  });
};

export const addSnippet = async (request, response) => {
  const input = validateSnippetInput(request.body);
  const { snippet, snippetVersion } = await withTransaction(async (executor) => {
    const snippet = await createSnippet(
      {
        userId: request.auth.userId,
        ...input,
      },
      executor,
    );
    const snippetVersion = await createSnippetVersion(
      {
        snippetId: snippet.id,
        userId: request.auth.userId,
        title: snippet.title,
        language: snippet.language,
        code: snippet.code,
        changeType: snippetVersionChangeTypes.create,
      },
      executor,
    );

    return { snippet, snippetVersion };
  });

  response.status(201).json({
    success: true,
    data: { snippet, snippetVersion },
  });
};

export const editSnippet = async (request, response) => {
  const id = validateSnippetId(request.params.id);
  const input = validateSnippetInput(request.body);
  const { snippet, snippetVersion } = await withTransaction(async (executor) => {
    const snippet = await updateSnippet(
      {
        id,
        userId: request.auth.userId,
        ...input,
      },
      executor,
    );

    if (!snippet) {
      return { snippet: null, snippetVersion: null };
    }

    const snippetVersion = await createSnippetVersion(
      {
        snippetId: snippet.id,
        userId: request.auth.userId,
        title: snippet.title,
        language: snippet.language,
        code: snippet.code,
        changeType: snippetVersionChangeTypes.update,
      },
      executor,
    );

    return { snippet, snippetVersion };
  });

  if (!snippet) {
    throw notFoundError();
  }

  response.status(200).json({
    success: true,
    data: { snippet, snippetVersion },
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
