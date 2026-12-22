import type { IBuildImageOptions, IContainerInspect, IContainerOptions, IContainerSummary, IDeleteContainerOptions, IDeleteImageOptions, IDockerClient, IImageSummary, IListContainersOptions, IListImagesOptions, IStopContainerOptions } from "../core/docker.types.ts";
/**
 * In-memory IDockerClient double for consumer unit tests.
 *
 * Records created container plans and built image tags, simulates the
 * container lifecycle, and exposes hooks to inject DockerError failures.
 */
export declare class DockerClientStub implements IDockerClient {
    readonly plans: IContainerOptions[];
    readonly images: Set<string>;
    private readonly containers;
    private buildError;
    private buildStatus;
    private startFailureStatus;
    private startStalled;
    failBuild(message: string): void;
    rejectBuild(status: number): void;
    failNextStart(status: number): void;
    stallNextStart(): void;
    containerRunning(id: string): boolean | null;
    listContainers(options?: IListContainersOptions): Promise<IContainerSummary[]>;
    inspectContainer(id: string): Promise<IContainerInspect | null>;
    createContainer(plan: IContainerOptions): Promise<string>;
    startContainer(id: string): Promise<void>;
    stopContainer(id: string, _options?: IStopContainerOptions): Promise<void>;
    deleteContainer(id: string, _options?: IDeleteContainerOptions): Promise<void>;
    listImages(_options?: IListImagesOptions): Promise<IImageSummary[]>;
    buildImage(options: IBuildImageOptions): Promise<void>;
    deleteImage(reference: string, _options?: IDeleteImageOptions): Promise<void>;
    private requireContainer;
}
