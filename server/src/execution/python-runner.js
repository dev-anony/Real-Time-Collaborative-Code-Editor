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

const writePythonSource = async (workspacePath, code) => {
  const sourceFilename = "main.py";
  const sourcePath = path.join(workspacePath, sourceFilename);

  await writeFile(sourcePath, code, "utf8");

  return sourceFilename;
};

const mapProcessResultToJob = (job, processResult) => {
  if (processResult.timedOut) {
    return failExecutionJob(job, {
      resultStatus: executionResultStatuses.timeout,
      errorMessage: "Python execution timed out",
      ...processResult,
    });
  }

  if (processResult.exitCode !== 0) {
    return failExecutionJob(job, {
      resultStatus: executionResultStatuses.runtimeError,
      errorMessage: "Python execution failed",
      ...processResult,
    });
  }

  return completeExecutionJob(job, {
    resultStatus: executionResultStatuses.success,
    ...processResult,
  });
};

export const runPythonJob = async (job) => {
  const runningJob = markExecutionJobRunning(job);
  const workspacePath = await createJobWorkspace(runningJob);

  try {
    const sourceFilename = await writePythonSource(
      workspacePath,
      runningJob.code,
    );
    const processResult = await runProcess({
      command: env.execution.binaries.python,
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
