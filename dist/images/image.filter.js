export function filterImages(images, options = {}) {
    if (!options.name)
        return images;
    return images.filter((image) => image.references.some((reference) => {
        options.name.lastIndex = 0;
        return options.name.test(reference);
    }));
}
