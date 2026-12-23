import { spawn } from "node:child_process";
import { DockerError } from "../../errors/docker.error.ts";
import type { IDockerCliClientOptions } from "../../core/docker.types.ts";

export class DockerCliTransport {
  private readonly executable: string;
  private readonly cwd: string | undefined;
  private readonly env: NodeJS.ProcessEnv;
  private readonly timeoutMs: number;

  constructor(options: IDockerCliClientOptions) {
    this.executable = options.executable ?? "docker";
    this.cwd = options.cwd;
    this.env = { ...process.env, ...options.env };
    this.timeoutMs = options.timeoutMs ?? 120_000;
  }

  run(args: string[], operation: string, timeoutMs = this.timeoutMs): Promise<string> {
    return new Promise((resolve, reject) => {
      const child = spawn(this.executable, args, {
        cwd: this.cwd,
        env: this.env,
        shell: false,
        stdio: ["ignore", "pipe", "pipe"],
      });
      const stdout: Buffer[] = [];
      const stderr: Buffer[] = [];
      let capturedBytes = 0;
      let timedOut = false;
      let outputTooLarge = false;
      let settled = false;

      const append = (target: Buffer[], chunk: Buffer) => {
        capturedBytes += chunk.length;
        if (capturedBytes > 32 * 1024 * 1024) {
          outputTooLarge = true;
          child.kill("SIGTERM");
          return;
        }
        target.push(chunk);
      };

      child.stdout.on("data", (chunk: Buffer) => append(stdout, chunk));
      child.stderr.on("data", (chunk: Buffer) => append(stderr, chunk));
      child.once("error", (cause) => {
        if (settled) return;
        settled = true;
        reject(new DockerError(`Could not execute Docker CLI for ${operation}: ${cause.message}`, {
          operation,
          cause,
        }));
      });

      const timeout = timeoutMs > 0 ? setTimeout(() => {
        timedOut = true;
        child.kill("SIGTERM");
        setTimeout(() => child.kill("SIGKILL"), 1_000).unref();
      }, timeoutMs) : undefined;

      child.once("close", (code, signal) => {
        if (timeout) clearTimeout(timeout);
        if (settled) return;
        settled = true;
        const out = Buffer.concat(stdout).toString("utf8").trim();
        const err = Buffer.concat(stderr).toString("utf8").trim();
        if (timedOut) {
          reject(new DockerError(`Docker CLI ${operation} timed out after ${timeoutMs}ms`, {
            operation,
            exitCode: code,
            stderr: err,
          }));
          return;
        }
        if (outputTooLarge) {
          reject(new DockerError(`Docker CLI ${operation} produced more than 32 MiB of output`, {
            operation,
            exitCode: code,
            stderr: err,
          }));
          return;
        }
        if (code !== 0) {
          const detail = err || out || (signal ? `terminated by ${signal}` : "unknown error");
          reject(new DockerError(`Docker CLI ${operation} failed (exit ${code ?? "unknown"}): ${detail}`, {
            operation,
            exitCode: code,
            stderr: err,
          }));
          return;
        }
        resolve(out);
      });
    });
  }
}
