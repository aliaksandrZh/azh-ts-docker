import { filterContainers } from "../containers/container.filter.ts";
import type {
  IBuildImageOptions,
  IContainerInspect,
  IContainerOptions,
  IContainerSummary,
  IDeleteContainerOptions,
  IDeleteImageOptions,
  IDockerClient,
  IImageSummary,
  IListContainersOptions,
  IListImagesOptions,
  IStopContainerOptions,
} from "../core/docker.types.ts";
import { filterImages } from "../images/image.filter.ts";
import type { DockerDriver } from "../transport/docker-driver.ts";

export class DockerClient implements IDockerClient {
  constructor(private readonly driver: DockerDriver) {}

  async listContainers(options: IListContainersOptions = {}): Promise<IContainerSummary[]> {
    return filterContainers(await this.driver.listContainers(), options);
  }

  inspectContainer(id: string): Promise<IContainerInspect | null> {
    return this.driver.inspectContainer(id);
  }

  createContainer(plan: IContainerOptions): Promise<string> {
    return this.driver.createContainer(plan);
  }

  startContainer(id: string): Promise<void> {
    return this.driver.startContainer(id);
  }

  stopContainer(id: string, options: IStopContainerOptions = {}): Promise<void> {
    return this.driver.stopContainer(id, options);
  }

  async startAndWaitContainer(id: string): Promise<number> {
    await this.startContainer(id);
    return this.driver.waitContainer(id);
  }

  deleteContainer(id: string, options: IDeleteContainerOptions = {}): Promise<void> {
    return this.driver.deleteContainer(id, options);
  }

  async listImages(options: IListImagesOptions = {}): Promise<IImageSummary[]> {
    return filterImages(await this.driver.listImages(), options);
  }

  buildImage(options: IBuildImageOptions): Promise<void> {
    return this.driver.buildImage(options);
  }

  deleteImage(reference: string, options: IDeleteImageOptions = {}): Promise<void> {
    return this.driver.deleteImage(reference, options);
  }
}
