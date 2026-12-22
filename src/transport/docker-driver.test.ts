import { chmod, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createDockerClient } from "../index.ts";

let server: ReturnType<typeof createServer> | undefined;
let directory: string | undefined;

afterEach(async () => {
  if (server?.listening) {
    await new Promise<void>((resolve, reject) => server!.close((error) => error ? reject(error) : resolve()));
  }
  server = undefined;
  if (directory) await rm(directory, { recursive: true, force: true });
  directory = undefined;
});

describe("Docker driver result normalization", () => {
  it("normalizes HTTP container and image list responses", async () => {
    server = createServer((request, response) => {
      response.setHeader("content-type", "application/json");
      if (request.url === "/containers/json?all=1") {
        response.end(JSON.stringify([{
          Id: "container-1",
          Names: ["/agent-one"],
          Image: "busybox:1.36",
          Command: "sleep 300",
          Created: 1_700_000_000,
          State: "running",
          Status: "Up 10 seconds",
        }]));
        return;
      }
      if (request.url === "/images/json?all=1") {
        response.end(JSON.stringify([
          { Id: "sha256:tagged", RepoTags: ["busybox:1.36"], RepoDigests: null, Created: 1_700_000_000, Size: 1_024 },
          { Id: "sha256:dangling", RepoTags: ["<none>:<none>"], RepoDigests: null, Created: 1_600_000_000, Size: 2_048 },
        ]));
        return;
      }
      response.statusCode = 404;
      response.end(JSON.stringify({ message: "not found" }));
    });
    await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as AddressInfo;
    const client = createDockerClient({ mode: "http", host: "127.0.0.1", port });

    const containers = await client.listContainers();
    expect(containers[0]).toMatchObject({
      id: "container-1",
      names: ["agent-one"],
      state: "running",
      image: "busybox:1.36",
    });
    expect(containers[0]!.createdAt?.toISOString()).toBe("2023-11-14T22:13:20.000Z");

    const images = await client.listImages();
    expect(images).toHaveLength(2);
    expect(images[1]!.references).toEqual([]);
    expect((await client.listImages({ name: /^busybox:/ })).map((image) => image.id)).toEqual(["sha256:tagged"]);
  });

  it("inspects an HTTP container and returns null for a missing one", async () => {
    server = createServer((request, response) => {
      response.setHeader("content-type", "application/json");
      if (request.url === "/containers/container-1/json") {
        response.end(JSON.stringify({
          Id: "container-1",
          Name: "/agent-one",
          Created: "2026-04-04T10:15:12.123456789Z",
          State: { Status: "running", Running: true },
          Config: { Image: "busybox:1.36" },
        }));
        return;
      }
      response.statusCode = 404;
      response.end(JSON.stringify({ message: "No such container: missing" }));
    });
    await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as AddressInfo;
    const client = createDockerClient({ mode: "http", host: "127.0.0.1", port });

    const inspect = await client.inspectContainer("container-1");
    expect(inspect).toEqual({
      id: "container-1",
      name: "agent-one",
      image: "busybox:1.36",
      state: "running",
      running: true,
      status: "running",
      createdAt: new Date("2026-04-04T10:15:12.123Z"),
    });
    expect(await client.inspectContainer("missing")).toBeNull();
  });

  it("inspects a Docker CLI container and returns null for a missing one", async () => {
    directory = await mkdtemp(join(tmpdir(), "azh-docker-driver-test-"));
    const executable = join(directory, "fake-docker");
    await writeFile(executable, `#!/usr/bin/env node
const args = process.argv.slice(2);
const id = args[args.length - 1];
if (args[0] === "inspect" && id === "container-2") {
  console.log(JSON.stringify({
    Id: "container-2",
    Name: "/agent-two",
    Created: "2026-04-04T10:15:12.123456789Z",
    State: { Status: "exited", Running: false },
    Config: { Image: "busybox:1.36" },
  }));
} else {
  process.stderr.write("Error: No such object: missing");
  process.exit(1);
}
`);
    await chmod(executable, 0o755);
    const client = createDockerClient({ mode: "cli", executable });

    const inspect = await client.inspectContainer("container-2");
    expect(inspect).toEqual({
      id: "container-2",
      name: "agent-two",
      image: "busybox:1.36",
      state: "exited",
      running: false,
      status: "exited",
      createdAt: new Date("2026-04-04T10:15:12.123Z"),
    });
    expect(await client.inspectContainer("missing")).toBeNull();
  });

  it("normalizes Docker CLI container and image list output", async () => {
    directory = await mkdtemp(join(tmpdir(), "azh-docker-driver-test-"));
    const executable = join(directory, "fake-docker");
    await writeFile(executable, `#!/usr/bin/env node
const args = process.argv.slice(2);
if (args[0] === "ps") {
  console.log(JSON.stringify({ ID: "container-2", Names: "agent-two", Image: "busybox:1.36", Command: "sleep 300", CreatedAt: "2026-04-04 11:15:12 +0100 CET", State: "running", Status: "Up 1 minute" }));
} else if (args[0] === "image" && args[1] === "ls") {
  console.log(JSON.stringify({ ID: "sha256:cli-tagged", Repository: "busybox", Tag: "1.36", Digest: "<none>", CreatedAt: "2026-04-04 11:15:12 +0100 CET", Size: "1.50MB" }));
  console.log(JSON.stringify({ ID: "sha256:cli-dangling", Repository: "<none>", Tag: "<none>", Digest: "<none>", CreatedAt: "2026-04-04 11:15:12 +0100 CET", Size: "12.3MB" }));
} else {
  process.exit(2);
}
`);
    await chmod(executable, 0o755);
    const client = createDockerClient({ mode: "cli", executable });

    const containers = await client.listContainers({ status: "running", name: /^agent-/ });
    expect(containers[0]).toMatchObject({ id: "container-2", names: ["agent-two"], state: "running" });
    expect(containers[0]!.createdAt?.toISOString()).toBe("2026-04-04T10:15:12.000Z");

    const images = await client.listImages();
    expect(images).toHaveLength(2);
    expect(images[0]).toMatchObject({
      id: "sha256:cli-tagged",
      repoTags: ["busybox:1.36"],
      references: ["busybox:1.36"],
      sizeBytes: 1_500_000,
    });
    expect(images[1]!.references).toEqual([]);
    expect((await client.listImages({ name: /^busybox:/ })).map((image) => image.id)).toEqual(["sha256:cli-tagged"]);
  });
});
