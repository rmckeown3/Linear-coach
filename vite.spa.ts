import { readdirSync, statSync, writeFileSync, copyFileSync } from "node:fs";
import { join, relative } from "node:path";
import { createHash } from "node:crypto";
import type { Plugin } from "vite";
import { renderServiceWorker } from "./src/pwa/worker.ts";

function walk(dir: string): string[] {
  const files: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) files.push(...walk(path));
    else files.push(path);
  }
  return files;
}

/** GitHub Pages SPA fallback plus an installable service worker. */
export function spaFallbackPlugin(): Plugin {
  return {
    name: "linear-coach-pwa",
    apply: "build",
    writeBundle() {
      copyFileSync("dist/index.html", "dist/404.html");
      const files = walk("dist").filter((file) => !file.endsWith("sw.js"));
      const urls = files
        .map((file) => `/linear-coach/${relative("dist", file).split("\\").join("/")}`)
        .sort();
      if (!urls.includes("/linear-coach/")) urls.unshift("/linear-coach/");
      const version = createHash("sha256").update(urls.join("|")).digest("hex").slice(0, 10);
      writeFileSync("dist/sw.js", renderServiceWorker(urls, version));
    },
  };
}
