import type {
  IBuildImageOptions,
  IContainerInspect,
  IContainerOptions,
  IContainerSummary,
  IDeleteContainerOptions,
  IDeleteImageOptions,
  IImageSummary,
  IStopContainerOptions,
} from "../../core/docker.types.ts";
import { DockerError } from "../../errors/docker.error.ts";
import type { DockerDriver } from "../docker-driver.ts";
import { DockerCliTransport } from "./docker-cli.transport.ts";

export class DockerCliDriver implements DockerDriver {
  constructor(private readonly transport: DockerCliTransport) {}

  async listContainers(): Promise<IContainerSummary[]> {
    const output = await this.transport.run(
      ["ps", "--all", "--no-trunc", "--format", "json"],
      "list containers",
    );
    return parseJsonLines<CliContainerRow>(output, "list containers").map(normalizeCliContainer);
  }

  async inspectContainer(id: string): Promise<IContainerInspect | null> {
    let output: string;
    try {
      output = await this.transport.run(["inspect", "--type", "container", "--format", "{{json .}}", id], `inspect container '${id}'`);
    } catch (error) {
      if (error instanceof DockerError && /no such object/i.test(error.stderr ?? error.message)) return null;
      throw error;
    }
    const rows = parseJsonLines<CliInspectRow>(output, `inspect container '${id}'`);
    const row = rows[0];
    if (!row) {
      throw new DockerError(`Docker CLI inspect container '${id}' returned no container`, {
        operation: "inspect container",
      });
    }
    return normalizeCliInspect(row);
  }

  async createContainer(plan: IContainerOptions): Promise<string> {
    const args = ["create", "--init", "--restart", "no", "--name", plan.name];
    for (const [name, value] of Object.entries(plan.env)) args.push("--env", `${name}=${value}`);
    for (const value of plan.binds) args.push("--volume", value);
    for (const [key, value] of Object.entries(plan.labels)) args.push("--label", `${key}=${value}`);
    if (plan.cpus !== null) args.push("--cpus", String(plan.cpus));
    if (plan.memoryBytes !== null) args.push("--memory", `${plan.memoryBytes}b`);
    if (plan.network) args.push("--network", plan.network);
    args.push(plan.image);

    try {
      return requireId(await this.transport.run(args, `create container '${plan.name}'`), plan.name);
    } catch (error) {
      if (!(error instanceof DockerError) || !/no such image|unable to find image .* locally|image .* not found/i.test(error.message)) {
        throw error;
      }
      await this.transport.run(["pull", plan.image], `pull image '${plan.image}'`);
      return requireId(await this.transport.run(args, `create container '${plan.name}'`), plan.name);
    }
  }

  async startContainer(id: string): Promise<void> {
    await this.transport.run(["start", id], `start container '${id}'`);
  }

  async stopContainer(id: string, options: IStopContainerOptions): Promise<void> {
    const running = await this.transport.run(
      ["inspect", "--type", "container", "--format", "{{.State.Running}}", id],
      `inspect container '${id}' before stop`,
    );
    if (running.toLowerCase() === "true") {
      await this.transport.run(
        ["stop", "--time", String(options.timeoutSeconds ?? 10), id],
        `stop container '${id}'`,
      );
    }
    await this.waitContainer(id);
  }

  private async waitContainer(id: string): Promise<number> {
    const output = await this.transport.run(["wait", id], `wait for container '${id}'`, 0);
    if (!/^\d+$/.test(output)) {
      throw new DockerError(`Docker CLI wait for container '${id}' returned an invalid exit code`, {
        operation: "wait container",
      });
    }
    const exitCode = Number(output);
    if (!Number.isSafeInteger(exitCode)) {
      throw new DockerError(`Docker CLI wait for container '${id}' returned an invalid exit code`, {
        operation: "wait container",
      });
    }
    return exitCode;
  }

  async deleteContainer(id: string, options: IDeleteContainerOptions): Promise<void> {
    const args = ["rm"];
    if (options.force) args.push("--force");
    if (options.removeVolumes) args.push("--volumes");
    args.push(id);
    await this.transport.run(args, `delete container '${id}'`);
  }

  async listImages(): Promise<IImageSummary[]> {
    const output = await this.transport.run(
      ["image", "ls", "--all", "--no-trunc", "--digests", "--format", "json"],
      "list images",
    );
    const rows = parseJsonLines<CliImageRow>(output, "list images");
    const grouped = new Map<string, IImageSummary>();

    for (const row of rows) {
      const id = row.ID;
      if (!id) continue;
      let image = grouped.get(id);
      if (!image) {
        image = {
          id,
          repoTags: [],
          repoDigests: [],
          references: [],
          createdAt: parseCliDate(row.CreatedAt),
          sizeBytes: parseDockerSize(row.Size),
        };
        grouped.set(id, image);
      }
      if (row.Repository && row.Repository !== "<none>" && row.Tag && row.Tag !== "<none>") {
        image.repoTags.push(`${row.Repository}:${row.Tag}`);
      }
      if (row.Repository && row.Repository !== "<none>" && row.Digest && row.Digest !== "<none>") {
        image.repoDigests.push(`${row.Repository}@${row.Digest}`);
      }
    }

    return [...grouped.values()].map((image) => ({
      ...image,
      repoTags: [...new Set(image.repoTags)],
      repoDigests: [...new Set(image.repoDigests)],
      references: [...new Set([...image.repoTags, ...image.repoDigests])],
    }));
  }

