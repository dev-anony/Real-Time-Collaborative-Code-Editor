import {
  createExecutionJob,
  serializeExecutionJob,
} from "../execution/execution-job.js";
import { runExecutionJob } from "../execution/run-execution-job.js";
import {
  createExecutionRun,
  listExecutionRunsByUser,
} from "../repositories/execution-run.repository.js";
import { validateExecutionInput } from "../validators/execution.validator.js";

const parseHistoryLimit = (value) => {
  const limit = Number.parseInt(value ?? "20", 10);

  if (!Number.isSafeInteger(limit)) {
    return 20;
  }

  return Math.min(Math.max(limit, 1), 100);
};

export const executeCode = async (request, response) => {
  const input = validateExecutionInput(request.body);
  const job = createExecutionJob({
    userId: request.auth.userId,
    ...input,
  });
  const completedJob = await runExecutionJob(job);
  const executionRun = await createExecutionRun(completedJob);

  response.status(200).json({
    success: true,
    data: {
      execution: serializeExecutionJob(completedJob),
      executionRun,
    },
  });
};

export const listExecutionHistory = async (request, response) => {
  const limit = parseHistoryLimit(request.query.limit);
  const executionRuns = await listExecutionRunsByUser(
    request.auth.userId,
    limit,
  );

  response.status(200).json({
    success: true,
    data: { executionRuns },
  });
};
