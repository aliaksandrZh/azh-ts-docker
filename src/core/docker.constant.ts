import type { IContainerState, IDockerMode } from "./docker.types.ts";

export const DockerMode: Record<string, IDockerMode> = {
  HTTP: "http",
  CLI: "cli"
} as const;

export const ContainerState: Record<string, IContainerState> = {
  CREATED: "created",
  RESTARTING: "restarting",
  RUNNING: "running",
  REMOVING: "removing",
  PAUSED: "paused",
  EXITED: "exited",
  DEAD: "dead",
  UNKNOWN: "unknown"
} as const;