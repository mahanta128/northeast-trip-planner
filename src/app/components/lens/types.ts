import feed from "./lensFeed.json";

/** One public Instagram photo post, as kept by scripts/fetch-lens-posts.mjs (metadata only, no image). */
export interface LensPost {
  id: string;
  url: string;
  creator: string;
  creatorName: string | null;
  foundVia: string;
  state: string;
  place: string;
  mediaType: "image" | "carousel";
  likes: number | null;
  postedAt: string;
  withinSixMonths: boolean;
  caption: string;
}

export const LENS_POSTS = feed.posts as LensPost[];
export const LENS_FETCHED_AT = feed.fetchedAt;
export const LENS_ACCOUNTS = feed.accountsRead.filter((a) => a.status === 200).length;
