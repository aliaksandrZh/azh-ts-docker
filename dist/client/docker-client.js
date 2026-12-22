import { filterContainers } from "../containers/container.filter.js";
import { filterImages } from "../images/image.filter.js";
export class DockerClient {
    driver;
    constructor(driver) {
        this.driver = driver;
    }
    async listContainers(options = {}) {
        return filterContainers(await this.driver.listContainers(), options);
    }
    inspectContainer(id) {
        return this.driver.inspectContainer(id);
    }
    createContainer(plan) {
        return this.driver.createContainer(plan);
    }
    startContainer(id) {
        return this.driver.startContainer(id);
    }
    stopContainer(id, options = {}) {
        return this.driver.stopContainer(id, options);
    }
    deleteContainer(id, options = {}) {
        return this.driver.deleteContainer(id, options);
    }
    async listImages(options = {}) {
        return filterImages(await this.driver.listImages(), options);
    }
    buildImage(options) {
        return this.driver.buildImage(options);
    }
    deleteImage(reference, options = {}) {
        return this.driver.deleteImage(reference, options);
    }
}
