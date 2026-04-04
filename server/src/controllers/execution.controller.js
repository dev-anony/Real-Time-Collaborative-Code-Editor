import {
  createExecutionJob,
  serializeExecutionJob,
} from "../execution/execution-job.js";
import { runExecutionJob } from "../execution/run-execution-job.js";
import { validateExecutionInput } from "../validators/execution.validator.js";

export const executeCode = async (request, response) => {
  const input = validateExecutionInput(request.body);
  const job = createExecutionJob({
    userId: request.auth.userId,
    ...input,
  });
  const completedJob = await runExecutionJob(job);

  response.status(200).json({
    success: true,
    data: {
      execution: serializeExecutionJob(completedJob),
    },
  });
};
