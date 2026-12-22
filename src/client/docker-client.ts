import { filterContainers } from "../containers/container.filter.ts";
import { filterImages } from "../images/image.filter.ts";
import type { DockerDriver } from "../transport/docker-driver.ts";
import type {
  BuildImageOptions,
  ContainerPlan,
  ContainerSummary,
  DeleteContainerOptions,
  DeleteImageOptions,
  DockerClient as DockerClientContract,
  ImageSummary,
  ListContainersOptions,
  ListImagesOptions,
  StopContainerOptions,
} from "../types/docker.types.ts";

export class DockerClient implements DockerClientContract {
  constructor(private readonly driver: DockerDriver) {}

  async list(options: ListContainersOptions = {}): Promise<ContainerSummary[]> {
    return filterContainers(await this.driver.listContainers(), options);
  }

  createContainer(plan: ContainerPlan): Promise<string> {
    return this.driver.createContainer(plan);
  }

  startContainer(id: string): Promise<void> {
    return this.driver.startContainer(id);
  }

  stopContainer(id: string, options: StopContainerOptions = {}): Promise<void> {
    return this.driver.stopContainer(id, options);
  }

  deleteContainer(id: string, options: DeleteContainerOptions = {}): Promise<void> {
    return this.driver.deleteContainer(id, options);
  }

  async listImages(options: ListImagesOptions = {}): Promise<ImageSummary[]> {
    return filterImages(await this.driver.listImages(), options);
  }

  buildImage(options: BuildImageOptions): Promise<void> {
    return this.driver.buildImage(options);
  }

  deleteImage(reference: string, options: DeleteImageOptions = {}): Promise<void> {
    return this.driver.deleteImage(reference, options);
  }
}
