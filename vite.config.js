import { defineConfig } from "vite";
import { copyFileSync } from "node:fs";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [{
    name: "nic-assembly-root-assets",
    closeBundle() {
      const root = process.cwd();
      const output = resolve(root, "dist");
      for (const file of [
        "apple-touch-180.png",
        "icon-192.png",
        "icon-512.png",
        "icon-maskable-512.png",
        "manifest.webmanifest",
        "sw.js"
      ]) {
        copyFileSync(resolve(root, file), resolve(output, file));
      }
    }
  }]
});
