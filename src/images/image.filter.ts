import type { IImageSummary, IListImagesOptions } from "../core/docker.types.ts";

export function filterImages(
  images: IImageSummary[],
  options: IListImagesOptions = {},
): IImageSummary[] {
  if (!options.name) return images;

  return images.filter((image) => image.references.some((reference) => {
    options.name!.lastIndex = 0;
    return options.name!.test(reference);
  }));
}
