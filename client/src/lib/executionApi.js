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
