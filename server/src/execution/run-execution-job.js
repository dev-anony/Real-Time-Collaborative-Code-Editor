import { AppError } from "../errors/app-error.js";
import { runCppJob } from "./cpp-runner.js";
import { runJavaScriptJob } from "./javascript-runner.js";
import { runPythonJob } from "./python-runner.js";

const runnersByLanguage = Object.freeze({
  cpp: runCppJob,
  javascript: runJavaScriptJob,
  python: runPythonJob,
});

export const runExecutionJob = async (job) => {
  const runner = runnersByLanguage[job.language];

  if (!runner) {
    throw new AppError("Execution language is not supported", {
      statusCode: 400,
      code: "UNSUPPORTED_EXECUTION_LANGUAGE",
      details: { language: job.language },
    });
  }

  return runner(job);
};
