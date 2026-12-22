import type { IDockerCliClientOptions } from "../../core/docker.types.ts";
export declare class DockerCliTransport {
    private readonly executable;
    private readonly cwd;
    private readonly env;
    private readonly timeoutMs;
    constructor(options: IDockerCliClientOptions);
    run(args: string[], operation: string): Promise<string>;
}
