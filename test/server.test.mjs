import assert from "node:assert/strict";
import { once } from "node:events";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { createSiteServer } from "../server.mjs";

const dist = join(import.meta.dirname, "../dist");
const server = createSiteServer();
const request = (path, options) => fetch("http://127.0.0.1:" + server.address().port + path, options);

before(async () => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
});
after(() => server.close());

test("homepage is embeddable for same-origin previews only", async () => {
  const response = await request("/");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /^text\/html/);
  assert.equal(response.headers.get("x-frame-options"), "SAMEORIGIN");
  assert.match(response.headers.get("content-security-policy"), /frame-ancestors 'self'/);
  assert.equal(await response.text(), readFileSync(join(dist, "index.html"), "utf8"));
});

test("API requests reach the admin handler before the static route", async () => {
  const session = await request("/api/session");
  assert.equal(session.status, 200);
  assert.equal(session.headers.get("cache-control"), "no-store");
  assert.deepEqual(await session.json(), { authenticated: false });
  const write = await request("/api/content", { method: "PUT" });
  assert.equal(write.status, 403);
});

test("cache revalidation works across gzip and identity representations", async () => {
  const response = await request("/script.js?v=1", { headers: { "accept-encoding": "gzip" } });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-encoding"), "gzip");
  assert.equal(response.headers.get("vary"), "Accept-Encoding");
  assert.equal(await response.text(), readFileSync(join(dist, "script.js"), "utf8"));
  const etag = response.headers.get("etag");
  assert.ok(etag);
  const hit = await request("/script.js", { headers: { "if-none-match": etag } });
  assert.equal(hit.status, 304);
  const plain = await request("/script.js", { headers: { "accept-encoding": "gzip;q=0" } });
  assert.equal(plain.headers.get("content-encoding"), null);
  assert.equal(await plain.text(), readFileSync(join(dist, "script.js"), "utf8"));
});

test("3D and browser assets have correct content types and sizes on HEAD", async () => {
  const assets = [
    ["/assets/models/bmw-m4.optimized.glb", "model/gltf-binary"],
    ["/assets/models/bmw-m4.web.glb", "model/gltf-binary"],
    ["/assets/hdri/studio_small_02_1k.hdr", "image/vnd.radiance"],
    ["/vendor/three/three.module.js", "text/javascript"],
    ["/styles.css", "text/css"]
  ];
  for (const [path, type] of assets) {
    const head = await request(path, { method: "HEAD", headers: { "accept-encoding": "identity" } });
    assert.equal(head.status, 200, path);
    assert.equal(head.headers.get("content-type").split(";")[0], type);
    assert.equal(Number(head.headers.get("content-length")), statSync(join(dist, path)).size);
    assert.equal(await head.text(), "");
  }
});

test("non-public files and unsupported methods stay unreachable", async () => {
  for (const path of ["/.env", "/package.json", "/.git/config", "/server.mjs", "/admin-api.mjs",
    "/data/content.json", "/tools/build.mjs", "/assets/..%2Fserver.mjs", "/unknown"]) {
    assert.equal((await request(path)).status, 404, path);
  }
  assert.equal((await request("/bad%xx")).status, 400);
  assert.equal((await request("/", { method: "POST" })).status, 405);
});
