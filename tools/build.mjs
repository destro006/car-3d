import { copyFileSync, lstatSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { publicFiles } from "./public-files.mjs";

const root = dirname(import.meta.dirname);
const dist = join(root, "dist");
const files = [...publicFiles(root)];
const names = new Set(files.map(file => file.name));

for (const required of [
  "index.html", "script.js", "styles.css", "js/scene3d.js",
  "assets/models/bmw-m4.optimized.glb", "assets/models/bmw-m4.web.glb",
  "assets/models/ATTRIBUTION.md", "assets/hdri/studio_small_02_1k.hdr",
  "vendor/three/three.module.js", "vendor/three/three.core.js"
]) {
  if (!names.has(required)) throw new Error("Missing web resource: " + required);
}

const previous = lstatSync(dist, { throwIfNoEntry: false });
if (previous && !previous.isDirectory()) throw new Error("Invalid dist directory");
if (previous) rmSync(dist, { recursive: true, maxRetries: 3 });
for (const file of files) {
  const destination = join(dist, file.name);
  mkdirSync(dirname(destination), { recursive: true });
  copyFileSync(file.path, destination);
}
console.log("Built " + files.length + " public files in dist/");
