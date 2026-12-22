export function filterContainers(containers, options = {}) {
    const statuses = options.status === undefined
        ? null
        : new Set(typeof options.status === "string" ? [options.status] : [...options.status]);
    return containers.filter((container) => {
        if (statuses && !statuses.has(container.state))
            return false;
        if (options.name && !matchesAnyName(options.name, container.names))
            return false;
        return true;
    });
}
function matchesAnyName(pattern, names) {
    return names.some((name) => {
        pattern.lastIndex = 0;
        return pattern.test(name);
    });
}
