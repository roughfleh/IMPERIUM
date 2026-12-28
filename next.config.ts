import type { NextConfig } from "next";

/**
 * GITHUB_PAGES=1 собирает статическую копию для GitHub Pages:
 * без серверных маршрутов и с базовым путём репозитория.
 * Обычная сборка (песочница, Vercel) этим флагом не пользуется.
 */
const pages = process.env.GITHUB_PAGES === "1";

const nextConfig: NextConfig = {
  devIndicators: false,
  ...(pages
    ? {
        output: "export" as const,
        basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
        trailingSlash: true,
      }
    : {}),
};

export default nextConfig;
