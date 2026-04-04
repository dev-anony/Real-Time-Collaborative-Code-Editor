import { mkdir, rm } from "node:fs/promises";
import path from "node:path";

import { env } from "../config/env.js";

export const createJobWorkspace = async (job) => {
  const workspacePath = path.resolve(env.execution.workDir, job.id);

  await mkdir(workspacePath, { recursive: true });

  return workspacePath;
};

export const removeJobWorkspace = async (workspacePath) => {
  try {
    await rm(workspacePath, {
      force: true,
      recursive: true,
    });
  } catch (error) {
    console.warn(`Failed to remove execution workspace ${workspacePath}`, error);
  }
};
