const defaultApiUrl = "http://localhost:5000/api";

const normalizeUrl = (value) => value.trim().replace(/\/+$/, "");

const apiUrl = normalizeUrl(import.meta.env.VITE_API_URL || defaultApiUrl);
const defaultSocketUrl = apiUrl.replace(/\/api$/, "");

export const clientEnv = Object.freeze({
  apiUrl,
  socketUrl: normalizeUrl(import.meta.env.VITE_SOCKET_URL || defaultSocketUrl),
});
