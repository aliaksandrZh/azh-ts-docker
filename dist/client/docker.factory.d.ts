import { DockerClient } from "./docker-client.ts";
import type { DockerClientOptions } from "../types/docker.types.ts";
export declare function createDockerClient(options: DockerClientOptions): DockerClient;
