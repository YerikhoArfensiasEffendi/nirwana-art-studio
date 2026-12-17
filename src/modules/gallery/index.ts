import galleryData from "@content/gallery/media.json";

export interface GalleryVideo {
  readonly id: string;
  readonly youtubeId: string;
  readonly title: string;
  readonly category: string;
  readonly thumbnail: string;
  readonly url: string;
  readonly caption: string;
}

export interface GalleryPhoto {
  readonly id: string;
  readonly title: string;
  readonly category: string;
  readonly src: string;
  readonly alt: string;
  readonly source: string;
}

export interface GalleryCollection {
  readonly videos: readonly GalleryVideo[];
  readonly photos: readonly GalleryPhoto[];
}

export function getGalleryCollection(): GalleryCollection {
  return galleryData as GalleryCollection;
}
