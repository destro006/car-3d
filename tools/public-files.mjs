import { readdirSync } from "node:fs";
import { join, extname } from "node:path";

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".md": "text/plain; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".hdr": "image/vnd.radiance",
  ".glb": "model/gltf-binary",
  ".wasm": "application/wasm"
};

// Use the same allowlist at build time and startup. Never resolve an HTTP
// request by concatenating a user-supplied path with the filesystem root.
export function* publicFiles(root, prefix = "") {
  for (const item of readdirSync(join(root, prefix), { withFileTypes: true })) {
    if (item.name.startsWith(".")) continue;
    const name = prefix + item.name;
    if (item.isDirectory()) {
      if (!prefix && !["js", "assets", "vendor", "fonts", "css", "admin"].includes(name)) continue;
      if (prefix === "vendor/" && item.name !== "three") continue;
      yield* publicFiles(root, name + "/");
    } else if (item.isFile()) {
      if (!prefix && !/^(index\.html|script\.js|[\w-]+\.css|favicon\.(ico|svg)|robots\.txt)$/.test(name)) continue;
      const type = types[extname(name).toLowerCase()];
      if (type) yield { name, type, path: join(root, name) };
    }
  }
}
