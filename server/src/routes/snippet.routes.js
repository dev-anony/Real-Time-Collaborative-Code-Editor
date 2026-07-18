import { Router } from "express";

import {
  addCollaborator,
  addSnippet,
  editSnippet,
  getSnippet,
  getSnippetHistoryVersion,
  listCollaborators,
  listSnippetHistory,
  listSnippets,
  removeSnippet,
} from "../controllers/snippet.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const snippetRouter = Router();

snippetRouter.use(requireAuth);
snippetRouter.route("/").get(listSnippets).post(addSnippet);
snippetRouter.route("/:id/collaborators").get(listCollaborators).post(addCollaborator);
snippetRouter.route("/:id/versions").get(listSnippetHistory);
snippetRouter.route("/:id/versions/:versionId").get(getSnippetHistoryVersion);
snippetRouter
  .route("/:id")
  .get(getSnippet)
  .put(editSnippet)
  .delete(removeSnippet);

export default snippetRouter;
