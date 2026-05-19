import { Router } from "express";

import { getAnalyticsSummary } from "../controllers/analytics.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const analyticsRouter = Router();

analyticsRouter.use(requireAuth);
analyticsRouter.get("/summary", getAnalyticsSummary);

export default analyticsRouter;
