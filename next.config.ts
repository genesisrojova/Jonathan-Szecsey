import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Receipt photos are shrunk in the browser before upload, but PDFs are sent as-is.
    // Vercel functions accept request bodies up to 4.5 MB.
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  serverExternalPackages: ["pg", "exceljs"],
};

export default nextConfig;
