import { apiRequest } from "./api.js";

export const getAnalyticsSummary = ({ token }) =>
  apiRequest("/analytics/summary", { token });
