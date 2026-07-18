import { apiRequest } from "./api.js";

export const listSnippets = ({ token }) =>
  apiRequest("/snippets", { token });

export const getSnippet = ({ token, snippetId }) =>
  apiRequest(`/snippets/${snippetId}`, { token });

export const createSnippet = ({ token, title, language, code }) =>
  apiRequest("/snippets", {
    token,
    method: "POST",
    body: { title, language, code },
  });

export const updateSnippet = ({ token, snippetId, title, language, code }) =>
  apiRequest(`/snippets/${snippetId}`, {
    token,
    method: "PUT",
    body: { title, language, code },
  });

export const deleteSnippet = ({ token, snippetId }) =>
  apiRequest(`/snippets/${snippetId}`, {
    token,
    method: "DELETE",
  });

export const listSnippetVersions = ({ token, snippetId, limit = 20 }) => {
  const searchParams = new URLSearchParams({
    limit: String(limit),
  });

  return apiRequest(`/snippets/${snippetId}/versions?${searchParams}`, {
    token,
  });
};

export const getSnippetVersion = ({ token, snippetId, versionId }) =>
  apiRequest(`/snippets/${snippetId}/versions/${versionId}`, { token });

export const listSnippetCollaborators = ({ token, snippetId }) =>
  apiRequest(`/snippets/${snippetId}/collaborators`, { token });

export const addSnippetCollaborator = ({ token, snippetId, email }) =>
  apiRequest(`/snippets/${snippetId}/collaborators`, {
    token,
    method: "POST",
    body: { email },
  });
