import { spawn } from "node:child_process";
import { stat } from "node:fs/promises";
import { DockerError } from "../../errors/docker.error.ts";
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
import type { DockerDriver } from "../docker-driver.ts";
import { DockerHttpTransport } from "./docker-http.transport.ts";
import type { DockerHttpResponse } from "./docker-http.transport.ts";

export class DockerHttpDriver implements DockerDriver {
  constructor(private readonly transport: DockerHttpTransport) {}

  async listContainers(): Promise<IContainerSummary[]> {
    const response = await this.transport.request("GET", "/containers/json?all=1");
    const entries = parseJson<DockerContainerApiEntry[]>(response, "list containers", [200]);
    return entries.map(normalizeApiContainer);
  }

  async inspectContainer(id: string): Promise<IContainerInspect | null> {
    const response = await this.transport.request(
      "GET",
      `/containers/${encodeURIComponent(id)}/json`,
    );
    if (response.status === 404) return null;
    const entry = parseJson<DockerInspectApiEntry>(response, `inspect container '${id}'`, [200]);
    return normalizeApiInspect(entry);
  }

  async createContainer(plan: IContainerOptions): Promise<string> {
    const hostConfig: Record<string, unknown> = {
      Binds: plan.binds,
      Init: true,
      NetworkMode: plan.network,
      RestartPolicy: { Name: "no" },
    };
    if (plan.cpus !== null) hostConfig["NanoCpus"] = Math.round(plan.cpus * 1_000_000_000);
    if (plan.memoryBytes !== null) hostConfig["Memory"] = plan.memoryBytes;

    const payload = JSON.stringify({
      Image: plan.image,
      Env: Object.entries(plan.env).map(([name, value]) => `${name}=${value}`),
      Labels: plan.labels,
      HostConfig: hostConfig,
      NetworkingConfig: { EndpointsConfig: { [plan.network]: {} } },
    });

    let response = await this.transport.request(
      "POST",
      `/containers/create?name=${encodeURIComponent(plan.name)}`,
      payload,
    );
    if (response.status === 404 && response.body.toString("utf8").includes("No such image")) {
      await this.pullImage(plan.image);
      response = await this.transport.request(
        "POST",
        `/containers/create?name=${encodeURIComponent(plan.name)}`,
        payload,
      );
    }

    const result = parseJson<{ Id?: unknown }>(response, `create container '${plan.name}'`, [201]);
    if (typeof result.Id !== "string" || result.Id.length === 0) {
      throw new DockerError(`Docker create container '${plan.name}' returned no container ID`, {
        operation: "create container",
        statusCode: response.status,
      });
    }
    return result.Id;
  }

  async startContainer(id: string): Promise<void> {
    const response = await this.transport.request("POST", `/containers/${encodeURIComponent(id)}/start`);
    assertStatus(response, `start container '${id}'`, [204, 304]);
  }

  async stopContainer(id: string, options: IStopContainerOptions): Promise<void> {
    const timeout = options.timeoutSeconds ?? 10;
    const response = await this.transport.request(
      "POST",
      `/containers/${encodeURIComponent(id)}/stop?t=${timeout}`,
    );
    assertStatus(response, `stop container '${id}'`, [204, 304]);
    await this.waitContainer(id);
  }

  private async waitContainer(id: string): Promise<number> {
    const response = await this.transport.request(
      "POST",
      `/containers/${encodeURIComponent(id)}/wait?condition=not-running`,
      null,
      {},
      { readTimeoutMs: 0 },
    );
    const result = parseJson<{ StatusCode?: unknown; Error?: { Message?: unknown } | null }>(
      response,
      `wait for container '${id}'`,
      [200],
    );
    if (typeof result.StatusCode !== "number" || !Number.isSafeInteger(result.StatusCode) || result.StatusCode < 0) {
      throw new DockerError(`Docker wait for container '${id}' returned an invalid exit code`, {
        operation: "wait container",
        statusCode: response.status,
      });
    }
    if (typeof result.Error?.Message === "string" && result.Error.Message.length > 0) {
      throw new DockerError(`Docker wait for container '${id}' failed: ${result.Error.Message}`, {
        operation: "wait container",
        statusCode: response.status,
      });
    }
    return result.StatusCode;
  }

  async deleteContainer(id: string, options: IDeleteContainerOptions): Promise<void> {
    const query = new URLSearchParams();
    if (options.force) query.set("force", "1");
    if (options.removeVolumes) query.set("v", "1");
    const suffix = query.size > 0 ? `?${query.toString()}` : "";
    const response = await this.transport.request(
      "DELETE",
      `/containers/${encodeURIComponent(id)}${suffix}`,
    );
    assertStatus(response, `delete container '${id}'`, [204]);
  }

