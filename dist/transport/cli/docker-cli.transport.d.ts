import type { DockerCliClientOptions } from "../../types/docker.types.ts";
export declare class DockerCliTransport {
    private readonly executable;
    private readonly cwd;
    private readonly env;
    private readonly timeoutMs;
    constructor(options: DockerCliClientOptions);
    run(args: string[], operation: string): Promise<string>;
}
