import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderServiceWorker } from "./pwa/worker.ts";

describe("installable PWA", () => {
  it("ships a manifest Chrome can install", () => {
    const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8")) as {
      name: string;
      short_name: string;
      display: string;
      start_url: string;
      scope: string;
      icons: { src: string; sizes: string; purpose?: string }[];
    };
    expect(manifest.name).toBe("Linear Coach");
    expect(manifest.short_name.length).toBeGreaterThan(0);
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url.startsWith(manifest.scope)).toBe(true);
    const sizes = manifest.icons.map((icon) => icon.sizes);
    expect(sizes).toContain("192x192");
    expect(sizes).toContain("512x512");
    expect(manifest.icons.some((icon) => icon.purpose === "maskable")).toBe(true);
  });

  it("service worker handles fetch and precaches the app shell", () => {
    const source = renderServiceWorker(["/Linear-coach/", "/Linear-coach/index.html"], "test");
    expect(source).toContain('const CACHE = "linear-coach-v2-test"');
    expect(source).toContain('self.addEventListener("fetch"');
    expect(source).toContain("skipWaiting");
    expect(source).toContain("/Linear-coach/index.html");
  });
});