  async listImages(): Promise<IImageSummary[]> {
    const response = await this.transport.request("GET", "/images/json?all=1");
    const entries = parseJson<DockerImageApiEntry[]>(response, "list images", [200]);
    return entries.map(normalizeApiImage);
  }

  async buildImage(options: IBuildImageOptions): Promise<void> {
    const context = await stat(options.contextPath).catch((cause: unknown) => {
      throw new DockerError(`Docker build context '${options.contextPath}' cannot be accessed`, {
        operation: "build image",
        cause,
      });
    });
    if (!context.isDirectory()) {
      throw new DockerError(`Docker build context '${options.contextPath}' is not a directory`, {
        operation: "build image",
      });
    }

    const query = new URLSearchParams({ t: options.tag });
    // version=2 runs BuildKit: the classic builder records build-arg VALUES in image
    // layer history, so a secret-bearing build arg leaks into docker history.
    query.set("version", "2");
    if (options.dockerfile) query.set("dockerfile", options.dockerfile);
    if (options.noCache) query.set("nocache", "1");
    if (options.pull) query.set("pull", "1");
    if (options.buildArgs && Object.keys(options.buildArgs).length > 0) {
      query.set("buildargs", JSON.stringify(options.buildArgs));
    }
    if (options.labels && Object.keys(options.labels).length > 0) {
      query.set("labels", JSON.stringify(options.labels));
    }

    const tar = spawn("tar", ["-cf", "-", "-C", options.contextPath, "."], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    const stderr: Buffer[] = [];
    tar.stderr.on("data", (chunk: Buffer) => stderr.push(chunk));
    const tarResult = new Promise<{ code: number | null; error: Error | null }>((resolve) => {
      tar.once("error", (error) => resolve({ code: null, error }));
      tar.once("close", (code) => resolve({ code, error: null }));
    });

    let response;
    try {
      response = await this.transport.stream(
        "POST",
        `/build?${query.toString()}`,
        tar.stdout,
        { "Content-Type": "application/x-tar" },
      );
    } catch (cause) {
      tar.kill();
      await tarResult;
      throw new DockerError(`Docker image build '${options.tag}' request failed`, {
        operation: "build image",
        cause,
      });
    }

    const [buildResult, processResult] = await Promise.all([
      consumeNdjson(response.stream, `build image '${options.tag}'`),
      tarResult,
    ]);
    if (response.status !== 200) {
      throw new DockerError(`Docker image build '${options.tag}' failed (HTTP ${response.status}): ${buildResult.text}`, {
        operation: "build image",
        statusCode: response.status,
      });
    }
    if (buildResult.error) {
      throw new DockerError(`Docker image build '${options.tag}' failed: ${buildResult.error}`, {
        operation: "build image",
      });
    }
    if (processResult.error || processResult.code !== 0) {
      throw new DockerError(`Could not create Docker build context: ${processResult.error?.message ?? Buffer.concat(stderr).toString("utf8").trim()}`, {
        operation: "build image",
        cause: processResult.error ?? undefined,
      });
    }
  }

  async deleteImage(reference: string, options: IDeleteImageOptions): Promise<void> {
    const query = new URLSearchParams();
    if (options.force) query.set("force", "1");
    if (options.noPrune) query.set("noprune", "1");
    const suffix = query.size > 0 ? `?${query.toString()}` : "";
    const response = await this.transport.request(
      "DELETE",
      `/images/${encodeURIComponent(reference)}${suffix}`,
    );
    assertStatus(response, `delete image '${reference}'`, [200]);
  }

  private async pullImage(reference: string): Promise<void> {
    const image = parseImageReference(reference);
    const query = new URLSearchParams({ fromImage: image.repository });
    if (image.tag) query.set("tag", image.tag);
    const response = await this.transport.stream("POST", `/images/create?${query.toString()}`, null);
    const result = await consumeNdjson(response.stream, `pull image '${reference}'`);
    if (response.status < 200 || response.status >= 300 || result.error) {
      throw new DockerError(`Docker pull image '${reference}' failed: ${result.error ?? result.text}`, {
        operation: "pull image",
        statusCode: response.status,
      });
    }
  }
}

interface DockerContainerApiEntry {
  Id: string;
  Names?: string[];
  Image: string;
  ImageID?: string;
  Command?: string;
  Created?: number;
  State?: string;
  Status?: string;
}

interface DockerImageApiEntry {
  Id: string;
  RepoTags?: string[] | null;
  RepoDigests?: string[] | null;
  Created?: number;
  Size?: number;
}

function normalizeApiContainer(entry: DockerContainerApiEntry): IContainerSummary {
  return {
    id: entry.Id,
    names: (entry.Names ?? []).map((name) => name.replace(/^\//, "")),
    image: entry.Image,
    command: entry.Command ?? null,
    createdAt: typeof entry.Created === "number" ? new Date(entry.Created * 1_000) : null,
    state: normalizeState(entry.State),
    status: entry.Status ?? entry.State ?? "unknown",
  };
}

function normalizeApiImage(entry: DockerImageApiEntry): IImageSummary {
  const repoTags = (entry.RepoTags ?? []).filter(
    (value): value is string => Boolean(value) && value !== "<none>:<none>",
  );
  const repoDigests = (entry.RepoDigests ?? []).filter(
    (value): value is string => Boolean(value) && value !== "<none>",
  );
  return {
    id: entry.Id,
    repoTags,
    repoDigests,
    references: [...new Set([...repoTags, ...repoDigests])],
    createdAt: typeof entry.Created === "number" ? new Date(entry.Created * 1_000) : null,
    sizeBytes: entry.Size ?? 0,
  };
}

function normalizeState(state: string | undefined): IContainerSummary["state"] {
  const supported = new Set(["created", "restarting", "running", "removing", "paused", "exited", "dead"]);
  return supported.has(state ?? "") ? state as IContainerSummary["state"] : "unknown";
}

interface DockerInspectApiEntry {
  Id?: string;
  Name?: string;
  Created?: string;
  State?: { Status?: string; Running?: boolean } | null;
  Config?: { Image?: string } | null;
}

function normalizeApiInspect(entry: DockerInspectApiEntry): IContainerInspect {
  const created = entry.Created !== undefined ? Date.parse(entry.Created) : Number.NaN;
  return {
    id: entry.Id ?? "",
    name: (entry.Name ?? "").replace(/^\//, ""),
    image: entry.Config?.Image ?? "",
    state: normalizeState(entry.State?.Status),
    running: entry.State?.Running ?? false,
    status: entry.State?.Status ?? "unknown",
    createdAt: Number.isNaN(created) ? null : new Date(created),
  };
}

function parseJson<T>(response: DockerHttpResponse, operation: string, allowedStatuses: number[]): T {
  assertStatus(response, operation, allowedStatuses);
  try {
    return JSON.parse(response.body.toString("utf8")) as T;
  } catch (cause) {
    throw new DockerError(`Docker ${operation} returned invalid JSON`, { operation, cause });
  }
}

function assertStatus(response: DockerHttpResponse, operation: string, allowedStatuses: number[]): void {
  if (allowedStatuses.includes(response.status)) return;
  const body = response.body.toString("utf8").trim();
  let message = body;
  try {
    const parsed = JSON.parse(body) as { message?: unknown };
    if (typeof parsed.message === "string") message = parsed.message;
  } catch {
    // Keep the raw response body when Docker did not return JSON.
  }
  throw new DockerError(`Docker ${operation} failed (HTTP ${response.status})${message ? `: ${message}` : ""}`, {
    operation,
    statusCode: response.status,
  });
}

async function consumeNdjson(
  stream: NodeJS.ReadableStream,
  operation: string,
): Promise<{ error: string | null; text: string }> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as string));
  const text = Buffer.concat(chunks).toString("utf8");
  let error: string | null = null;
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    let entry: { error?: unknown; errorDetail?: { message?: unknown }; message?: unknown };
    try {
      entry = JSON.parse(line) as typeof entry;
    } catch (cause) {
      throw new DockerError(`Docker ${operation} returned malformed progress output`, { operation, cause });
    }
    const detail = entry.errorDetail?.message;
    const message = entry.error;
    if (typeof message === "string") error ??= message;
    else if (typeof detail === "string") error ??= detail;
  }
  return { error, text };
}

function parseImageReference(reference: string): { repository: string; tag: string | null } {
  if (reference.includes("@")) return { repository: reference, tag: null };
  const colon = reference.lastIndexOf(":");
  const slash = reference.lastIndexOf("/");
  if (colon > slash) {
    return { repository: reference.slice(0, colon), tag: reference.slice(colon + 1) };
  }
  return { repository: reference, tag: "latest" };
}
