import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // 90 is used for the photo in the home hero window, which is shown large.
    qualities: [75, 90],
  },
};

export default nextConfig;
