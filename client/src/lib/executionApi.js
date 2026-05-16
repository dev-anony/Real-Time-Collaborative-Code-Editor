import { apiRequest } from "./api.js";

export const executeCode = ({ token, language, code, stdin }) =>
  apiRequest("/executions", {
    token,
    method: "POST",
    body: {
      language,
      code,
      stdin,
    },
  });

export const listExecutionRuns = ({ token, limit = 5 }) => {
  const searchParams = new URLSearchParams({
    limit: String(limit),
  });

  return apiRequest(`/executions?${searchParams}`, { token });
};
