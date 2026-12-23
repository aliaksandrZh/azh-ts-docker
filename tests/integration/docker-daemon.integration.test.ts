import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import type { IDockerClient, IDockerMode } from "../../src/core/docker.types.ts";
import { createDockerClient } from "../../src/index.ts";

const enabled = process.env.DOCKER_INTEGRATION == "1";
const modes: IDockerMode[] = ["http", "cli"];
const buildContext = fileURLToPath(new URL("../fixtures/docker-image/", import.meta.url));

describe.skipIf(!enabled).each(modes)("Docker daemon integration (%s)", (mode) => {
  let cleanupClient: IDockerClient | undefined;
  let containerId: string | undefined;
  let imageTag: string | undefined;

  afterEach(async () => {
    if (cleanupClient && containerId) {
      await cleanupClient.deleteContainer(containerId, { force: true, removeVolumes: true }).catch(() => undefined);
      containerId = undefined;
    }
    if (cleanupClient && imageTag) {
      await cleanupClient.deleteImage(imageTag, { force: true }).catch(() => undefined);
      imageTag = undefined;
    }
    cleanupClient = undefined;
  });

  it("builds an image and exercises the container and image lifecycle", async () => {
    const client = mode === "http"
      ? createDockerClient({
          mode: "http",
          socketPath: process.env.DOCKER_SOCKET_PATH ?? "/var/run/docker.sock",
        })
      : createDockerClient({ mode: "cli", executable: process.env.DOCKER_BIN ?? "docker" });
    cleanupClient = client;

    const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
    const name = `azh-ts-docker-it-${mode}-${suffix}`;
    const tag = `azh-ts-docker-it:${mode}-${suffix}`;
    imageTag = tag;

    await client.buildImage({ contextPath: buildContext, tag });

    const builtImages = await client.listImages({ name: new RegExp(`^${escapeRegExp(tag)}import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import type { IDockerClient, IDockerMode } from "../../src/core/docker.types.ts";
import { createDockerClient } from "../../src/index.ts";

const enabled = process.env.DOCKER_INTEGRATION == "1";
const modes: IDockerMode[] = ["http", "cli"];
const buildContext = fileURLToPath(new URL("../fixtures/docker-image/", import.meta.url));

describe.skipIf(!enabled).each(modes)("Docker daemon integration (%s)", (mode) => {
  let cleanupClient: IDockerClient | undefined;
  let containerId: string | undefined;
  let imageTag: string | undefined;

  afterEach(async () => {
    if (cleanupClient && containerId) {
      await cleanupClient.deleteContainer(containerId, { force: true, removeVolumes: true }).catch(() => undefined);
      containerId = undefined;
    }
    if (cleanupClient && imageTag) {
      await cleanupClient.deleteImage(imageTag, { force: true }).catch(() => undefined);
      imageTag = undefined;
    }
    cleanupClient = undefined;
  });

  it("builds an image and exercises the container and image lifecycle", async () => {
    const client = mode === "http"
      ? createDockerClient({
          mode: "http",
          socketPath: process.env.DOCKER_SOCKET_PATH ?? "/var/run/docker.sock",
        })
      : createDockerClient({ mode: "cli", executable: process.env.DOCKER_BIN ?? "docker" });
    cleanupClient = client;

    const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
    const name = `azh-ts-docker-it-${mode}-${suffix}`;
    const tag = `azh-ts-docker-it:${mode}-${suffix}`;
    imageTag = tag;

    await client.buildImage({ contextPath: buildContext, tag });

    ) });
    expect(builtImages.some((image) => image.repoTags.includes(tag))).toBe(true);

    const id = await client.createContainer({
      name,
      image: tag,
      env: ["AZH_DOCKER_TEST=1"],
      binds: [],
      labels: { "com.azh-ts-docker.integration-test": "true" },
      cpus: null,
      memoryBytes: null,
      network: "bridge",
    });
    containerId = id;
    expect(id.length).toBeGreaterThan(0);

    const created = await client.listContainers({ status: "created", name: new RegExp(`^${escapeRegExp(name)}import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import type { IDockerClient, IDockerMode } from "../../src/core/docker.types.ts";
import { createDockerClient } from "../../src/index.ts";

const enabled = process.env.DOCKER_INTEGRATION == "1";
const modes: IDockerMode[] = ["http", "cli"];
const buildContext = fileURLToPath(new URL("../fixtures/docker-image/", import.meta.url));

describe.skipIf(!enabled).each(modes)("Docker daemon integration (%s)", (mode) => {
  let cleanupClient: IDockerClient | undefined;
  let containerId: string | undefined;
  let imageTag: string | undefined;

  afterEach(async () => {
    if (cleanupClient && containerId) {
      await cleanupClient.deleteContainer(containerId, { force: true, removeVolumes: true }).catch(() => undefined);
      containerId = undefined;
    }
    if (cleanupClient && imageTag) {
      await cleanupClient.deleteImage(imageTag, { force: true }).catch(() => undefined);
      imageTag = undefined;
    }
    cleanupClient = undefined;
  });

  it("builds an image and exercises the container and image lifecycle", async () => {
    const client = mode === "http"
      ? createDockerClient({
          mode: "http",
          socketPath: process.env.DOCKER_SOCKET_PATH ?? "/var/run/docker.sock",
        })
      : createDockerClient({ mode: "cli", executable: process.env.DOCKER_BIN ?? "docker" });
    cleanupClient = client;

    const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
    const name = `azh-ts-docker-it-${mode}-${suffix}`;
    const tag = `azh-ts-docker-it:${mode}-${suffix}`;
    imageTag = tag;

    await client.buildImage({ contextPath: buildContext, tag });

    const builtImages = await client.listImages({ name: new RegExp(`^${escapeRegExp(tag)}import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import type { IDockerClient, IDockerMode } from "../../src/core/docker.types.ts";
import { createDockerClient } from "../../src/index.ts";

const enabled = process.env.DOCKER_INTEGRATION == "1";
const modes: IDockerMode[] = ["http", "cli"];
const buildContext = fileURLToPath(new URL("../fixtures/docker-image/", import.meta.url));

describe.skipIf(!enabled).each(modes)("Docker daemon integration (%s)", (mode) => {
  let cleanupClient: IDockerClient | undefined;
  let containerId: string | undefined;
  let imageTag: string | undefined;

  afterEach(async () => {
    if (cleanupClient && containerId) {
      await cleanupClient.deleteContainer(containerId, { force: true, removeVolumes: true }).catch(() => undefined);
      containerId = undefined;
    }
    if (cleanupClient && imageTag) {
      await cleanupClient.deleteImage(imageTag, { force: true }).catch(() => undefined);
      imageTag = undefined;
    }
    cleanupClient = undefined;
  });

  it("builds an image and exercises the container and image lifecycle", async () => {
    const client = mode === "http"
      ? createDockerClient({
          mode: "http",
          socketPath: process.env.DOCKER_SOCKET_PATH ?? "/var/run/docker.sock",
        })
      : createDockerClient({ mode: "cli", executable: process.env.DOCKER_BIN ?? "docker" });
    cleanupClient = client;

    const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
    const name = `azh-ts-docker-it-${mode}-${suffix}`;
    const tag = `azh-ts-docker-it:${mode}-${suffix}`;
    imageTag = tag;

    await client.buildImage({ contextPath: buildContext, tag });

    ) });
    expect(builtImages.some((image) => image.repoTags.includes(tag))).toBe(true);

    const id = await client.createContainer({
      name,
      image: tag,
      env: ["AZH_DOCKER_TEST=1"],
      binds: [],
      labels: { "com.azh-ts-docker.integration-test": "true" },
      cpus: null,
      memoryBytes: null,
      network: "bridge",
    });
    containerId = id;
    expect(id.length).toBeGreaterThan(0);

) });
    expect(created.some((container) => container.id === id)).toBe(true);

    await client.startContainer(id);
    const running = await client.listContainers({ status: "running", name: new RegExp(`^${escapeRegExp(name)}import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import type { IDockerClient, IDockerMode } from "../../src/core/docker.types.ts";
import { createDockerClient } from "../../src/index.ts";

const enabled = process.env.DOCKER_INTEGRATION == "1";
const modes: IDockerMode[] = ["http", "cli"];
const buildContext = fileURLToPath(new URL("../fixtures/docker-image/", import.meta.url));

describe.skipIf(!enabled).each(modes)("Docker daemon integration (%s)", (mode) => {
  let cleanupClient: IDockerClient | undefined;
  let containerId: string | undefined;
  let imageTag: string | undefined;

  afterEach(async () => {
    if (cleanupClient && containerId) {
      await cleanupClient.deleteContainer(containerId, { force: true, removeVolumes: true }).catch(() => undefined);
      containerId = undefined;
    }
    if (cleanupClient && imageTag) {
      await cleanupClient.deleteImage(imageTag, { force: true }).catch(() => undefined);
      imageTag = undefined;
    }
    cleanupClient = undefined;
  });

  it("builds an image and exercises the container and image lifecycle", async () => {
    const client = mode === "http"
      ? createDockerClient({
          mode: "http",
          socketPath: process.env.DOCKER_SOCKET_PATH ?? "/var/run/docker.sock",
        })
      : createDockerClient({ mode: "cli", executable: process.env.DOCKER_BIN ?? "docker" });
    cleanupClient = client;

    const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
    const name = `azh-ts-docker-it-${mode}-${suffix}`;
    const tag = `azh-ts-docker-it:${mode}-${suffix}`;
    imageTag = tag;

    await client.buildImage({ contextPath: buildContext, tag });

    const builtImages = await client.listImages({ name: new RegExp(`^${escapeRegExp(tag)}import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import type { IDockerClient, IDockerMode } from "../../src/core/docker.types.ts";
import { createDockerClient } from "../../src/index.ts";

const enabled = process.env.DOCKER_INTEGRATION == "1";
const modes: IDockerMode[] = ["http", "cli"];
const buildContext = fileURLToPath(new URL("../fixtures/docker-image/", import.meta.url));

describe.skipIf(!enabled).each(modes)("Docker daemon integration (%s)", (mode) => {
  let cleanupClient: IDockerClient | undefined;
  let containerId: string | undefined;
  let imageTag: string | undefined;

  afterEach(async () => {
    if (cleanupClient && containerId) {
      await cleanupClient.deleteContainer(containerId, { force: true, removeVolumes: true }).catch(() => undefined);
      containerId = undefined;
    }
    if (cleanupClient && imageTag) {
      await cleanupClient.deleteImage(imageTag, { force: true }).catch(() => undefined);
      imageTag = undefined;
    }
    cleanupClient = undefined;
  });

  it("builds an image and exercises the container and image lifecycle", async () => {
    const client = mode === "http"
      ? createDockerClient({
          mode: "http",
          socketPath: process.env.DOCKER_SOCKET_PATH ?? "/var/run/docker.sock",
        })
      : createDockerClient({ mode: "cli", executable: process.env.DOCKER_BIN ?? "docker" });
    cleanupClient = client;

    const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
    const name = `azh-ts-docker-it-${mode}-${suffix}`;
    const tag = `azh-ts-docker-it:${mode}-${suffix}`;
    imageTag = tag;

    await client.buildImage({ contextPath: buildContext, tag });

    ) });
    expect(builtImages.some((image) => image.repoTags.includes(tag))).toBe(true);

    const id = await client.createContainer({
      name,
      image: tag,
      env: ["AZH_DOCKER_TEST=1"],
      binds: [],
      labels: { "com.azh-ts-docker.integration-test": "true" },
      cpus: null,
      memoryBytes: null,
      network: "bridge",
    });
    containerId = id;
    expect(id.length).toBeGreaterThan(0);

    const created = await client.listContainers({ status: "created", name: new RegExp(`^${escapeRegExp(name)}import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import type { IDockerClient, IDockerMode } from "../../src/core/docker.types.ts";
import { createDockerClient } from "../../src/index.ts";

const enabled = process.env.DOCKER_INTEGRATION == "1";
const modes: IDockerMode[] = ["http", "cli"];
const buildContext = fileURLToPath(new URL("../fixtures/docker-image/", import.meta.url));

describe.skipIf(!enabled).each(modes)("Docker daemon integration (%s)", (mode) => {
  let cleanupClient: IDockerClient | undefined;
  let containerId: string | undefined;
  let imageTag: string | undefined;

  afterEach(async () => {
    if (cleanupClient && containerId) {
      await cleanupClient.deleteContainer(containerId, { force: true, removeVolumes: true }).catch(() => undefined);
      containerId = undefined;
    }
    if (cleanupClient && imageTag) {
      await cleanupClient.deleteImage(imageTag, { force: true }).catch(() => undefined);
      imageTag = undefined;
    }
    cleanupClient = undefined;
  });

  it("builds an image and exercises the container and image lifecycle", async () => {
    const client = mode === "http"
      ? createDockerClient({
          mode: "http",
          socketPath: process.env.DOCKER_SOCKET_PATH ?? "/var/run/docker.sock",
        })
      : createDockerClient({ mode: "cli", executable: process.env.DOCKER_BIN ?? "docker" });
    cleanupClient = client;

    const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
    const name = `azh-ts-docker-it-${mode}-${suffix}`;
    const tag = `azh-ts-docker-it:${mode}-${suffix}`;
    imageTag = tag;

    await client.buildImage({ contextPath: buildContext, tag });

    const builtImages = await client.listImages({ name: new RegExp(`^${escapeRegExp(tag)}import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import type { IDockerClient, IDockerMode } from "../../src/core/docker.types.ts";
import { createDockerClient } from "../../src/index.ts";

const enabled = process.env.DOCKER_INTEGRATION == "1";
const modes: IDockerMode[] = ["http", "cli"];
const buildContext = fileURLToPath(new URL("../fixtures/docker-image/", import.meta.url));

describe.skipIf(!enabled).each(modes)("Docker daemon integration (%s)", (mode) => {
  let cleanupClient: IDockerClient | undefined;
  let containerId: string | undefined;
  let imageTag: string | undefined;

  afterEach(async () => {
    if (cleanupClient && containerId) {
      await cleanupClient.deleteContainer(containerId, { force: true, removeVolumes: true }).catch(() => undefined);
      containerId = undefined;
    }
    if (cleanupClient && imageTag) {
      await cleanupClient.deleteImage(imageTag, { force: true }).catch(() => undefined);
      imageTag = undefined;
    }
    cleanupClient = undefined;
  });

  it("builds an image and exercises the container and image lifecycle", async () => {
    const client = mode === "http"
      ? createDockerClient({
          mode: "http",
          socketPath: process.env.DOCKER_SOCKET_PATH ?? "/var/run/docker.sock",
        })
      : createDockerClient({ mode: "cli", executable: process.env.DOCKER_BIN ?? "docker" });
    cleanupClient = client;

    const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
    const name = `azh-ts-docker-it-${mode}-${suffix}`;
    const tag = `azh-ts-docker-it:${mode}-${suffix}`;
    imageTag = tag;

    await client.buildImage({ contextPath: buildContext, tag });

    ) });
    expect(builtImages.some((image) => image.repoTags.includes(tag))).toBe(true);

    const id = await client.createContainer({
      name,
      image: tag,
      env: ["AZH_DOCKER_TEST=1"],
      binds: [],
      labels: { "com.azh-ts-docker.integration-test": "true" },
      cpus: null,
      memoryBytes: null,
      network: "bridge",
    });
    containerId = id;
    expect(id.length).toBeGreaterThan(0);

) });
    expect(created.some((container) => container.id === id)).toBe(true);

    await client.startContainer(id);
) });
    expect(running.some((container) => container.id === id)).toBe(true);

    await client.stopContainer(id);

    const stopped = await client.listContainers({ status: "exited", name: new RegExp(`^${escapeRegExp(name)}import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import type { IDockerClient, IDockerMode } from "../../src/core/docker.types.ts";
import { createDockerClient } from "../../src/index.ts";

const enabled = process.env.DOCKER_INTEGRATION == "1";
const modes: IDockerMode[] = ["http", "cli"];
const buildContext = fileURLToPath(new URL("../fixtures/docker-image/", import.meta.url));

describe.skipIf(!enabled).each(modes)("Docker daemon integration (%s)", (mode) => {
  let cleanupClient: IDockerClient | undefined;
  let containerId: string | undefined;
  let imageTag: string | undefined;

  afterEach(async () => {
    if (cleanupClient && containerId) {
      await cleanupClient.deleteContainer(containerId, { force: true, removeVolumes: true }).catch(() => undefined);
      containerId = undefined;
    }
    if (cleanupClient && imageTag) {
      await cleanupClient.deleteImage(imageTag, { force: true }).catch(() => undefined);
      imageTag = undefined;
    }
    cleanupClient = undefined;
  });

  it("builds an image and exercises the container and image lifecycle", async () => {
    const client = mode === "http"
      ? createDockerClient({
          mode: "http",
          socketPath: process.env.DOCKER_SOCKET_PATH ?? "/var/run/docker.sock",
        })
      : createDockerClient({ mode: "cli", executable: process.env.DOCKER_BIN ?? "docker" });
    cleanupClient = client;

    const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
    const name = `azh-ts-docker-it-${mode}-${suffix}`;
    const tag = `azh-ts-docker-it:${mode}-${suffix}`;
    imageTag = tag;

    await client.buildImage({ contextPath: buildContext, tag });

    const builtImages = await client.listImages({ name: new RegExp(`^${escapeRegExp(tag)}import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import type { IDockerClient, IDockerMode } from "../../src/core/docker.types.ts";
import { createDockerClient } from "../../src/index.ts";

const enabled = process.env.DOCKER_INTEGRATION == "1";
const modes: IDockerMode[] = ["http", "cli"];
const buildContext = fileURLToPath(new URL("../fixtures/docker-image/", import.meta.url));

describe.skipIf(!enabled).each(modes)("Docker daemon integration (%s)", (mode) => {
  let cleanupClient: IDockerClient | undefined;
  let containerId: string | undefined;
  let imageTag: string | undefined;

  afterEach(async () => {
    if (cleanupClient && containerId) {
      await cleanupClient.deleteContainer(containerId, { force: true, removeVolumes: true }).catch(() => undefined);
      containerId = undefined;
    }
    if (cleanupClient && imageTag) {
      await cleanupClient.deleteImage(imageTag, { force: true }).catch(() => undefined);
      imageTag = undefined;
    }
    cleanupClient = undefined;
  });

  it("builds an image and exercises the container and image lifecycle", async () => {
    const client = mode === "http"
      ? createDockerClient({
          mode: "http",
          socketPath: process.env.DOCKER_SOCKET_PATH ?? "/var/run/docker.sock",
        })
      : createDockerClient({ mode: "cli", executable: process.env.DOCKER_BIN ?? "docker" });
    cleanupClient = client;

    const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
    const name = `azh-ts-docker-it-${mode}-${suffix}`;
    const tag = `azh-ts-docker-it:${mode}-${suffix}`;
    imageTag = tag;

    await client.buildImage({ contextPath: buildContext, tag });

    ) });
    expect(builtImages.some((image) => image.repoTags.includes(tag))).toBe(true);

    const id = await client.createContainer({
      name,
      image: tag,
      env: ["AZH_DOCKER_TEST=1"],
      binds: [],
      labels: { "com.azh-ts-docker.integration-test": "true" },
      cpus: null,
      memoryBytes: null,
      network: "bridge",
    });
    containerId = id;
    expect(id.length).toBeGreaterThan(0);

    const created = await client.listContainers({ status: "created", name: new RegExp(`^${escapeRegExp(name)}import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import type { IDockerClient, IDockerMode } from "../../src/core/docker.types.ts";
import { createDockerClient } from "../../src/index.ts";

const enabled = process.env.DOCKER_INTEGRATION == "1";
const modes: IDockerMode[] = ["http", "cli"];
const buildContext = fileURLToPath(new URL("../fixtures/docker-image/", import.meta.url));

describe.skipIf(!enabled).each(modes)("Docker daemon integration (%s)", (mode) => {
  let cleanupClient: IDockerClient | undefined;
  let containerId: string | undefined;
  let imageTag: string | undefined;

  afterEach(async () => {
    if (cleanupClient && containerId) {
      await cleanupClient.deleteContainer(containerId, { force: true, removeVolumes: true }).catch(() => undefined);
      containerId = undefined;
    }
    if (cleanupClient && imageTag) {
      await cleanupClient.deleteImage(imageTag, { force: true }).catch(() => undefined);
      imageTag = undefined;
    }
    cleanupClient = undefined;
  });

  it("builds an image and exercises the container and image lifecycle", async () => {
    const client = mode === "http"
      ? createDockerClient({
          mode: "http",
          socketPath: process.env.DOCKER_SOCKET_PATH ?? "/var/run/docker.sock",
        })
      : createDockerClient({ mode: "cli", executable: process.env.DOCKER_BIN ?? "docker" });
    cleanupClient = client;

    const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
    const name = `azh-ts-docker-it-${mode}-${suffix}`;
    const tag = `azh-ts-docker-it:${mode}-${suffix}`;
    imageTag = tag;

    await client.buildImage({ contextPath: buildContext, tag });

    const builtImages = await client.listImages({ name: new RegExp(`^${escapeRegExp(tag)}import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import type { IDockerClient, IDockerMode } from "../../src/core/docker.types.ts";
import { createDockerClient } from "../../src/index.ts";

const enabled = process.env.DOCKER_INTEGRATION == "1";
const modes: IDockerMode[] = ["http", "cli"];
const buildContext = fileURLToPath(new URL("../fixtures/docker-image/", import.meta.url));

describe.skipIf(!enabled).each(modes)("Docker daemon integration (%s)", (mode) => {
  let cleanupClient: IDockerClient | undefined;
  let containerId: string | undefined;
  let imageTag: string | undefined;

  afterEach(async () => {
    if (cleanupClient && containerId) {
      await cleanupClient.deleteContainer(containerId, { force: true, removeVolumes: true }).catch(() => undefined);
      containerId = undefined;
    }
    if (cleanupClient && imageTag) {
      await cleanupClient.deleteImage(imageTag, { force: true }).catch(() => undefined);
      imageTag = undefined;
    }
    cleanupClient = undefined;
  });

  it("builds an image and exercises the container and image lifecycle", async () => {
    const client = mode === "http"
      ? createDockerClient({
          mode: "http",
          socketPath: process.env.DOCKER_SOCKET_PATH ?? "/var/run/docker.sock",
        })
      : createDockerClient({ mode: "cli", executable: process.env.DOCKER_BIN ?? "docker" });
    cleanupClient = client;

    const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
    const name = `azh-ts-docker-it-${mode}-${suffix}`;
    const tag = `azh-ts-docker-it:${mode}-${suffix}`;
    imageTag = tag;

    await client.buildImage({ contextPath: buildContext, tag });

    ) });
    expect(builtImages.some((image) => image.repoTags.includes(tag))).toBe(true);

    const id = await client.createContainer({
      name,
      image: tag,
      env: ["AZH_DOCKER_TEST=1"],
      binds: [],
      labels: { "com.azh-ts-docker.integration-test": "true" },
      cpus: null,
      memoryBytes: null,
      network: "bridge",
    });
    containerId = id;
    expect(id.length).toBeGreaterThan(0);

) });
    expect(created.some((container) => container.id === id)).toBe(true);

    await client.startContainer(id);
    const running = await client.listContainers({ status: "running", name: new RegExp(`^${escapeRegExp(name)}import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import type { IDockerClient, IDockerMode } from "../../src/core/docker.types.ts";
import { createDockerClient } from "../../src/index.ts";

const enabled = process.env.DOCKER_INTEGRATION == "1";
const modes: IDockerMode[] = ["http", "cli"];
const buildContext = fileURLToPath(new URL("../fixtures/docker-image/", import.meta.url));

describe.skipIf(!enabled).each(modes)("Docker daemon integration (%s)", (mode) => {
  let cleanupClient: IDockerClient | undefined;
  let containerId: string | undefined;
  let imageTag: string | undefined;

  afterEach(async () => {
    if (cleanupClient && containerId) {
      await cleanupClient.deleteContainer(containerId, { force: true, removeVolumes: true }).catch(() => undefined);
      containerId = undefined;
    }
    if (cleanupClient && imageTag) {
      await cleanupClient.deleteImage(imageTag, { force: true }).catch(() => undefined);
      imageTag = undefined;
    }
    cleanupClient = undefined;
  });

  it("builds an image and exercises the container and image lifecycle", async () => {
    const client = mode === "http"
      ? createDockerClient({
          mode: "http",
          socketPath: process.env.DOCKER_SOCKET_PATH ?? "/var/run/docker.sock",
        })
      : createDockerClient({ mode: "cli", executable: process.env.DOCKER_BIN ?? "docker" });
    cleanupClient = client;

    const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
    const name = `azh-ts-docker-it-${mode}-${suffix}`;
    const tag = `azh-ts-docker-it:${mode}-${suffix}`;
    imageTag = tag;

    await client.buildImage({ contextPath: buildContext, tag });

    const builtImages = await client.listImages({ name: new RegExp(`^${escapeRegExp(tag)}import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import type { IDockerClient, IDockerMode } from "../../src/core/docker.types.ts";
import { createDockerClient } from "../../src/index.ts";

const enabled = process.env.DOCKER_INTEGRATION == "1";
const modes: IDockerMode[] = ["http", "cli"];
const buildContext = fileURLToPath(new URL("../fixtures/docker-image/", import.meta.url));

describe.skipIf(!enabled).each(modes)("Docker daemon integration (%s)", (mode) => {
  let cleanupClient: IDockerClient | undefined;
  let containerId: string | undefined;
  let imageTag: string | undefined;

  afterEach(async () => {
    if (cleanupClient && containerId) {
      await cleanupClient.deleteContainer(containerId, { force: true, removeVolumes: true }).catch(() => undefined);
      containerId = undefined;
    }
    if (cleanupClient && imageTag) {
      await cleanupClient.deleteImage(imageTag, { force: true }).catch(() => undefined);
      imageTag = undefined;
    }
    cleanupClient = undefined;
  });

  it("builds an image and exercises the container and image lifecycle", async () => {
    const client = mode === "http"
      ? createDockerClient({
          mode: "http",
          socketPath: process.env.DOCKER_SOCKET_PATH ?? "/var/run/docker.sock",
        })
      : createDockerClient({ mode: "cli", executable: process.env.DOCKER_BIN ?? "docker" });
    cleanupClient = client;

    const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
    const name = `azh-ts-docker-it-${mode}-${suffix}`;
    const tag = `azh-ts-docker-it:${mode}-${suffix}`;
    imageTag = tag;

    await client.buildImage({ contextPath: buildContext, tag });

    ) });
    expect(builtImages.some((image) => image.repoTags.includes(tag))).toBe(true);

    const id = await client.createContainer({
      name,
      image: tag,
      env: ["AZH_DOCKER_TEST=1"],
      binds: [],
      labels: { "com.azh-ts-docker.integration-test": "true" },
      cpus: null,
      memoryBytes: null,
      network: "bridge",
    });
    containerId = id;
    expect(id.length).toBeGreaterThan(0);

    const created = await client.listContainers({ status: "created", name: new RegExp(`^${escapeRegExp(name)}import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import type { IDockerClient, IDockerMode } from "../../src/core/docker.types.ts";
import { createDockerClient } from "../../src/index.ts";

const enabled = process.env.DOCKER_INTEGRATION == "1";
const modes: IDockerMode[] = ["http", "cli"];
const buildContext = fileURLToPath(new URL("../fixtures/docker-image/", import.meta.url));

describe.skipIf(!enabled).each(modes)("Docker daemon integration (%s)", (mode) => {
  let cleanupClient: IDockerClient | undefined;
  let containerId: string | undefined;
  let imageTag: string | undefined;

  afterEach(async () => {
    if (cleanupClient && containerId) {
      await cleanupClient.deleteContainer(containerId, { force: true, removeVolumes: true }).catch(() => undefined);
      containerId = undefined;
    }
    if (cleanupClient && imageTag) {
      await cleanupClient.deleteImage(imageTag, { force: true }).catch(() => undefined);
      imageTag = undefined;
    }
    cleanupClient = undefined;
  });

  it("builds an image and exercises the container and image lifecycle", async () => {
    const client = mode === "http"
      ? createDockerClient({
          mode: "http",
          socketPath: process.env.DOCKER_SOCKET_PATH ?? "/var/run/docker.sock",
        })
      : createDockerClient({ mode: "cli", executable: process.env.DOCKER_BIN ?? "docker" });
    cleanupClient = client;

    const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
    const name = `azh-ts-docker-it-${mode}-${suffix}`;
    const tag = `azh-ts-docker-it:${mode}-${suffix}`;
    imageTag = tag;

    await client.buildImage({ contextPath: buildContext, tag });

    const builtImages = await client.listImages({ name: new RegExp(`^${escapeRegExp(tag)}import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import type { IDockerClient, IDockerMode } from "../../src/core/docker.types.ts";
import { createDockerClient } from "../../src/index.ts";

const enabled = process.env.DOCKER_INTEGRATION == "1";
const modes: IDockerMode[] = ["http", "cli"];
const buildContext = fileURLToPath(new URL("../fixtures/docker-image/", import.meta.url));

describe.skipIf(!enabled).each(modes)("Docker daemon integration (%s)", (mode) => {
  let cleanupClient: IDockerClient | undefined;
  let containerId: string | undefined;
  let imageTag: string | undefined;

  afterEach(async () => {
    if (cleanupClient && containerId) {
      await cleanupClient.deleteContainer(containerId, { force: true, removeVolumes: true }).catch(() => undefined);
      containerId = undefined;
    }
    if (cleanupClient && imageTag) {
      await cleanupClient.deleteImage(imageTag, { force: true }).catch(() => undefined);
      imageTag = undefined;
    }
    cleanupClient = undefined;
  });

  it("builds an image and exercises the container and image lifecycle", async () => {
    const client = mode === "http"
      ? createDockerClient({
          mode: "http",
          socketPath: process.env.DOCKER_SOCKET_PATH ?? "/var/run/docker.sock",
        })
      : createDockerClient({ mode: "cli", executable: process.env.DOCKER_BIN ?? "docker" });
    cleanupClient = client;

    const suffix = randomUUID().replaceAll("-", "").slice(0, 12);
    const name = `azh-ts-docker-it-${mode}-${suffix}`;
    const tag = `azh-ts-docker-it:${mode}-${suffix}`;
    imageTag = tag;

    await client.buildImage({ contextPath: buildContext, tag });

    ) });
    expect(builtImages.some((image) => image.repoTags.includes(tag))).toBe(true);

    const id = await client.createContainer({
      name,
      image: tag,
      env: ["AZH_DOCKER_TEST=1"],
      binds: [],
      labels: { "com.azh-ts-docker.integration-test": "true" },
      cpus: null,
      memoryBytes: null,
      network: "bridge",
    });
    containerId = id;
    expect(id.length).toBeGreaterThan(0);

) });
    expect(created.some((container) => container.id === id)).toBe(true);

    await client.startContainer(id);
) });
    expect(running.some((container) => container.id === id)).toBe(true);

    await client.stopContainer(id);

) });
    expect(stopped.some((container) => container.id === id)).toBe(true);

    await client.deleteContainer(id);
    containerId = undefined;
    await client.deleteImage(tag);
    imageTag = undefined;
  }, 180_000);
});

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
