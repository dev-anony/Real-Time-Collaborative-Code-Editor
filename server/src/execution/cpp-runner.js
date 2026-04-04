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

const executableName = process.platform === "win32" ? "main.exe" : "main";

const writeCppSource = async (workspacePath, code) => {
  const sourceFilename = "main.cpp";
  const sourcePath = path.join(workspacePath, sourceFilename);

  await writeFile(sourcePath, code, "utf8");

  return sourceFilename;
};

const compileCppSource = ({ sourceFilename, workspacePath }) =>
  runProcess({
    command: env.execution.binaries.cppCompiler,
    args: [
      sourceFilename,
      "-std=c++17",
      "-O2",
      "-pipe",
      "-o",
      executableName,
    ],
    cwd: workspacePath,
    stdin: "",
  });

const runCppExecutable = ({ workspacePath, stdin }) =>
  runProcess({
    command: path.join(workspacePath, executableName),
    cwd: workspacePath,
    stdin,
  });

const mapCompileResultToJob = (job, compileResult) => {
  if (compileResult.timedOut) {
    return failExecutionJob(job, {
      resultStatus: executionResultStatuses.timeout,
      errorMessage: "C++ compilation timed out",
      ...compileResult,
    });
  }

  return failExecutionJob(job, {
    resultStatus: executionResultStatuses.compileError,
    errorMessage: "C++ compilation failed",
    ...compileResult,
  });
};

const mapRunResultToJob = (job, runResult) => {
  if (runResult.timedOut) {
    return failExecutionJob(job, {
      resultStatus: executionResultStatuses.timeout,
      errorMessage: "C++ execution timed out",
      ...runResult,
    });
  }

  if (runResult.exitCode !== 0) {
    return failExecutionJob(job, {
      resultStatus: executionResultStatuses.runtimeError,
      errorMessage: "C++ execution failed",
      ...runResult,
    });
  }

  return completeExecutionJob(job, {
    resultStatus: executionResultStatuses.success,
    ...runResult,
  });
};

export const runCppJob = async (job) => {
  const runningJob = markExecutionJobRunning(job);
  const workspacePath = await createJobWorkspace(runningJob);

  try {
    const sourceFilename = await writeCppSource(
      workspacePath,
      runningJob.code,
    );
    const compileResult = await compileCppSource({
      sourceFilename,
      workspacePath,
    });

    if (compileResult.exitCode !== 0 || compileResult.timedOut) {
      return mapCompileResultToJob(runningJob, compileResult);
    }

    const runResult = await runCppExecutable({
      workspacePath,
      stdin: runningJob.stdin,
    });

    return mapRunResultToJob(runningJob, runResult);
  } catch (error) {
    return failExecutionJob(runningJob, {
      resultStatus: executionResultStatuses.internalError,
      errorMessage: error.message,
    });
  } finally {
    await removeJobWorkspace(workspacePath);
  }
};
