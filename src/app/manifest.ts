import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Abundant Harvest Books",
    short_name: "Farm Books",
    description: "Bookkeeping and tax records for Abundant Harvest LLC",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#1f5e3b",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
