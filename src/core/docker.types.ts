export type IDockerMode = "http" | "cli"

export type IContainerState =
  | "created"
  | "restarting"
  | "running"
  | "removing"
  | "paused"
  | "exited"
  | "dead"
  | "unknown"

export interface IContainerOptions {
  name: string;
  image: string;
  env: Readonly<Record<string, string>>;
  binds: string[];
  labels: Record<string, string>;
  cpus: number | null;
  memoryBytes: number | null;
  network: string;
}

export interface IContainerSummary {
  id: string;
  names: string[];
  image: string;
  command: string | null;
  createdAt: Date | null;
  state: IContainerState;
  status: string;
}

export interface IContainerInspect {
  id: string;
  name: string;
  image: string;
  state: IContainerState;
  running: boolean;
  status: string;
  createdAt: Date | null;
}

export type IListContainersOptions = Partial<{
  status: IContainerState | readonly IContainerState[];
  name: RegExp;
}>;

export type IBuildImageOptions = {
  contextPath: string;
  tag: string;
} & Partial<{
  dockerfile: string;
  buildArgs: Record<string, string>;
  labels: Record<string, string>;
  noCache: boolean;
  pull: boolean;
}>

export interface IImageSummary {
  id: string;
  repoTags: string[];
  repoDigests: string[];
  references: string[];
  createdAt: Date | null;
  sizeBytes: number;
}

export type IListImagesOptions = Partial<{
  name: RegExp;
}>

export type IDeleteContainerOptions = Partial<{
  force: boolean;
  removeVolumes: boolean;
}>

export type IStartContainerOptions = Partial<{
  timeoutMs: number;
  pollIntervalMs: number;
}>

export type IStopContainerOptions = Partial<{
  timeoutSeconds: number;
}>

export type IDeleteImageOptions = Partial<{
  force: boolean;
  noPrune: boolean;
}>

export interface IDockerClient {
  listContainers(options?: IListContainersOptions): Promise<IContainerSummary[]>;
  inspectContainer(id: string): Promise<IContainerInspect | null>;
  createContainer(plan: IContainerOptions): Promise<string>;
  startContainer(id: string, options?: IStartContainerOptions): Promise<void>;
  stopContainer(id: string, options?: IStopContainerOptions): Promise<void>;
  deleteContainer(id: string, options?: IDeleteContainerOptions): Promise<void>;
  listImages(options?: IListImagesOptions): Promise<IImageSummary[]>;
  buildImage(options: IBuildImageOptions): Promise<void>;
  deleteImage(reference: string, options?: IDeleteImageOptions): Promise<void>;
}

export type IDockerHttpClientOptions = {
  mode: "http";
} & Partial<{
  socketPath: string;
  host: string;
  port: number;
  connectTimeoutMs: number;
  readTimeoutMs: number;
}>

export type IDockerCliClientOptions = {
  mode: "cli";
} & Partial<{
  executable: string;
  cwd: string;
  env: NodeJS.ProcessEnv;
  timeoutMs: number;
}>

export type IDockerClientOptions = IDockerHttpClientOptions | IDockerCliClientOptions
