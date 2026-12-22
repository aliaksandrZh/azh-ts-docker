import type { IBuildImageOptions, IContainerInspect, IContainerOptions, IContainerSummary, IDeleteContainerOptions, IDeleteImageOptions, IDockerClient, IImageSummary, IListContainersOptions, IListImagesOptions, IStopContainerOptions } from "../core/docker.types.ts";
import type { DockerDriver } from "../transport/docker-driver.ts";
export declare class DockerClient implements IDockerClient {
    private readonly driver;
    constructor(driver: DockerDriver);
    listContainers(options?: IListContainersOptions): Promise<IContainerSummary[]>;
    inspectContainer(id: string): Promise<IContainerInspect | null>;
    createContainer(plan: IContainerOptions): Promise<string>;
    startContainer(id: string): Promise<void>;
    stopContainer(id: string, options?: IStopContainerOptions): Promise<void>;
    deleteContainer(id: string, options?: IDeleteContainerOptions): Promise<void>;
    listImages(options?: IListImagesOptions): Promise<IImageSummary[]>;
    buildImage(options: IBuildImageOptions): Promise<void>;
    deleteImage(reference: string, options?: IDeleteImageOptions): Promise<void>;
}
