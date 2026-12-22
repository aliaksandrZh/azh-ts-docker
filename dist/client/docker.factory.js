import { DockerClient } from "./docker-client.js";
import { DockerCliDriver } from "../transport/cli/docker-cli.driver.js";
import { DockerCliTransport } from "../transport/cli/docker-cli.transport.js";
import { DockerHttpDriver } from "../transport/http/docker-http.driver.js";
import { DockerHttpTransport } from "../transport/http/docker-http.transport.js";
export function createDockerClient(options) {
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
            ? { host: options.host, port: options.port }
            : { socketPath: options.socketPath ?? "/var/run/docker.sock" }),
        connectTimeoutMs: options.connectTimeoutMs ?? 2_000,
        readTimeoutMs: options.readTimeoutMs ?? 120_000,
    });
    return new DockerClient(new DockerHttpDriver(transport));
}
