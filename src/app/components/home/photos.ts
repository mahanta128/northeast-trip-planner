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

export const MEGHALAYA_PHOTO: Photo = {
  src: "/photos/meghalaya-cherrapunji-mist.jpg",
  alt: "Mist settling over green hills and a winding road on the way to Cherrapunji",
  place: "Meghalaya",
  author: "Arkadeep Bhattacharya",
  license: "CC BY-SA 4.0",
  licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
  sourceUrl: "https://commons.wikimedia.org/wiki/File:Shrouded_in_mist.jpg",
};

export const ARUNACHAL_PHOTO: Photo = {
  src: "/photos/arunachal-mayodia-road.jpg",
  alt: "A hairpin bend on the forested mountain road to Mayodia Pass",
  place: "Arunachal Pradesh",
  author: "Jyoti Chiring",
  license: "CC BY 4.0",
  licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
  sourceUrl: "https://commons.wikimedia.org/wiki/File:Mountain_road_leading_to_Mayodia_Pass,_Arunachal_Pradesh.jpg",
};

export const ASSAM_PHOTO: Photo = {
  src: "/photos/assam-homemade-thali.jpg",
  alt: "A home-cooked Assamese thali of rice, curries and chutney beside a red-and-white gamosa",
  place: "Assam",
  author: "Anindita Hazarika",
  license: "CC BY-SA 4.0",
  licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
  sourceUrl: "https://commons.wikimedia.org/wiki/File:Assamese_Homemade_thali.jpg",
};

export const HOME_PHOTOS: Photo[] = [HERO_PHOTO, MEGHALAYA_PHOTO, ARUNACHAL_PHOTO, ASSAM_PHOTO];
