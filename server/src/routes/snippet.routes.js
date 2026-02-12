import { Router } from "express";

import {
  addSnippet,
  editSnippet,
  getSnippet,
  listSnippets,
  removeSnippet,
} from "../controllers/snippet.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const snippetRouter = Router();

snippetRouter.use(requireAuth);
snippetRouter.route("/").get(listSnippets).post(addSnippet);
snippetRouter
  .route("/:id")
  .get(getSnippet)
  .put(editSnippet)
  .delete(removeSnippet);

export default snippetRouter;
