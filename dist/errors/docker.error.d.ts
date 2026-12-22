export interface DockerErrorOptions extends ErrorOptions {
    operation: string;
    statusCode?: number;
    exitCode?: number | null;
    stderr?: string;
}
export declare class DockerError extends Error {
    readonly operation: string;
    readonly statusCode: number | undefined;
    readonly exitCode: number | null | undefined;
    readonly stderr: string | undefined;
    constructor(message: string, options: DockerErrorOptions);
}
