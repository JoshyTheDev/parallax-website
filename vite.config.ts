import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
import {
  SOFTWARE_REPOSITORY_URL,
  VERIFIED_SOFTWARE_RELEASE_TAG,
} from "./src/config/repository.ts";

async function getLatestReleaseTag() {
  const apiUrl = SOFTWARE_REPOSITORY_URL.replace(
    "https://github.com/",
    "https://api.github.com/repos/",
  );
  const token =
    process.env.GITHUB_TOKEN?.trim() || process.env.GH_TOKEN?.trim();
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const response = await fetch(`${apiUrl}/releases?per_page=1`, {
      headers,
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }

    const releases: unknown = await response.json();
    const first = Array.isArray(releases) ? releases[0] : undefined;
    const tag =
      first && typeof first === "object" && "tag_name" in first
        ? first.tag_name
        : undefined;

    if (
      typeof tag !== "string" ||
      !/^v\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/.test(tag)
    ) {
      throw new Error("GitHub returned no valid Parallax release tag.");
    }

    return tag;
  } catch (error) {
    console.warn(
      `Could not resolve the latest Parallax release; using verified ${VERIFIED_SOFTWARE_RELEASE_TAG} metadata (${error instanceof Error ? error.message : "unknown error"}).`,
    );
    return VERIFIED_SOFTWARE_RELEASE_TAG;
  }
}

export default defineConfig(async ({ mode }) => {
  const env = loadEnv(mode, ".", "SITE_");
  const releaseTag =
    process.env.SITE_RELEASE_TAG?.trim() ||
    env.SITE_RELEASE_TAG?.trim() ||
    (await getLatestReleaseTag());
  const base = process.env.SITE_BASE ?? env.SITE_BASE ?? "/";
  return {
    base,
    define: { __SITE_RELEASE_TAG__: JSON.stringify(releaseTag) },
    plugins: [react()],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    server: { host: "0.0.0.0", port: 4173, strictPort: true },
    preview: { host: "0.0.0.0", port: 4173, strictPort: true },
    build: {
      rollupOptions: {
        input: {
          home: "index.html",
          install: "get-started.html",
          privacy: "privacy.html",
          data: "data.html",
          accessibility: "accessibility.html",
          notFound: "404.html",
        },
      },
    },
  };
});
