import { randomUUID } from "node:crypto";

export const executionJobStatuses = Object.freeze({
  queued: "queued",
  running: "running",
  completed: "completed",
  failed: "failed",
  timedOut: "timed_out",
});

export const executionResultStatuses = Object.freeze({
  accepted: "accepted",
  compileError: "compile_error",
  runtimeError: "runtime_error",
  success: "success",
  timeout: "timeout",
  internalError: "internal_error",
});

const now = () => new Date().toISOString();

export const createExecutionJob = ({ userId, language, code, stdin = "" }) => {
  const timestamp = now();

  return {
    id: randomUUID(),
    userId,
    language,
    code,
    stdin,
    status: executionJobStatuses.queued,
    resultStatus: executionResultStatuses.accepted,
    stdout: "",
    stderr: "",
    exitCode: null,
    signal: null,
    durationMs: null,
    errorMessage: null,
    createdAt: timestamp,
    startedAt: null,
    finishedAt: null,
    updatedAt: timestamp,
  };
};

export const markExecutionJobRunning = (job) => {
  const timestamp = now();

  return {
    ...job,
    status: executionJobStatuses.running,
    startedAt: timestamp,
    updatedAt: timestamp,
  };
};

export const completeExecutionJob = (
  job,
  {
    resultStatus = executionResultStatuses.success,
    stdout = "",
    stderr = "",
    exitCode = 0,
    signal = null,
    durationMs = null,
  } = {},
) => {
  const timestamp = now();

  return {
    ...job,
    status: executionJobStatuses.completed,
    resultStatus,
    stdout,
    stderr,
    exitCode,
    signal,
    durationMs,
    finishedAt: timestamp,
    updatedAt: timestamp,
  };
};

export const failExecutionJob = (
  job,
  {
    resultStatus = executionResultStatuses.internalError,
    errorMessage = "Execution failed",
    stdout = "",
    stderr = "",
    exitCode = null,
    signal = null,
    durationMs = null,
  } = {},
) => {
  const timestamp = now();

  return {
    ...job,
    status:
      resultStatus === executionResultStatuses.timeout
        ? executionJobStatuses.timedOut
        : executionJobStatuses.failed,
    resultStatus,
    stdout,
    stderr,
    exitCode,
    signal,
    durationMs,
    errorMessage,
    finishedAt: timestamp,
    updatedAt: timestamp,
  };
};

export const serializeExecutionJob = (job) => ({
  id: job.id,
  language: job.language,
  status: job.status,
  resultStatus: job.resultStatus,
  stdout: job.stdout,
  stderr: job.stderr,
  exitCode: job.exitCode,
  signal: job.signal,
  durationMs: job.durationMs,
  errorMessage: job.errorMessage,
  createdAt: job.createdAt,
  startedAt: job.startedAt,
  finishedAt: job.finishedAt,
  updatedAt: job.updatedAt,
});
