import http from "node:http";
import { DockerError } from "../../errors/docker.error.js";
export class DockerHttpTransport {
    settings;
    constructor(settings) {
        this.settings = settings;
    }
    request(method, path, body = null, headers = {}) {
        return new Promise((resolve, reject) => {
            const request = http.request(this.requestOptions(method, path, body, headers), (response) => {
                const chunks = [];
                response.on("data", (chunk) => {
                    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
                });
                response.on("error", reject);
                response.on("end", () => {
                    resolve({ status: response.statusCode ?? 0, body: Buffer.concat(chunks) });
                });
            });
            this.configureTimeouts(request, method, path);
            request.on("error", reject);
            if (body !== null)
                request.write(body);
            request.end();
        });
    }
    stream(method, path, source, headers = {}) {
        return new Promise((resolve, reject) => {
            const request = http.request(this.requestOptions(method, path, null, headers), (response) => {
                response.on("error", reject);
                resolve({ status: response.statusCode ?? 0, stream: response });
            });
            this.configureTimeouts(request, method, path);
            request.on("error", reject);
            if (source) {
                source.on("error", (error) => request.destroy(error));
                source.pipe(request);
            }
            else {
                request.end();
            }
        });
    }
    requestOptions(method, path, body, headers) {
        const requestHeaders = {
            Host: "localhost",
            ...headers,
        };
        if (body !== null) {
            requestHeaders["Content-Type"] ??= "application/json";
            requestHeaders["Content-Length"] = Buffer.byteLength(body);
        }
        return {
            ...(this.settings.socketPath
                ? { socketPath: this.settings.socketPath }
                : { host: this.settings.host, port: this.settings.port }),
            method,
            path,
            headers: requestHeaders,
        };
    }
    configureTimeouts(request, method, path) {
        const connectTimer = setTimeout(() => {
            request.destroy(new DockerError(`Docker HTTP ${method} ${path} timed out connecting`, {
                operation: `${method} ${path}`,
            }));
        }, this.settings.connectTimeoutMs);
        let onSocketTimeout;
        request.on("socket", (socket) => {
            const onConnected = () => {
                clearTimeout(connectTimer);
                onSocketTimeout = () => {
                    request.destroy(new DockerError(`Docker HTTP ${method} ${path} timed out waiting for data`, {
                        operation: `${method} ${path}`,
                    }));
                };
                socket.setTimeout(this.settings.readTimeoutMs);
                socket.once("timeout", onSocketTimeout);
            };
            if (socket.connecting) {
                socket.once("connect", onConnected);
                socket.once("error", () => clearTimeout(connectTimer));
            }
            else {
                onConnected();
            }
            request.once("close", () => {
                if (onSocketTimeout)
                    socket.removeListener("timeout", onSocketTimeout);
            });
        });
        request.once("close", () => clearTimeout(connectTimer));
    }
}
