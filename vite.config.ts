import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { spaFallbackPlugin } from "./vite.spa.ts";

export default defineConfig({
  base: "/Linear-coach/",
  plugins: [react(), spaFallbackPlugin()],
});
