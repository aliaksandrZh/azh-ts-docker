export type DockerMode = "http" | "cli";
export type ContainerState = "created" | "restarting" | "running" | "removing" | "paused" | "exited" | "dead" | "unknown";
export interface ContainerPlan {
    name: string;
    image: string;
    env: string[];
    binds: string[];
    labels: Record<string, string>;
    cpus: number | null;
    memoryBytes: number | null;
    network: string;
}
export interface ContainerSummary {
    id: string;
    names: string[];
    image: string;
    command: string | null;
    createdAt: Date | null;
    state: ContainerState;
    status: string;
}
export interface ListContainersOptions {
    status?: ContainerState | readonly ContainerState[];
    name?: RegExp;
}
export interface BuildImageOptions {
    contextPath: string;
    tag: string;
    dockerfile?: string;
    buildArgs?: Record<string, string>;
    labels?: Record<string, string>;
    noCache?: boolean;
    pull?: boolean;
}
export interface ImageSummary {
    id: string;
    repoTags: string[];
    repoDigests: string[];
    references: string[];
    createdAt: Date | null;
    sizeBytes: number;
}
export interface ListImagesOptions {
    name?: RegExp;
}
export interface DeleteContainerOptions {
    force?: boolean;
    removeVolumes?: boolean;
}
export interface StopContainerOptions {
    timeoutSeconds?: number;
}
export interface DeleteImageOptions {
    force?: boolean;
    noPrune?: boolean;
}
export interface DockerClient {
    list(options?: ListContainersOptions): Promise<ContainerSummary[]>;
    createContainer(plan: ContainerPlan): Promise<string>;
    startContainer(id: string): Promise<void>;
    stopContainer(id: string, options?: StopContainerOptions): Promise<void>;
    deleteContainer(id: string, options?: DeleteContainerOptions): Promise<void>;
    listImages(options?: ListImagesOptions): Promise<ImageSummary[]>;
    buildImage(options: BuildImageOptions): Promise<void>;
    deleteImage(reference: string, options?: DeleteImageOptions): Promise<void>;
}
export interface DockerHttpClientOptions {
    mode: "http";
    socketPath?: string;
    host?: string;
    port?: number;
    connectTimeoutMs?: number;
    readTimeoutMs?: number;
}
export interface DockerCliClientOptions {
    mode: "cli";
    executable?: string;
    cwd?: string;
    env?: NodeJS.ProcessEnv;
    timeoutMs?: number;
}
export type DockerClientOptions = DockerHttpClientOptions | DockerCliClientOptions;
