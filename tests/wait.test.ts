import { describe, expect, it, vi } from "vitest";
import { DockerClient } from "../src/client/docker-client.ts";
import { DockerError } from "../src/errors/docker.error.ts";
import { DockerCliDriver } from "../src/transport/cli/docker-cli.driver.ts";
import type { DockerCliTransport } from "../src/transport/cli/docker-cli.transport.ts";
import { DockerHttpDriver } from "../src/transport/http/docker-http.driver.ts";
import type { DockerHttpTransport } from "../src/transport/http/docker-http.transport.ts";

describe("DockerClient.startContainer", () => {
  it("waits until inspect reports running after the start command", async () => {
    const calls: string[] = [];
    const startContainer = vi.fn(async () => { calls.push("start"); });
    const inspectContainer = vi.fn()
      .mockImplementationOnce(async () => {
        calls.push("inspect:created");
        return {
          id: "container-id",
          name: "container",
          image: "worker:test",
          state: "created" as const,
          running: false,
          status: "created",
          createdAt: null,
        };
      })
      .mockImplementationOnce(async () => {
        calls.push("inspect:running");
        return {
          id: "container-id",
          name: "container",
          image: "worker:test",
          state: "running" as const,
          running: true,
          status: "running",
          createdAt: null,
        };
      });
    const client = new DockerClient({ startContainer, inspectContainer } as never);

    await expect(client.startContainer("container-id", {
      timeoutMs: 1_000,
      pollIntervalMs: 1,
    })).resolves.toBeUndefined();

    expect(calls).toStrictEqual(["start", "inspect:created", "inspect:running"]);
    expect(startContainer).toHaveBeenCalledWith("container-id");
  });

  it("fails when the container exits before reaching running", async () => {
    const startContainer = vi.fn().mockResolvedValue(undefined);
    const inspectContainer = vi.fn().mockResolvedValue({
      id: "container-id",
      name: "container",
      image: "worker:test",
      state: "exited",
      running: false,
      status: "exited",
      createdAt: null,
    });
    const client = new DockerClient({ startContainer, inspectContainer } as never);

    await expect(client.startContainer("container-id", {
      timeoutMs: 1_000,
      pollIntervalMs: 1,
    })).rejects.toThrow("exited before reaching the running state");
  });

  it("fails when the container disappears while waiting", async () => {
    const startContainer = vi.fn().mockResolvedValue(undefined);
    const inspectContainer = vi.fn().mockResolvedValue(null);
    const client = new DockerClient({ startContainer, inspectContainer } as never);

    await expect(client.startContainer("container-id", {
      timeoutMs: 1_000,
      pollIntervalMs: 1,
    })).rejects.toMatchObject({ operation: "start container", statusCode: 404 });
  });

  it("times out if the container never reaches running", async () => {
    const now = vi.spyOn(Date, "now")
      .mockReturnValueOnce(1_000)
      .mockReturnValueOnce(1_002);
    const startContainer = vi.fn().mockResolvedValue(undefined);
    const inspectContainer = vi.fn().mockResolvedValue({
      id: "container-id",
      name: "container",
      image: "worker:test",
      state: "created",
      running: false,
      status: "created",
      createdAt: null,
    });
    const client = new DockerClient({ startContainer, inspectContainer } as never);

    try {
      await expect(client.startContainer("container-id", {
        timeoutMs: 1,
        pollIntervalMs: 1,
      })).rejects.toThrow("timed out waiting for the running state");
    } finally {
      now.mockRestore();
    }
  });

  it("validates wait settings before starting the container", async () => {
    const startContainer = vi.fn().mockResolvedValue(undefined);
    const inspectContainer = vi.fn();
    const client = new DockerClient({ startContainer, inspectContainer } as never);

    await expect(client.startContainer("container-id", { timeoutMs: 0 })).rejects.toThrow();
    expect(startContainer).not.toHaveBeenCalled();
    expect(inspectContainer).not.toHaveBeenCalled();
  });
});

