import { DockerError } from "../errors/docker.error.js";
/**
 * In-memory IDockerClient double for consumer unit tests.
 *
 * Records created container plans and built image tags, simulates the
 * container lifecycle, and exposes hooks to inject DockerError failures.
 */
export class DockerClientStub {
    plans = [];
    images = new Set();
    containers = new Map();
    buildError = null;
    buildStatus = null;
    startFailureStatus = null;
    startStalled = false;
    failBuild(message) {
        this.buildError = message;
    }
    rejectBuild(status) {
        this.buildStatus = status;
    }
    failNextStart(status) {
        this.startFailureStatus = status;
    }
    stallNextStart() {
        this.startStalled = true;
    }
    containerRunning(id) {
        const record = this.containers.get(id);
        return record === undefined ? null : record.running;
    }
    async listContainers(options = {}) {
        const statuses = options.status === undefined
            ? null
            : Array.isArray(options.status)
                ? [...options.status]
                : [options.status];
        return [...this.containers.entries()]
            .filter(([, record]) => record.running)
            .filter(([id]) => options.name === undefined || options.name.test(id))
            .map(([id, record]) => ({
            id,
            names: [id],
            image: record.image,
            command: null,
            createdAt: null,
            state: "running",
            status: "running",
        }))
            .filter((summary) => statuses === null || statuses.includes(summary.state));
    }
    async inspectContainer(id) {
        const record = this.containers.get(id);
        if (record === undefined)
            return null;
        return {
            id,
            name: id,
            image: record.image,
            state: record.running ? "running" : "created",
            running: record.running,
            status: record.running ? "running" : "created",
            createdAt: null,
        };
    }
    async createContainer(plan) {
        this.plans.push(plan);
        if (this.containers.has(plan.name)) {
            throw conflict(plan.name, "create container");
        }
        this.containers.set(plan.name, { running: false, image: plan.image });
        return plan.name;
    }
    async startContainer(id) {
        const record = this.requireContainer(id, "start container");
        if (this.startFailureStatus !== null) {
            const status = this.startFailureStatus;
            this.startFailureStatus = null;
            throw new DockerError(`Docker start container '${id}' failed (HTTP ${status}): Conflict. The container is restarting`, { operation: "start container", statusCode: status });
        }
        if (this.startStalled) {
            this.startStalled = false;
            return;
        }
        record.running = true;
    }
    async stopContainer(id, _options = {}) {
        this.requireContainer(id, "stop container").running = false;
    }
    async deleteContainer(id, _options = {}) {
        if (!this.containers.delete(id))
            throw missing(id, "delete container");
    }
    async listImages(_options = {}) {
        return [...this.images].map((reference) => ({
            id: reference,
            repoTags: [reference],
            repoDigests: [],
            references: [reference],
            createdAt: null,
            sizeBytes: 0,
        }));
    }
    async buildImage(options) {
        if (this.buildError !== null) {
            throw new DockerError(`Docker image build '${options.tag}' failed: ${this.buildError}`, {
                operation: "build image",
            });
        }
        if (this.buildStatus !== null && this.buildStatus !== 200) {
            throw new DockerError(`Docker image build '${options.tag}' failed (HTTP ${this.buildStatus}): daemon refused the build`, { operation: "build image", statusCode: this.buildStatus });
        }
        this.images.add(options.tag);
    }
    async deleteImage(reference, _options = {}) {
        this.images.delete(reference);
    }
    requireContainer(id, operation) {
        const record = this.containers.get(id);
        if (record === undefined)
            throw missing(id, operation);
        return record;
    }
}
const conflict = (name, operation) => new DockerError(`Docker ${operation} '${name}' failed (HTTP 409): Conflict. The container name "/${name}" is already in use by container`, { operation, statusCode: 409 });
const missing = (id, operation) => new DockerError(`Docker ${operation} '${id}' failed (HTTP 404): No such container: ${id}`, { operation, statusCode: 404 });
