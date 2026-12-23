import http from "node:http";
import type { IncomingMessage, OutgoingHttpHeaders, RequestOptions } from "node:http";
import type { Readable } from "node:stream";
import { DockerError } from "../../errors/docker.error.ts";

export interface DockerHttpTransportSettings {
  socketPath?: string;
  host?: string;
  port?: number;
  connectTimeoutMs: number;
  readTimeoutMs: number;
}

export interface DockerHttpResponse {
  status: number;
  body: Buffer;
}

export interface DockerHttpStreamResponse {
  status: number;
  stream: IncomingMessage;
}

export class DockerHttpTransport {
  constructor(private readonly settings: DockerHttpTransportSettings) {}

  request(
    method: string,
    path: string,
    body: string | Buffer | null = null,
    headers: OutgoingHttpHeaders = {},
    timeouts: { readTimeoutMs?: number } = {},
  ): Promise<DockerHttpResponse> {
    return new Promise((resolve, reject) => {
      const request = http.request(this.requestOptions(method, path, body, headers), (response) => {
        const chunks: Buffer[] = [];
        response.on("data", (chunk: Buffer | string) => {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        });
        response.on("error", reject);
        response.on("end", () => {
          resolve({ status: response.statusCode ?? 0, body: Buffer.concat(chunks) });
        });
      });

      this.configureTimeouts(request, method, path, timeouts.readTimeoutMs ?? this.settings.readTimeoutMs);
      request.on("error", reject);
      if (body !== null) request.write(body);
      request.end();
    });
  }

  stream(
    method: string,
    path: string,
    source: Readable | null,
    headers: OutgoingHttpHeaders = {},
  ): Promise<DockerHttpStreamResponse> {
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
      } else {
        request.end();
      }
    });
  }

  private requestOptions(
    method: string,
    path: string,
    body: string | Buffer | null,
    headers: OutgoingHttpHeaders,
  ): RequestOptions {
    const requestHeaders: OutgoingHttpHeaders = {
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

  private configureTimeouts(
    request: http.ClientRequest,
    method: string,
    path: string,
    readTimeoutMs = this.settings.readTimeoutMs,
  ): void {
    const connectTimer = setTimeout(() => {
      request.destroy(new DockerError(`Docker HTTP ${method} ${path} timed out connecting`, {
        operation: `${method} ${path}`,
      }));
    }, this.settings.connectTimeoutMs);

    let onSocketTimeout: (() => void) | undefined;
    request.on("socket", (socket) => {
      const onConnected = () => {
        clearTimeout(connectTimer);
        if (readTimeoutMs > 0) {
          onSocketTimeout = () => {
            request.destroy(new DockerError(`Docker HTTP ${method} ${path} timed out waiting for data`, {
              operation: `${method} ${path}`,
            }));
          };
          socket.setTimeout(readTimeoutMs);
          socket.once("timeout", onSocketTimeout);
        } else {
          socket.setTimeout(0);
        }
      };

      if (socket.connecting) {
        socket.once("connect", onConnected);
        socket.once("error", () => clearTimeout(connectTimer));
      } else {
        onConnected();
      }

      request.once("close", () => {
        if (onSocketTimeout) socket.removeListener("timeout", onSocketTimeout);
      });
    });

    request.once("close", () => clearTimeout(connectTimer));
  }
}
