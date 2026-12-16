/**
 * Photographs used on the home page: Wikimedia Commons photos under their
 * Creative Commons licences, and an Unsplash photo under the Unsplash
 * License, all resized only. Every photo here must be
 * credited in the footer (see PhotoCredits).
 */
export interface Photo {
  src: string;
  alt: string;
  place: string;
  author: string;
  license: "CC BY 4.0" | "CC BY-SA 4.0" | "Unsplash License";
  licenseUrl: string;
  sourceUrl: string;
}

export const HERO_PHOTO: Photo = {
  src: "/photos/dzukou-valley-4k.jpg",
  alt: "Rolling green hills of the Dzükou Valley under a blue sky with clouds",
  place: "Dzükou Valley · Nagaland–Manipur",
  // TODO: add the photographer's name from the Unsplash photo page.
  author: "an Unsplash photographer",
  license: "Unsplash License",
  licenseUrl: "https://unsplash.com/license",
  sourceUrl: "https://images.unsplash.com/photo-1542709111240-e9df0dd813b4",
};

export const ROAD_PHOTO: Photo = {
  src: "/photos/sela-pass-road.jpg",
  alt: "A mountain road cut beneath an overhanging cliff on the way to Sela Pass",
  place: "Road to Sela Pass · Arunachal Pradesh",
  author: "Kingshuk Mondal",
  license: "CC BY 4.0",
  licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
  sourceUrl: "https://commons.wikimedia.org/wiki/File:Road_approaching_Sela_Pass_in_Tawang_Dist_Arunachal_Pradesh_2.jpg",
};

export const RIDGE_PHOTO: Photo = {
  src: "/photos/sela-pass-ridge.jpg",
  alt: "Forested ridges and distant blue mountains seen from Sela Pass",
  place: "Sela Pass · Tawang district",
  author: "Kingshuk Mondal",
  license: "CC BY 4.0",
  licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
  sourceUrl: "https://commons.wikimedia.org/wiki/File:Landscape_as_seen_Sela_Pass,_Tawang_Dist,_Arunachal_Pradesh_1.jpg",
};

export const ZIRO_PHOTO: Photo = {
  src: "/photos/ziro-valley.jpg",
  alt: "A person walking along a path between bright green rice fields in Ziro Valley",
  place: "Ziro Valley · Arunachal Pradesh",
  author: "Arunachal2007",
  license: "CC BY-SA 4.0",
  licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
  sourceUrl: "https://commons.wikimedia.org/wiki/File:Ziro_and_its_green_valley.jpg",
};

export const HOME_PHOTOS: Photo[] = [HERO_PHOTO, ROAD_PHOTO, RIDGE_PHOTO, ZIRO_PHOTO];
