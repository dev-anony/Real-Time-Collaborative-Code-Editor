const defaultApiUrl = "http://localhost:5000/api";

const normalizeUrl = (value) => value.trim().replace(/\/+$/, "");

export const clientEnv = Object.freeze({
  apiUrl: normalizeUrl(import.meta.env.VITE_API_URL || defaultApiUrl),
});
