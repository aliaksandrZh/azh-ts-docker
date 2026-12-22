import type { IBuildImageOptions, IContainerInspect, IContainerOptions, IContainerSummary, IDeleteContainerOptions, IDeleteImageOptions, IImageSummary, IStopContainerOptions } from "../../core/docker.types.ts";
import type { DockerDriver } from "../docker-driver.ts";
import { DockerHttpTransport } from "./docker-http.transport.ts";
export declare class DockerHttpDriver implements DockerDriver {
    private readonly transport;
    constructor(transport: DockerHttpTransport);
    listContainers(): Promise<IContainerSummary[]>;
    inspectContainer(id: string): Promise<IContainerInspect | null>;
    createContainer(plan: IContainerOptions): Promise<string>;
    startContainer(id: string): Promise<void>;
    stopContainer(id: string, options: IStopContainerOptions): Promise<void>;
    deleteContainer(id: string, options: IDeleteContainerOptions): Promise<void>;
    listImages(): Promise<IImageSummary[]>;
    buildImage(options: IBuildImageOptions): Promise<void>;
    deleteImage(reference: string, options: IDeleteImageOptions): Promise<void>;
    private pullImage;
}
