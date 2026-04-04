import { writeFile } from "node:fs/promises";
import path from "node:path";

import { env } from "../config/env.js";
import {
  completeExecutionJob,
  executionResultStatuses,
  failExecutionJob,
  markExecutionJobRunning,
} from "./execution-job.js";
import { runProcess } from "./process-runner.js";
import { createJobWorkspace, removeJobWorkspace } from "./workspace.js";

const writeJavaScriptSource = async (workspacePath, code) => {
  const sourceFilename = "main.js";
  const sourcePath = path.join(workspacePath, sourceFilename);

  await writeFile(sourcePath, code, "utf8");

  return sourceFilename;
};

const mapProcessResultToJob = (job, processResult) => {
  if (processResult.timedOut) {
    return failExecutionJob(job, {
      resultStatus: executionResultStatuses.timeout,
      errorMessage: "JavaScript execution timed out",
      ...processResult,
    });
  }

  if (processResult.exitCode !== 0) {
    return failExecutionJob(job, {
      resultStatus: executionResultStatuses.runtimeError,
      errorMessage: "JavaScript execution failed",
      ...processResult,
    });
  }

  return completeExecutionJob(job, {
    resultStatus: executionResultStatuses.success,
    ...processResult,
  });
};

export const runJavaScriptJob = async (job) => {
  const runningJob = markExecutionJobRunning(job);
  const workspacePath = await createJobWorkspace(runningJob);

  try {
    const sourceFilename = await writeJavaScriptSource(
      workspacePath,
      runningJob.code,
    );
    const processResult = await runProcess({
      command: env.execution.binaries.node,
      args: [sourceFilename],
      cwd: workspacePath,
      stdin: runningJob.stdin,
    });

    return mapProcessResultToJob(runningJob, processResult);
  } catch (error) {
    return failExecutionJob(runningJob, {
      resultStatus: executionResultStatuses.internalError,
      errorMessage: error.message,
    });
  } finally {
    await removeJobWorkspace(workspacePath);
  }
};
