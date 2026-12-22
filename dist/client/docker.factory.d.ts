import type { IDockerClientOptions } from "../core/docker.types.ts";
import { DockerClient } from "./docker-client.ts";
export declare function createDockerClient(options: IDockerClientOptions): DockerClient;
