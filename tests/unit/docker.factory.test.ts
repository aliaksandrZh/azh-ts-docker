import { describe, expect, it } from "vitest";
import { createDockerClient } from "../../src/client/docker.factory.ts";

describe("createDockerClient", () => {
  it("requires a port when an HTTP host is provided", () => {
    expect(() => createDockerClient({ mode: "http", host: "127.0.0.1" })).toThrow(/requires port/);
  });

  it("requires a host when an HTTP port is provided", () => {
    expect(() => createDockerClient({ mode: "http", port: 2375 })).toThrow(/requires host/);
  });

  it("does not allow both a socket and a TCP endpoint", () => {
    expect(() => createDockerClient({
      mode: "http",
      socketPath: "/var/run/docker.sock",
      host: "127.0.0.1",
      port: 2375,
    })).toThrow(/either socketPath or host\/port/);
  });

  it("creates clients for either selected mode", () => {
    expect(createDockerClient({ mode: "http", socketPath: "/tmp/docker.sock" })).toBeDefined();
    expect(createDockerClient({ mode: "cli", executable: "docker" })).toBeDefined();
  });
});
