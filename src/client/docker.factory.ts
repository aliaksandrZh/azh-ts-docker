import { read } from "@aliaksandrzh/azh-ts-toolkit/validation";
import type { IDockerClientOptions } from "../core/docker.types.ts";
import { DockerCliDriver } from "../transport/cli/docker-cli.driver.ts";
import { DockerCliTransport } from "../transport/cli/docker-cli.transport.ts";
import { DockerHttpDriver } from "../transport/http/docker-http.driver.ts";
import { DockerHttpTransport } from "../transport/http/docker-http.transport.ts";
import { DockerClient } from "./docker-client.ts";

export function createDockerClient(options: IDockerClientOptions): DockerClient {
  if (options.mode === "cli") {
    return new DockerClient(new DockerCliDriver(new DockerCliTransport(options)));
  }

  if (options.host !== undefined && options.socketPath !== undefined) {
    throw new TypeError("Docker HTTP mode accepts either socketPath or host/port, not both");
  }
  if (options.host !== undefined && options.port === undefined) {
    throw new TypeError("Docker HTTP mode requires port when host is specified");
  }
  if (options.host === undefined && options.port !== undefined) {
    throw new TypeError("Docker HTTP mode requires host when port is specified");
  }

  
  const transport = new DockerHttpTransport({
    ...(options.host !== undefined
      ? { host: read(options, 'host').required().asString(),
          port: read(options, 'port').required().asNumber().positive()
        }
      : { socketPath: read(options, 'socketPath').default("/var/run/docker.sock").asString(), }),
    connectTimeoutMs: read(options, 'connectTimeoutMs').default(2_000).asNumber().positive(),
    readTimeoutMs: read(options, 'readTimeoutMs').default(120_000).asNumber().positive(),
  });
  return new DockerClient(new DockerHttpDriver(transport));
}
