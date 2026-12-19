import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { handleAdminApi } from "./admin-api.mjs";
import { publicFiles } from "./tools/public-files.mjs";

function acceptsGzip(header = "") {
  return header.split(",").some(entry => {
    const [encoding, quality] = entry.trim().toLowerCase().split(/\s*;\s*q\s*=\s*/);
    return encoding === "gzip" && (quality === undefined || Number(quality) > 0);
  });
}

export function createSiteServer() {
  // The two GLBs, the HDRI and the whole app currently fit in under 20 MB.
  // Compress text once. Preserve originals and Content-Length for 3D progress.
  const files = new Map();
  for (const { name, path, type } of publicFiles(join(import.meta.dirname, "dist"))) {
    const data = readFileSync(path);
    const etag = 'W/"' + createHash("sha256").update(data).digest("base64url") + '"';
    const gzip = data.length > 512 && /^(text\/|image\/svg|application\/json)/.test(type)
      ? gzipSync(data) : null;
    const cache = /^(vendor\/|assets\/(models|hdri|fonts)\/|fonts\/)/.test(name)
      ? "public, max-age=86400" : "no-cache";
    files.set("/" + name, { data, gzip, etag, type, cache });
  }
  if (!files.has("/index.html")) throw new Error("Run npm run build before starting the server");

  return createServer(async (request, response) => {
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    if (await handleAdminApi(request, response)) return;
    if (!["GET", "HEAD"].includes(request.method)) {
      return response.writeHead(405, { Allow: "GET, HEAD" }).end();
    }
    let path;
    try {
      path = decodeURIComponent(request.url.split("?", 1)[0]);
    } catch {
      return response.writeHead(400).end();
    }
    if (path === "/") path = "/index.html";
    if (path === "/admin" || path === "/admin/") path = "/admin/index.html";
    const file = files.get(path);
    if (!file) return response.writeHead(404).end();

    const admin = path.startsWith("/admin/");
    response.setHeader("X-Frame-Options", admin ? "DENY" : "SAMEORIGIN");
    response.setHeader("Content-Security-Policy",
      "base-uri 'none'; object-src 'none'; frame-ancestors " + (admin ? "'none'" : "'self'"));
    response.setHeader("Cache-Control", file.cache);
    response.setHeader("ETag", file.etag);
    if (file.gzip) response.setHeader("Vary", "Accept-Encoding");
    const tags = request.headers["if-none-match"]?.split(/\s*,\s*/);
    if (tags?.includes(file.etag) || tags?.includes("*")) return response.writeHead(304).end();

    const compress = file.gzip && acceptsGzip(request.headers["accept-encoding"]);
    const body = compress ? file.gzip : file.data;
    if (compress) response.setHeader("Content-Encoding", "gzip");
    response.setHeader("Content-Type", file.type);
    response.setHeader("Content-Length", body.length);
    response.end(request.method === "HEAD" ? undefined : body);
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = createSiteServer();
  server.listen(Number(process.env.PORT || 3000), "0.0.0.0", () => {
    console.log("Proto listening on port " + server.address().port);
  });
}
