import { describe, expect, it, vi } from "vitest";
import { DockerClient } from "../src/client/docker-client.ts";
import { DockerError } from "../src/errors/docker.error.ts";
import { DockerCliDriver } from "../src/transport/cli/docker-cli.driver.ts";
import type { DockerCliTransport } from "../src/transport/cli/docker-cli.transport.ts";
import { DockerHttpDriver } from "../src/transport/http/docker-http.driver.ts";
import type { DockerHttpTransport } from "../src/transport/http/docker-http.transport.ts";

describe("DockerClient.startAndWaitContainer", () => {
  it("starts the container before waiting for its exit code", async () => {
    const calls: string[] = [];
    const startContainer = vi.fn(async () => { calls.push("start"); });
    const waitContainer = vi.fn(async () => {
      calls.push("wait");
      return 17;
    });
    const client = new DockerClient({ startContainer, waitContainer } as never);

    await expect(client.startAndWaitContainer("container-id")).resolves.toBe(17);
    expect(calls).toStrictEqual(["start", "wait"]);
    expect(startContainer).toHaveBeenCalledWith("container-id");
    expect(waitContainer).toHaveBeenCalledWith("container-id");
  });
});

describe("DockerHttpDriver.waitContainer", () => {
  it("uses the Docker Engine wait endpoint without a read timeout", async () => {
    const request = vi.fn().mockResolvedValue({
      status: 200,
      body: Buffer.from(JSON.stringify({ StatusCode: 137, Error: null })),
    });
    const driver = new DockerHttpDriver({ request } as unknown as DockerHttpTransport);

    await expect(driver.waitContainer("container/id")).resolves.toBe(137);
    expect(request).toHaveBeenCalledWith(
      "POST",
      "/containers/container%2Fid/wait?condition=not-running",
      null,
      {},
      { readTimeoutMs: 0 },
    );
  });

  it("rejects an invalid exit code", async () => {
    const request = vi.fn().mockResolvedValue({
      status: 200,
      body: Buffer.from(JSON.stringify({ StatusCode: "0" })),
    });
    const driver = new DockerHttpDriver({ request } as unknown as DockerHttpTransport);

    await expect(driver.waitContainer("container-id")).rejects.toBeInstanceOf(DockerError);
  });

  it("surfaces an error returned by the Docker Engine", async () => {
    const request = vi.fn().mockResolvedValue({
      status: 200,
      body: Buffer.from(JSON.stringify({ StatusCode: 1, Error: { Message: "wait failed" } })),
    });
    const driver = new DockerHttpDriver({ request } as unknown as DockerHttpTransport);

    await expect(driver.waitContainer("container-id")).rejects.toThrow("wait failed");
  });
});

describe("DockerCliDriver.waitContainer", () => {
  it("uses docker wait without the regular command timeout", async () => {
    const run = vi.fn().mockResolvedValue("23");
    const driver = new DockerCliDriver({ run } as unknown as DockerCliTransport);

    await expect(driver.waitContainer("container-id")).resolves.toBe(23);
    expect(run).toHaveBeenCalledWith(["wait", "container-id"], "wait for container 'container-id'", 0);
  });

  it("rejects invalid exit-code output", async () => {
    const run = vi.fn().mockResolvedValue("not-an-exit-code");
    const driver = new DockerCliDriver({ run } as unknown as DockerCliTransport);

    await expect(driver.waitContainer("container-id")).rejects.toBeInstanceOf(DockerError);
  });
});