  async buildImage(options: IBuildImageOptions): Promise<void> {
    const args = ["build", "--tag", options.tag];
    if (options.dockerfile) args.push("--file", options.dockerfile);
    if (options.noCache) args.push("--no-cache");
    if (options.pull) args.push("--pull");
    for (const [key, value] of Object.entries(options.buildArgs ?? {})) {
      args.push("--build-arg", `${key}=${value}`);
    }
    for (const [key, value] of Object.entries(options.labels ?? {})) {
      args.push("--label", `${key}=${value}`);
    }
    args.push(options.contextPath);
    await this.transport.run(args, `build image '${options.tag}'`);
  }

  async deleteImage(reference: string, options: IDeleteImageOptions): Promise<void> {
    const args = ["image", "rm"];
    if (options.force) args.push("--force");
    if (options.noPrune) args.push("--no-prune");
    args.push(reference);
    await this.transport.run(args, `delete image '${reference}'`);
  }
}

interface CliContainerRow {
  ID?: string;
  Names?: string;
  Image?: string;
  Command?: string;
  CreatedAt?: string;
  State?: string;
  Status?: string;
}

interface CliImageRow {
  ID?: string;
  Repository?: string;
  Tag?: string;
  Digest?: string;
  CreatedAt?: string;
  Size?: string;
}

function normalizeCliContainer(row: CliContainerRow): IContainerSummary {
  return {
    id: row.ID ?? "",
    names: (row.Names ?? "").split(",").filter(Boolean).map((name) => name.replace(/^\//, "")),
    image: row.Image ?? "",
    command: row.Command ?? null,
    createdAt: parseCliDate(row.CreatedAt),
    state: normalizeState(row.State),
    status: row.Status ?? row.State ?? "unknown",
  };
}

function normalizeState(state: string | undefined): IContainerSummary["state"] {
  const supported = new Set(["created", "restarting", "running", "removing", "paused", "exited", "dead"]);
  const value = state?.toLowerCase();
  return supported.has(value ?? "") ? value as IContainerSummary["state"] : "unknown";
}

interface CliInspectRow {
  Id?: string;
  Name?: string;
  Created?: string;
  State?: { Status?: string; Running?: boolean } | null;
  Config?: { Image?: string } | null;
}

function normalizeCliInspect(row: CliInspectRow): IContainerInspect {
  const created = row.Created !== undefined ? Date.parse(row.Created) : Number.NaN;
  return {
    id: row.Id ?? "",
    name: (row.Name ?? "").replace(/^\//, ""),
    image: row.Config?.Image ?? "",
    state: normalizeState(row.State?.Status),
    running: row.State?.Running ?? false,
    status: row.State?.Status ?? "unknown",
    createdAt: Number.isNaN(created) ? null : new Date(created),
  };
}

function parseJsonLines<T>(output: string, operation: string): T[] {
  if (!output) return [];
  return output.split("\n").filter(Boolean).map((line) => {
    try {
      return JSON.parse(line) as T;
    } catch (cause) {
      throw new DockerError(`Docker CLI ${operation} returned invalid JSON output`, {
        operation,
        cause,
      });
    }
  });
}

function requireId(output: string, name: string): string {
  const id = output.split(/\s+/)[0];
  if (!id) {
    throw new DockerError(`Docker CLI create container '${name}' returned no container ID`, {
      operation: "create container",
    });
  }
  return id;
}

function parseCliDate(value: string | undefined): Date | null {
  if (!value) return null;
  const dockerDate = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}) ([+-])(\d{2})(\d{2})(?: [A-Z]{2,5})?$/.exec(value);
  const normalized = dockerDate
    ? `${dockerDate[1]}T${dockerDate[2]}${dockerDate[3]}${dockerDate[4]}:${dockerDate[5]}`
    : value;
  const timestamp = Date.parse(normalized);
  return Number.isNaN(timestamp) ? null : new Date(timestamp);
}

function parseDockerSize(value: string | undefined): number {
  if (!value) return 0;
  const match = /^(\d+(?:\.\d+)?)\s*(B|kB|KB|MB|GB|TB|KiB|MiB|GiB|TiB)$/i.exec(value.trim());
  if (!match) return 0;
  const amount = Number(match[1]);
  const unit = match[2]!.toLowerCase();
  const powers: Record<string, number> = {
    b: 1,
    kb: 1_000,
    mb: 1_000_000,
    gb: 1_000_000_000,
    tb: 1_000_000_000_000,
    kib: 1_024,
    mib: 1_048_576,
    gib: 1_073_741_824,
    tib: 1_099_511_627_776,
  };
  return Math.round(amount * (powers[unit] ?? 1));
}
