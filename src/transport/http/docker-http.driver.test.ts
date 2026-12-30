import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { DockerHttpTransport } from "./docker-http.transport.ts";
import { DockerHttpDriver } from "./docker-http.driver.ts";

let server: ReturnType<typeof createServer> | undefined;
let requestedUrls: string[] = [];

afterEach(async () => {
  if (server?.listening) await new Promise<void>((resolve, reject) => server!.close((error) => error ? reject(error) : resolve()));
  server = undefined;
  requestedUrls = [];
});

// azh-ts-docker#6: without version=2 the classic builder runs, and it records
// build-arg VALUES in image layer history — a secret-bearing build arg (agent
// images use one for GitHub Packages) leaks into docker history.
describe("DockerHttpDriver.buildImage", () => {
  it("builds through BuildKit so build-arg values never reach image layer history", async () => {
    server = createServer(async (request, response) => {
      requestedUrls.push(request.url ?? "");
      for await (const _chunk of request) { /* consume the tar body */ }
      response.setHeader("content-type", "application/json");
      response.end(JSON.stringify({ stream: "built" }));
    });
    const transport = await createTransport(server);
    const driver = new DockerHttpDriver(transport);

    await driver.buildImage({
      contextPath: await emptyBuildContext(),
      tag: "build-version-test:latest",
      dockerfile: "Dockerfile",
      buildArgs: { SECRET_ARG: "secret-value" },
    });

    const buildUrl = requestedUrls.find((url) => url.startsWith("/build?"));
    expect(buildUrl).toBeDefined();
    const query = new URLSearchParams(buildUrl!.split("?")[1]!);
    expect(query.get("version")).toBe("2");
    expect(query.get("buildargs")).toBe(JSON.stringify({ SECRET_ARG: "secret-value" }));
  });
});

const createTransport = async (httpServer: ReturnType<typeof createServer>): Promise<DockerHttpTransport> => {
  await new Promise<void>((resolve) => httpServer.listen(0, "127.0.0.1", resolve));
  const address = httpServer.address() as AddressInfo;
  return new DockerHttpTransport({ host: "127.0.0.1", port: address.port, connectTimeoutMs: 1_000, readTimeoutMs: 1_000 });
};

const emptyBuildContext = async (): Promise<string> => {
  const directory = await mkdtemp(join(tmpdir(), "azh-ts-docker-build-"));
  await writeFile(join(directory, "Dockerfile"), "FROM scratch\n");
  return directory;
};
