import { getUsageSummary } from "../repositories/analytics.repository.js";

export const getAnalyticsSummary = async (request, response) => {
  const summary = await getUsageSummary(request.auth.userId);

  response.status(200).json({
    success: true,
    data: { summary },
  });
};
