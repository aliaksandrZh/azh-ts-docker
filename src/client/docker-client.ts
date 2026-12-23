import { validate } from "@aliaksandrzh/azh-ts-toolkit/validation";
import { filterContainers } from "../containers/container.filter.ts";
import { DockerError } from "../errors/docker.error.ts";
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
  IStartContainerOptions,
  IStopContainerOptions,
} from "../core/docker.types.ts";
import { filterImages } from "../images/image.filter.ts";
import type { DockerDriver } from "../transport/docker-driver.ts";

const DEFAULT_START_TIMEOUT_MS = 30_000;
const DEFAULT_START_POLL_INTERVAL_MS = 1_000;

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

  async startContainer(id: string, options: IStartContainerOptions = {}): Promise<void> {
    const timeoutMs = validate(options.timeoutMs ?? DEFAULT_START_TIMEOUT_MS, "Docker start timeout")
      .asNumber()
      .positive();
    const pollIntervalMs = validate(options.pollIntervalMs ?? DEFAULT_START_POLL_INTERVAL_MS, "Docker start poll interval")
      .asNumber()
      .positive();
    if (!Number.isSafeInteger(timeoutMs)) {
      throw new RangeError("Docker start timeout must be a positive integer number of milliseconds");
    }
    if (!Number.isSafeInteger(pollIntervalMs)) {
      throw new RangeError("Docker start poll interval must be a positive integer number of milliseconds");
    }

    await this.driver.startContainer(id);
    await this.waitForRunning(id, timeoutMs, pollIntervalMs);
  }

  private async waitForRunning(id: string, timeoutMs: number, pollIntervalMs: number): Promise<void> {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      const container = await this.driver.inspectContainer(id);
      if (container === null) {
        throw new DockerError(`Docker start container '${id}' failed: container was not found`, {
          operation: "start container",
          statusCode: 404,
        });
      }
      if (container.running) return;
      if (container.state === "exited" || container.state === "dead") {
        throw new DockerError(`Docker start container '${id}' exited before reaching the running state`, {
          operation: "start container",
        });
      }
      if (Date.now() >= deadline) {
        throw new DockerError(`Docker start container '${id}' timed out waiting for the running state`, {
          operation: "start container",
        });
      }
      await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
    }
  }

  stopContainer(id: string, options: IStopContainerOptions = {}): Promise<void> {
    return this.driver.stopContainer(id, options);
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