describe("DockerHttpDriver.stopContainer", () => {
  it("waits for the container to exit using the Engine wait endpoint", async () => {
    const request = vi.fn()
      .mockResolvedValueOnce({ status: 204, body: Buffer.alloc(0) })
      .mockResolvedValueOnce({
        status: 200,
        body: Buffer.from(JSON.stringify({ StatusCode: 137, Error: null })),
      });
    const driver = new DockerHttpDriver({ request } as unknown as DockerHttpTransport);

    await expect(driver.stopContainer("container/id", {})).resolves.toBeUndefined();
    expect(request.mock.calls).toStrictEqual([
      ["POST", "/containers/container%2Fid/stop?t=10"],
      [
        "POST",
        "/containers/container%2Fid/wait?condition=not-running",
        null,
        {},
        { readTimeoutMs: 0 },
      ],
    ]);
  });

  it("rejects an invalid exit code returned by the wait endpoint", async () => {
    const request = vi.fn()
      .mockResolvedValueOnce({ status: 204, body: Buffer.alloc(0) })
      .mockResolvedValueOnce({
        status: 200,
        body: Buffer.from(JSON.stringify({ StatusCode: "0" })),
      });
    const driver = new DockerHttpDriver({ request } as unknown as DockerHttpTransport);

    await expect(driver.stopContainer("container-id", {})).rejects.toBeInstanceOf(DockerError);
  });

  it("surfaces an error returned by the Engine wait endpoint", async () => {
    const request = vi.fn()
      .mockResolvedValueOnce({ status: 204, body: Buffer.alloc(0) })
      .mockResolvedValueOnce({
        status: 200,
        body: Buffer.from(JSON.stringify({ StatusCode: 1, Error: { Message: "wait failed" } })),
      });
    const driver = new DockerHttpDriver({ request } as unknown as DockerHttpTransport);

    await expect(driver.stopContainer("container-id", {})).rejects.toThrow("wait failed");
  });
});

describe("DockerCliDriver.stopContainer", () => {
  it("stops a running container and waits without the regular command timeout", async () => {
    const run = vi.fn()
      .mockResolvedValueOnce("true")
      .mockResolvedValueOnce("")
      .mockResolvedValueOnce("23");
    const driver = new DockerCliDriver({ run } as unknown as DockerCliTransport);

    await expect(driver.stopContainer("container-id", {})).resolves.toBeUndefined();
    expect(run.mock.calls).toStrictEqual([
      [
        ["inspect", "--type", "container", "--format", "{{.State.Running}}", "container-id"],
        "inspect container 'container-id' before stop",
      ],
      [
        ["stop", "--time", "10", "container-id"],
        "stop container 'container-id'",
      ],
      [
        ["wait", "container-id"],
        "wait for container 'container-id'",
        0,
      ],
    ]);
  });

  it("waits for a container that was already stopped", async () => {
    const run = vi.fn()
      .mockResolvedValueOnce("false")
      .mockResolvedValueOnce("0");
    const driver = new DockerCliDriver({ run } as unknown as DockerCliTransport);

    await expect(driver.stopContainer("container-id", {})).resolves.toBeUndefined();
    expect(run.mock.calls).toStrictEqual([
      [
        ["inspect", "--type", "container", "--format", "{{.State.Running}}", "container-id"],
        "inspect container 'container-id' before stop",
      ],
      [
        ["wait", "container-id"],
        "wait for container 'container-id'",
        0,
      ],
    ]);
  });

  it("rejects invalid exit-code output from docker wait", async () => {
    const run = vi.fn()
      .mockResolvedValueOnce("true")
      .mockResolvedValueOnce("")
      .mockResolvedValueOnce("not-an-exit-code");
    const driver = new DockerCliDriver({ run } as unknown as DockerCliTransport);

    await expect(driver.stopContainer("container-id", {})).rejects.toBeInstanceOf(DockerError);
  });
});
