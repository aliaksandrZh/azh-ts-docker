export class DockerError extends Error {
    operation;
    statusCode;
    exitCode;
    stderr;
    constructor(message, options) {
        super(message, options);
        this.name = "DockerError";
        this.operation = options.operation;
        this.statusCode = options.statusCode;
        this.exitCode = options.exitCode;
        this.stderr = options.stderr;
    }
}
