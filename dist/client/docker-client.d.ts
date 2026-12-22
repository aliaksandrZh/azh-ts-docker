import type { DockerDriver } from "../transport/docker-driver.ts";
import type { BuildImageOptions, ContainerPlan, ContainerSummary, DeleteContainerOptions, DeleteImageOptions, DockerClient as DockerClientContract, ImageSummary, ListContainersOptions, ListImagesOptions, StopContainerOptions } from "../types/docker.types.ts";
export declare class DockerClient implements DockerClientContract {
    private readonly driver;
    constructor(driver: DockerDriver);
    list(options?: ListContainersOptions): Promise<ContainerSummary[]>;
    createContainer(plan: ContainerPlan): Promise<string>;
    startContainer(id: string): Promise<void>;
    stopContainer(id: string, options?: StopContainerOptions): Promise<void>;
    deleteContainer(id: string, options?: DeleteContainerOptions): Promise<void>;
    listImages(options?: ListImagesOptions): Promise<ImageSummary[]>;
    buildImage(options: BuildImageOptions): Promise<void>;
    deleteImage(reference: string, options?: DeleteImageOptions): Promise<void>;
}
