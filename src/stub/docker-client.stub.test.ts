import { describe, expect, it } from "vitest";
import { DockerClientStub } from "./docker-client.stub.ts";
import { DockerError } from "../errors/docker.error.ts";
import type { IContainerOptions } from "../core/docker.types.ts";

const plan = (name: string, image = "worker:test"): IContainerOptions => ({
  name,
  image,
  env: [],
  binds: [],
  labels: {},
  cpus: null,
  memoryBytes: null,
  network: "",
});

describe("DockerClientStub", () => {
  describe("container lifecycle", () => {
    it("records the plan and returns the container name", async () => {
      const stub = new DockerClientStub();
      await expect(stub.createContainer(plan("worker-1"))).resolves.toBe("worker-1");
      expect(stub.plans).toStrictEqual([plan("worker-1")]);
    });

    it("runs a container after start and stops it on request", async () => {
      const stub = new DockerClientStub();
      await stub.createContainer(plan("worker-1"));
      expect(stub.containerRunning("worker-1")).toBe(false);
      await stub.startContainer("worker-1");
      expect(stub.containerRunning("worker-1")).toBe(true);
      await stub.stopContainer("worker-1");
      expect(stub.containerRunning("worker-1")).toBe(false);
    });

    it("waits for a started container to stop", async () => {
      const stub = new DockerClientStub();
      await stub.createContainer(plan("worker-1"));

      const waiting = stub.startAndWaitContainer("worker-1");
      await new Promise((resolve) => setImmediate(resolve));
      expect(stub.containerRunning("worker-1")).toBe(true);

      await stub.stopContainer("worker-1");
      await expect(waiting).resolves.toBe(0);
    });

    it("forgets a deleted container", async () => {
      const stub = new DockerClientStub();
      await stub.createContainer(plan("worker-1"));
      await stub.deleteContainer("worker-1");
      expect(stub.containerRunning("worker-1")).toBeNull();
      await expect(stub.inspectContainer("worker-1")).resolves.toBeNull();
    });

    it("reports created containers through inspectContainer", async () => {
      const stub = new DockerClientStub();
      await stub.createContainer(plan("worker-1", "worker:latest"));
      await expect(stub.inspectContainer("worker-1")).resolves.toStrictEqual({
        id: "worker-1",
        name: "worker-1",
        image: "worker:latest",
        state: "created",
        running: false,
        status: "created",
        createdAt: null,
      });
    });

    it("rejects duplicate container names with a 409 conflict", async () => {
      const stub = new DockerClientStub();
      await stub.createContainer(plan("worker-1"));
      const conflict = await stub.createContainer(plan("worker-1")).catch((error: unknown) => error);
      expect(conflict).toBeInstanceOf(DockerError);
      expect((conflict as DockerError).statusCode).toBe(409);
      expect((conflict as DockerError).operation).toBe("create container");
    });

    it("throws a 404 for operations on unknown containers", async () => {
      const stub = new DockerClientStub();
      const operations = [
        stub.startContainer("nope"),
        stub.stopContainer("nope"),
        stub.deleteContainer("nope"),
      ];
      for (const operation of operations) {
        const error = await operation.catch((error: unknown) => error);
        expect(error).toBeInstanceOf(DockerError);
        expect((error as DockerError).statusCode).toBe(404);
        expect((error as DockerError).operation).not.toBe("");
      }
    });
  });

  describe("listContainers", () => {
    it("lists only running containers", async () => {
      const stub = new DockerClientStub();
      await stub.createContainer(plan("running-one"));
      await stub.createContainer(plan("created-one"));
      await stub.startContainer("running-one");
      const summaries = await stub.listContainers();
      expect(summaries.map((summary) => summary.id)).toStrictEqual(["running-one"]);
      expect(summaries[0]).toMatchObject({
        names: ["running-one"],
        image: "worker:test",
        state: "running",
        status: "running",
      });
    });

    it("filters by name pattern", async () => {
      const stub = new DockerClientStub();
      await stub.createContainer(plan("worker-1"));
      await stub.createContainer(plan("helper-1"));
      await stub.startContainer("worker-1");
      await stub.startContainer("helper-1");
      const summaries = await stub.listContainers({ name: /^worker-/ });
      expect(summaries.map((summary) => summary.id)).toStrictEqual(["worker-1"]);
    });

    it("filters by requested states", async () => {
      const stub = new DockerClientStub();
      await stub.createContainer(plan("worker-1"));
      await stub.startContainer("worker-1");
      expect(await stub.listContainers({ status: "created" })).toStrictEqual([]);
      expect(await stub.listContainers({ status: ["exited", "running"] })).toHaveLength(1);
    });
  });

  describe("images", () => {
    it("registers a built image and lists it", async () => {
      const stub = new DockerClientStub();
      await stub.buildImage({ contextPath: "/ctx", tag: "worker:test" });
      await expect(stub.listImages()).resolves.toStrictEqual([{
        id: "worker:test",
        repoTags: ["worker:test"],
        repoDigests: [],
        references: ["worker:test"],
        createdAt: null,
        sizeBytes: 0,
      }]);
    });

    it("removes an image on delete", async () => {
      const stub = new DockerClientStub();
      await stub.buildImage({ contextPath: "/ctx", tag: "worker:test" });
      await stub.deleteImage("worker:test");
      expect(stub.images.has("worker:test")).toBe(false);
      expect(await stub.listImages()).toStrictEqual([]);
    });
  });

  describe("failure injection", () => {
    it("fails the next build with the configured message", async () => {
      const stub = new DockerClientStub();
      stub.failBuild("the Dockerfile is invalid");
      const error = await stub.buildImage({ contextPath: "/ctx", tag: "worker:test" })
        .catch((error: unknown) => error);
      expect(error).toBeInstanceOf(DockerError);
      expect((error as DockerError).message).toContain("the Dockerfile is invalid");
      expect((error as DockerError).operation).toBe("build image");
      expect(stub.images.size).toBe(0);
    });

    it("fails the next build with the configured status code", async () => {
      const stub = new DockerClientStub();
      stub.rejectBuild(500);
      const error = await stub.buildImage({ contextPath: "/ctx", tag: "worker:test" })
        .catch((error: unknown) => error);
      expect((error as DockerError).statusCode).toBe(500);
    });

    it("fails the next start with the configured status code and leaves the container stopped", async () => {
      const stub = new DockerClientStub();
      await stub.createContainer(plan("worker-1"));
      stub.failNextStart(409);
      const error = await stub.startContainer("worker-1").catch((error: unknown) => error);
      expect((error as DockerError).statusCode).toBe(409);
      expect(stub.containerRunning("worker-1")).toBe(false);
    });

    it("consumes the start failure on the first attempt only", async () => {
      const stub = new DockerClientStub();
      await stub.createContainer(plan("worker-1"));
      stub.failNextStart(409);
      await stub.startContainer("worker-1").catch(() => undefined);
      await stub.startContainer("worker-1");
      expect(stub.containerRunning("worker-1")).toBe(true);
    });

    it("stalls the next start without running the container", async () => {
      const stub = new DockerClientStub();
      await stub.createContainer(plan("worker-1"));
      stub.stallNextStart();
      await stub.startContainer("worker-1");
      expect(stub.containerRunning("worker-1")).toBe(false);
      await stub.startContainer("worker-1");
      expect(stub.containerRunning("worker-1")).toBe(true);
    });
  });
});
