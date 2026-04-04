import { Router } from "express";

import { executeCode } from "../controllers/execution.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const executionRouter = Router();

executionRouter.use(requireAuth);
executionRouter.post("/", executeCode);

export default executionRouter;
