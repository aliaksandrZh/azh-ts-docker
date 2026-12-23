import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { Readable } from "node:stream";
import { afterEach, describe, expect, it } from "vitest";
import { DockerHttpTransport } from "./docker-http.transport.ts";

let server: ReturnType<typeof createServer> | undefined;

afterEach(async () => {
  if (server?.listening) await new Promise<void>((resolve, reject) => server!.close((error) => error ? reject(error) : resolve()));
  server = undefined;
});

describe("DockerHttpTransport", () => {
  it("sends HTTP requests and collects response bodies", async () => {
    server = createServer((request, response) => {
      const chunks: Buffer[] = [];
      request.on("data", (chunk: Buffer) => chunks.push(chunk));
      request.on("end", () => {
        response.setHeader("content-type", "application/json");
        response.end(JSON.stringify({ method: request.method, url: request.url, body: Buffer.concat(chunks).toString("utf8") }));
      });
    });
    const transport = await createTransport(server);
    const result = await transport.request("POST", "/test", JSON.stringify({ value: 42 }));

    expect(result.status).toBe(200);
    expect(JSON.parse(result.body.toString("utf8"))).toEqual({
      method: "POST",
      url: "/test",
      body: JSON.stringify({ value: 42 }),
    });
  });

  it("allows a blocking request to exceed the configured read timeout", async () => {
    server = createServer((_request, response) => {
      setTimeout(() => response.end("completed"), 50);
    });
    const transport = await createTransport(server, 10);

    await expect(
      transport.request("POST", "/wait", null, {}, { readTimeoutMs: 0 }),
    ).resolves.toMatchObject({ status: 200, body: Buffer.from("completed") });
  });

  it("streams request bodies and exposes the response stream", async () => {
    server = createServer(async (request, response) => {
      let body = "";
      for await (const chunk of request) body += chunk.toString();
      response.end(`received:${body}`);
    });
    const transport = await createTransport(server);
    const result = await transport.stream("POST", "/build", Readable.from(["tar-", "payload"]));
    const chunks: Buffer[] = [];
    for await (const chunk of result.stream) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));

    expect(result.status).toBe(200);
    expect(Buffer.concat(chunks).toString("utf8")).toBe("received:tar-payload");
  });
});

async function createTransport(httpServer: ReturnType<typeof createServer>, readTimeoutMs = 1_000): Promise<DockerHttpTransport> {
  await new Promise<void>((resolve) => httpServer.listen(0, "127.0.0.1", resolve));
  const address = httpServer.address() as AddressInfo;
  return new DockerHttpTransport({
    host: "127.0.0.1",
    port: address.port,
    connectTimeoutMs: 1_000,
    readTimeoutMs,
  });
}
