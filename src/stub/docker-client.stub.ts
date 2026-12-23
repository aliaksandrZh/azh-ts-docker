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
  IStopContainerOptions,
} from "../core/docker.types.ts";

interface ContainerRecord {
  running: boolean;
  image: string;
  waiters: Array<() => void>;
}

/**
 * In-memory IDockerClient double for consumer unit tests.
 *
 * Records created container plans and built image tags, simulates the
 * container lifecycle, and exposes hooks to inject DockerError failures.
 */
export class DockerClientStub implements IDockerClient {
  readonly plans: IContainerOptions[] = [];
  readonly images = new Set<string>();
  private readonly containers = new Map<string, ContainerRecord>();
  private buildError: string | null = null;
  private buildStatus: number | null = null;
  private startFailureStatus: number | null = null;
  private startStalled = false;

  failBuild(message: string): void {
    this.buildError = message;
  }

  rejectBuild(status: number): void {
    this.buildStatus = status;
  }

  failNextStart(status: number): void {
    this.startFailureStatus = status;
  }

  stallNextStart(): void {
    this.startStalled = true;
  }

  containerRunning(id: string): boolean | null {
    const record = this.containers.get(id);
    return record === undefined ? null : record.running;
  }

  async listContainers(options: IListContainersOptions = {}): Promise<IContainerSummary[]> {
    const statuses = options.status === undefined
      ? null
      : Array.isArray(options.status)
        ? [...options.status]
        : [options.status];
    return [...this.containers.entries()]
      .filter(([, record]) => record.running)
      .filter(([id]) => options.name === undefined || options.name.test(id))
      .map(([id, record]) => ({
        id,
        names: [id],
        image: record.image,
        command: null,
        createdAt: null,
        state: "running" as const,
        status: "running",
      }))
      .filter((summary) => statuses === null || statuses.includes(summary.state));
  }

  async inspectContainer(id: string): Promise<IContainerInspect | null> {
    const record = this.containers.get(id);
    if (record === undefined) return null;
    return {
      id,
      name: id,
      image: record.image,
      state: record.running ? "running" : "created",
      running: record.running,
      status: record.running ? "running" : "created",
      createdAt: null,
    };
  }

  async createContainer(plan: IContainerOptions): Promise<string> {
    this.plans.push(plan);
    if (this.containers.has(plan.name)) {
      throw conflict(plan.name, "create container");
    }
    this.containers.set(plan.name, { running: false, image: plan.image, waiters: [] });
    return plan.name;
  }

  async startContainer(id: string): Promise<void> {
    const record = this.requireContainer(id, "start container");
    if (this.startFailureStatus !== null) {
      const status = this.startFailureStatus;
      this.startFailureStatus = null;
      throw new DockerError(
        `Docker start container '${id}' failed (HTTP ${status}): Conflict. The container is restarting`,
        { operation: "start container", statusCode: status },
      );
    }
    if (this.startStalled) {
      this.startStalled = false;
      return;
    }
    record.running = true;
  }

  async stopContainer(id: string, _options: IStopContainerOptions = {}): Promise<void> {
    const record = this.requireContainer(id, "stop container");
    record.running = false;
    for (const resolve of record.waiters.splice(0)) resolve();
  }

  async startAndWaitContainer(id: string): Promise<number> {
    await this.startContainer(id);
    const record = this.requireContainer(id, "wait for container");
    if (!record.running) return 0;
    return new Promise((resolve) => record.waiters.push(() => resolve(0)));
  }

  async deleteContainer(id: string, _options: IDeleteContainerOptions = {}): Promise<void> {
    const record = this.containers.get(id);
    if (record === undefined) throw missing(id, "delete container");
    record.running = false;
    for (const resolve of record.waiters.splice(0)) resolve();
    this.containers.delete(id);
  }

  async listImages(_options: IListImagesOptions = {}): Promise<IImageSummary[]> {
    return [...this.images].map((reference) => ({
      id: reference,
      repoTags: [reference],
      repoDigests: [],
      references: [reference],
      createdAt: null,
      sizeBytes: 0,
    }));
  }

  async buildImage(options: IBuildImageOptions): Promise<void> {
    if (this.buildError !== null) {
      throw new DockerError(`Docker image build '${options.tag}' failed: ${this.buildError}`, {
        operation: "build image",
      });
    }
    if (this.buildStatus !== null && this.buildStatus !== 200) {
      throw new DockerError(
        `Docker image build '${options.tag}' failed (HTTP ${this.buildStatus}): daemon refused the build`,
        { operation: "build image", statusCode: this.buildStatus },
      );
    }
    this.images.add(options.tag);
  }

  async deleteImage(reference: string, _options: IDeleteImageOptions = {}): Promise<void> {
    this.images.delete(reference);
  }

  private requireContainer(id: string, operation: string): ContainerRecord {
    const record = this.containers.get(id);
    if (record === undefined) throw missing(id, operation);
    return record;
  }
}

const conflict = (name: string, operation: string): DockerError =>
  new DockerError(
    `Docker ${operation} '${name}' failed (HTTP 409): Conflict. The container name "/${name}" is already in use by container`,
    { operation, statusCode: 409 },
  );

const missing = (id: string, operation: string): DockerError =>
  new DockerError(
    `Docker ${operation} '${id}' failed (HTTP 404): No such container: ${id}`,
    { operation, statusCode: 404 },
  );
