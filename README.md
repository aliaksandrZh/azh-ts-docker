# @aliaksandrzh/azh-ts-docker

A small TypeScript Docker client with two selectable transports: the Docker Engine HTTP API and the Docker CLI. The caller chooses the transport when creating the client; a client instance does not switch transports afterward.

Requires Node.js 26 or newer.

## Install

Configure pnpm to use GitHub Packages for the `@aliaksandrzh` scope:

```ini
@aliaksandrzh:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

Set `NODE_AUTH_TOKEN` in your shell to a GitHub token with `read:packages` permission, then install:

```sh
pnpm add @aliaksandrzh/azh-ts-docker
```

The package depends on `@aliaksandrzh/azh-ts-toolkit`, so the same registry configuration and token are required to install its dependencies.

## Usage

### HTTP over a Unix socket

```ts
import { createDockerClient } from "@aliaksandrzh/azh-ts-docker";

const docker = createDockerClient({
  mode: "http",
  socketPath: "/var/run/docker.sock",
});

const containers = await docker.list({
  status: ["running", "exited"],
  name: /^worker-/,
});
```

HTTP mode also supports a TCP Docker Engine endpoint. Building an image in HTTP mode uses the local `tar` executable to stream the build context to Docker, so `tar` must be available on `PATH`.

```ts
const docker = createDockerClient({ mode: "http", host: "127.0.0.1", port: 2375 });
```

TCP connections in this package use plain HTTP. Do not expose an unauthenticated Docker TCP endpoint to an untrusted network; use a Unix socket or a separately secured/TLS-terminating endpoint.

### Docker CLI

```ts
const docker = createDockerClient({ mode: "cli", executable: "docker" });
```

The CLI transport invokes the executable with argument arrays and does not use a shell. The Docker CLI must be installed and available to the process.

## API

### Containers

```ts
const id = await docker.createContainer({
  name: "worker-1",
  image: "busybox:1.36",
  env: { NODE_ENV: "production" },
  binds: [],
  labels: { app: "worker" },
  cpus: 1,
  memoryBytes: 512 * 1024 * 1024,
  network: "bridge",
});

await docker.startContainer(id);
await docker.stopContainer(id, { timeoutSeconds: 10 });
await docker.deleteContainer(id, { force: false, removeVolumes: false });
```

`list()` returns all containers, including stopped containers. Its optional `status` filter accepts one state or an array of states. Its `name` filter is a JavaScript `RegExp` matched against any container name. The regular-expression filter is applied in the shared client layer so both transports behave consistently.

### Images

```ts
await docker.buildImage({
  contextPath: "./docker/worker",
  tag: "worker:dev",
  dockerfile: "Dockerfile",
  buildArgs: { NODE_ENV: "production" },
});

const images = await docker.listImages({ name: /^worker:/ });
await docker.deleteImage("worker:dev");
```

`listImages()` includes all local images, including dangling/intermediate images. The optional `name` regular expression matches repository tags and digests. Untagged images have an empty `references` array and are returned when no `name` filter is supplied.

### Return values and errors

`createContainer()` returns the container ID. `startContainer()` starts the container and waits until Docker reports it is running; it throws `DockerError` if the container exits, is removed, or does not reach running before the timeout. Its optional `timeoutMs` and `pollIntervalMs` settings control the state wait (defaults: 30 seconds and 1 second). `stopContainer()` stops it and waits until Docker reports it is no longer running, using the Docker Engine wait endpoint in HTTP mode or `docker wait` in CLI mode. The blocking stop wait is not limited by the regular request/command timeout. List methods return normalized summaries with the same shape in HTTP and CLI modes. Destructive operations do not force-remove resources by default. Set `force` explicitly when forced removal is intended.

Operation failures throw `DockerError`, which includes the operation and, when available, the HTTP status code, CLI exit code, and stderr text.

## Development

```sh
pnpm install
pnpm typecheck
pnpm test:unit
DOCKER_INTEGRATION=1 pnpm test:integration
pnpm build
```

The unit suite does not require Docker. The integration suite uses a real Docker daemon and tests both HTTP and CLI transports, including image build/list/delete and container create/list/start/stop/delete.

The integration suite builds its fixture from `tests/fixtures/docker-image/Dockerfile` and pulls `busybox:1.36` if it is not already cached. It creates uniquely named resources, exercises start and stop, and cleans resources up after each test. Both HTTP and CLI transports are covered; `stopContainer()` uses the native wait operation internally. CI runs the suite on an Ubuntu GitHub-hosted runner after checking daemon availability with `docker info`.

```sh
DOCKER_INTEGRATION=1 pnpm test:integration
```
