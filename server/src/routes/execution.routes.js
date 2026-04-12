import { Router } from "express";

import {
  executeCode,
  listExecutionHistory,
} from "../controllers/execution.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const executionRouter = Router();

executionRouter.use(requireAuth);
executionRouter.route("/").get(listExecutionHistory).post(executeCode);

export default executionRouter;
