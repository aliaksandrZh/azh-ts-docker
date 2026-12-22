import { describe, expect, it } from "vitest";
import { filterContainers } from "../../src/containers/container.filter.ts";
import type { ContainerSummary } from "../../src/types/docker.types.ts";

const containers: ContainerSummary[] = [
  {
    id: "1",
    names: ["agent-one"],
    image: "busybox:1.36",
    command: "sleep 300",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    state: "running",
    status: "Up 10 seconds",
  },
  {
    id: "2",
    names: ["database"],
    image: "postgres:18",
    command: "postgres",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    state: "exited",
    status: "Exited (0) 2 minutes ago",
  },
  {
    id: "3",
    names: ["agent-two", "worker-alias"],
    image: "busybox:1.36",
    command: "sleep 300",
    createdAt: null,
    state: "created",
    status: "Created",
  },
];

describe("filterContainers", () => {
  it("returns all containers when no filters are provided", () => {
    expect(filterContainers(containers)).toEqual(containers);
  });

  it("filters by one or more states", () => {
    expect(filterContainers(containers, { status: "running" }).map((item) => item.id)).toEqual(["1"]);
    expect(filterContainers(containers, { status: ["created", "exited"] }).map((item) => item.id)).toEqual(["2", "3"]);
  });

  it("matches a regular expression against any container name", () => {
    expect(filterContainers(containers, { name: /^worker-/ }).map((item) => item.id)).toEqual(["3"]);
    expect(filterContainers(containers, { name: /^agent-/ }).map((item) => item.id)).toEqual(["1", "3"]);
  });

  it("resets stateful regular expressions between names and containers", () => {
    const pattern = /agent/g;
    expect(filterContainers(containers, { name: pattern }).map((item) => item.id)).toEqual(["1", "3"]);
  });

  it("combines state and name filters", () => {
    expect(filterContainers(containers, { status: "running", name: /^agent-/ }).map((item) => item.id)).toEqual(["1"]);
  });
});
