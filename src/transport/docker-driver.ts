import type {
  BuildImageOptions,
  ContainerPlan,
  ContainerSummary,
  DeleteContainerOptions,
  DeleteImageOptions,
  ImageSummary,
  StopContainerOptions,
} from "../types/docker.types.ts";

export interface DockerDriver {
  listContainers(): Promise<ContainerSummary[]>;
  createContainer(plan: ContainerPlan): Promise<string>;
  startContainer(id: string): Promise<void>;
  stopContainer(id: string, options: StopContainerOptions): Promise<void>;
  deleteContainer(id: string, options: DeleteContainerOptions): Promise<void>;
  listImages(): Promise<ImageSummary[]>;
  buildImage(options: BuildImageOptions): Promise<void>;
  deleteImage(reference: string, options: DeleteImageOptions): Promise<void>;
}
