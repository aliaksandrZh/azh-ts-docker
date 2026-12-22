import type {
  IBuildImageOptions,
  IContainerOptions,
  IContainerSummary,
  IDeleteContainerOptions,
  IDeleteImageOptions,
  IImageSummary,
  IStopContainerOptions,
} from "../core/docker.types.ts";

export interface DockerDriver {
  listContainers(): Promise<IContainerSummary[]>;
  createContainer(plan: IContainerOptions): Promise<string>;
  startContainer(id: string): Promise<void>;
  stopContainer(id: string, options: IStopContainerOptions): Promise<void>;
  deleteContainer(id: string, options: IDeleteContainerOptions): Promise<void>;
  listImages(): Promise<IImageSummary[]>;
  buildImage(options: IBuildImageOptions): Promise<void>;
  deleteImage(reference: string, options: IDeleteImageOptions): Promise<void>;
}
