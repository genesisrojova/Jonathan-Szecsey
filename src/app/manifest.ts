import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Abundant Harvest Books",
    short_name: "Farm Books",
    description: "Bookkeeping and tax records for Abundant Harvest LLC",
    start_url: "/",
    display: "standalone",
    background_color: "#faf7f2",
    theme_color: "#2f6129",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
