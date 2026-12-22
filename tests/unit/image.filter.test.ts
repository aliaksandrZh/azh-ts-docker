import { describe, expect, it } from "vitest";
import { filterImages } from "../../src/images/image.filter.ts";
import type { ImageSummary } from "../../src/types/docker.types.ts";

const images: ImageSummary[] = [
  {
    id: "sha256:one",
    repoTags: ["busybox:1.36", "busybox:latest"],
    repoDigests: ["busybox@sha256:abc"],
    references: ["busybox:1.36", "busybox:latest", "busybox@sha256:abc"],
    createdAt: null,
    sizeBytes: 1_000,
  },
  {
    id: "sha256:two",
    repoTags: ["postgres:18"],
    repoDigests: [],
    references: ["postgres:18"],
    createdAt: null,
    sizeBytes: 2_000,
  },
  {
    id: "sha256:three",
    repoTags: [],
    repoDigests: [],
    references: [],
    createdAt: null,
    sizeBytes: 3_000,
  },
];

describe("filterImages", () => {
  it("returns all images when no filter is provided", () => {
    expect(filterImages(images)).toEqual(images);
  });

  it("matches repository tags and digests", () => {
    expect(filterImages(images, { name: /^busybox:/ }).map((image) => image.id)).toEqual(["sha256:one"]);
    expect(filterImages(images, { name: /@sha256:/ }).map((image) => image.id)).toEqual(["sha256:one"]);
  });

  it("does not return untagged images for a reference filter", () => {
    expect(filterImages(images, { name: /.+/ }).map((image) => image.id)).toEqual(["sha256:one", "sha256:two"]);
  });

  it("resets stateful regular expressions", () => {
    expect(filterImages(images, { name: /busybox/g }).map((image) => image.id)).toEqual(["sha256:one"]);
  });
});
