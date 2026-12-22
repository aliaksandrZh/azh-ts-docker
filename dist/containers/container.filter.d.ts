import type { ContainerSummary, ListContainersOptions } from "../types/docker.types.ts";
export declare function filterContainers(containers: ContainerSummary[], options?: ListContainersOptions): ContainerSummary[];
