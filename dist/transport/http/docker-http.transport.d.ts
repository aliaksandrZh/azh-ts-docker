import type { IncomingMessage, OutgoingHttpHeaders } from "node:http";
import type { Readable } from "node:stream";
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
export declare class DockerHttpTransport {
    private readonly settings;
    constructor(settings: DockerHttpTransportSettings);
    request(method: string, path: string, body?: string | Buffer | null, headers?: OutgoingHttpHeaders): Promise<DockerHttpResponse>;
    stream(method: string, path: string, source: Readable | null, headers?: OutgoingHttpHeaders): Promise<DockerHttpStreamResponse>;
    private requestOptions;
    private configureTimeouts;
}
