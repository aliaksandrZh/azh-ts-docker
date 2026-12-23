import { chmod, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { DockerCliTransport } from "./docker-cli.transport.ts";

let directory: string | undefined;

afterEach(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
  directory = undefined;
});

describe("DockerCliTransport", () => {
  it("passes arguments without shell interpolation", async () => {
    directory = await mkdtemp(join(tmpdir(), "azh-docker-cli-test-"));
    const executable = await createExecutable(directory, "process.stdout.write(JSON.stringify(process.argv.slice(2)));\n");
    const transport = new DockerCliTransport({ mode: "cli", executable });

    const output = await transport.run(["create", "--name", "container; echo unsafe"], "create test container");
    expect(JSON.parse(output)).toEqual(["create", "--name", "container; echo unsafe"]);
  });

  it("allows a blocking command to exceed the configured command timeout", async () => {
    directory = await mkdtemp(join(tmpdir(), "azh-docker-cli-test-"));
    const executable = await createExecutable(
      directory,
      "setTimeout(() => process.stdout.write('completed'), 50);\\n",
    );
    const transport = new DockerCliTransport({ mode: "cli", executable, timeoutMs: 1 });

    await expect(transport.run(["wait", "container-id"], "wait for container", 0)).resolves.toBe("completed");
  });

  it("preserves exit code and stderr on command failure", async () => {
    directory = await mkdtemp(join(tmpdir(), "azh-docker-cli-test-"));
    const executable = await createExecutable(directory, "process.stderr.write('daemon unavailable'); process.exit(17);\n");
    const transport = new DockerCliTransport({ mode: "cli", executable });

    await expect(transport.run(["info"], "check daemon")).rejects.toMatchObject({
      operation: "check daemon",
      exitCode: 17,
      stderr: "daemon unavailable",
    });
  });
});

async function createExecutable(folder: string, script: string): Promise<string> {
  const executable = join(folder, "fake-docker");
  await writeFile(executable, `#!/usr/bin/env node\n${script}`);
  await chmod(executable, 0o755);
  return executable;
}
