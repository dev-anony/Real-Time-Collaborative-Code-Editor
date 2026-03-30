import { spawn } from "node:child_process";
import { performance } from "node:perf_hooks";

import { env } from "../config/env.js";

const appendLimitedOutput = (current, chunk, maxBytes) => {
  const nextOutput = current + chunk.toString("utf8");
  const nextBuffer = Buffer.from(nextOutput, "utf8");

  if (nextBuffer.byteLength <= maxBytes) {
    return {
      output: nextOutput,
      wasTruncated: false,
    };
  }

  return {
    output: nextBuffer.subarray(0, maxBytes).toString("utf8"),
    wasTruncated: true,
  };
};

const createTruncationMessage = (streamName, maxOutputBytes) =>
  `\n[${streamName} truncated after ${maxOutputBytes} bytes]\n`;

const createChildEnvironment = () =>
  Object.fromEntries(
    Object.entries({
      PATH: process.env.PATH,
      Path: process.env.Path,
      SystemRoot: process.env.SystemRoot,
      TEMP: process.env.TEMP,
      TMP: process.env.TMP,
    }).filter(([, value]) => Boolean(value)),
  );

export const runProcess = ({
  command,
  args = [],
  cwd,
  stdin = "",
  timeoutMs = env.execution.timeoutMs,
  maxOutputBytes = env.execution.maxOutputBytes,
}) =>
  new Promise((resolve, reject) => {
    const startedAt = performance.now();
    let stdout = "";
    let stderr = "";
    let wasKilledByTimeout = false;
    let stdoutTruncated = false;
    let stderrTruncated = false;

    const child = spawn(command, args, {
      cwd,
      windowsHide: true,
      stdio: ["pipe", "pipe", "pipe"],
      env: createChildEnvironment(),
    });

    const timeout = setTimeout(() => {
      wasKilledByTimeout = true;
      child.kill("SIGKILL");
    }, timeoutMs);

    child.stdout.on("data", (chunk) => {
      if (stdoutTruncated) {
        return;
      }

      const nextStdout = appendLimitedOutput(stdout, chunk, maxOutputBytes);

      stdout = nextStdout.output;
      stdoutTruncated = nextStdout.wasTruncated;

      if (stdoutTruncated) {
        stdout += createTruncationMessage("stdout", maxOutputBytes);
      }
    });

    child.stderr.on("data", (chunk) => {
      if (stderrTruncated) {
        return;
      }

      const nextStderr = appendLimitedOutput(stderr, chunk, maxOutputBytes);

      stderr = nextStderr.output;
      stderrTruncated = nextStderr.wasTruncated;

      if (stderrTruncated) {
        stderr += createTruncationMessage("stderr", maxOutputBytes);
      }
    });

    child.on("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });

    child.on("close", (exitCode, signal) => {
      clearTimeout(timeout);

      resolve({
        exitCode,
        signal,
        stdout,
        stderr,
        timedOut: wasKilledByTimeout,
        stdoutTruncated,
        stderrTruncated,
        durationMs: Math.round(performance.now() - startedAt),
      });
    });

    child.stdin.on("error", () => {});
    child.stdin.end(stdin);
  });
