import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { handleAdminApi } from "../admin-api.mjs";

const password = randomBytes(32).toString("base64url");
const credential = createHash("sha256").update(password).digest("hex");
const empty = { revision: 0, texts: {}, blocks: [], vehicles: [], images: {} };
const vehicle = {
  id: "audi-a6-avant", name: "Audi A6", subtitle: "Avant", category: "executive",
  dailyRate: 3650, summary: "Geniş iç hacim.", image: "assets/car-audi.webp", routeTag: "IST",
  pills: ["Otomatik"], features: ["Klima"], metrics: [{ label: "Koltuk", value: "5" }]
};
const block = { id: "block-1", section: "hero", title: "Araç kiralama", body: "İzmir", image: "" };
const server = createServer(async (req, res) => {
  if (!await handleAdminApi(req, res)) res.writeHead(204).end();
});
let base, root;
const saved = { ...process.env };

before(async () => {
  root = await mkdtemp(join(tmpdir(), "proto-api-"));
  process.env.DATA_DIR = root;
  process.env.ADMIN_PASSWORD_HASH = credential;
  process.env.NODE_ENV = "test";
  delete process.env.RAILWAY_ENVIRONMENT_ID;
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  base = "http://127.0.0.1:" + server.address().port;
});

after(async () => {
  server.close();
  await once(server, "close");
  for (const key of ["DATA_DIR", "ADMIN_PASSWORD_HASH", "NODE_ENV", "RAILWAY_ENVIRONMENT_ID"]) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
  if (root) await rm(root, { recursive: true, force: true });
});

function request(path, { method = "GET", cookie, body, origin = base, type } = {}) {
  const headers = {};
  if (origin) headers.Origin = origin;
  if (cookie) headers.Cookie = cookie;
  if (body !== undefined) {
    headers["Content-Type"] = type || "application/json";
    if (!Buffer.isBuffer(body)) body = JSON.stringify(body);
  }
  return fetch(base + path, { method, headers, body });
}

async function error(response, status) {
  assert.equal(response.status, status);
  assert.match(response.headers.get("content-type"), /^application\/json/);
  const data = await response.json();
  assert.deepEqual(Object.keys(data), ["error"]);
  assert.ok(data.error);
}

function login(options) {
  return request("/api/login", { method: "POST", body: { password }, ...options });
}

async function issueCookie() {
  const response = await login();
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { authenticated: true });
  const cookie = response.headers.get("set-cookie");
  assert.match(cookie, /HttpOnly; SameSite=Strict; Max-Age=28800/);
  assert.ok(!cookie.includes(password));
  return cookie.split(";")[0];
}

async function session(cookie) {
  const res = await request("/api/session", { cookie });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  return (await res.json()).authenticated;
}

function put(cookie, body, options) {
  return request("/api/content", { method: "PUT", cookie, body, ...options });
}

function upload(cookie, body, type = "image/webp") {
  return request("/api/upload", { method: "POST", cookie, body, type });
}

test("Public defaults, isolated API routes and closed writes without credentials", async () => {
  assert.equal((await request("/index.html")).status, 204);
  assert.deepEqual(await (await request("/api/content?rev=any")).json(), empty);
  await error(await request("/api/not-found"), 404);
  await error(await request("/api/upload"), 405);
  await error(await request("/media/not-a-file.webp"), 404);
  await error(await request("/media/" + randomUUID() + ".webp"), 404);
  await error(await put(null, empty), 401);
  await error(await upload(null, Buffer.from("image")), 401);
  delete process.env.ADMIN_PASSWORD_HASH;
  try {
    await error(await login(), 503);
  } finally {
    process.env.ADMIN_PASSWORD_HASH = credential;
  }
});

test("Same-origin, credential and body checks, expiration and sign-out", async t => {
  await error(await login({ origin: null }), 403);
  await error(await login({ origin: "https://example.invalid" }), 403);
  await error(await login({ type: "text/plain" }), 415);
  await error(await login({ body: Buffer.from("{") }), 400);
  await error(await login({ body: { password: "x".repeat(4097) } }), 413);
  await error(await login({ body: { password: "wrong" } }), 401);
  assert.equal(await session(), false);
  const cookie = await issueCookie();
  assert.equal(await session(cookie), true);
  await error(await put(cookie, empty, { origin: null }), 403);
  const logout = await request("/api/logout", { cookie, method: "POST", body: {} });
  assert.deepEqual(await logout.json(), { authenticated: false });
  assert.match(logout.headers.get("set-cookie"), /Max-Age=0/);
  assert.equal(await session(cookie), false);
  const expired = await issueCookie();
  const future = Date.now() + 8 * 3600 * 1000;
  t.mock.method(Date, "now", () => future);
  assert.equal(await session(expired), false);
});

test("Production requires the HTTPS origin and host-only Secure cookie", async () => {
  process.env.NODE_ENV = "production";
  try {
    await error(await login(), 403);
    const result = await login({ origin: base.replace("http:", "https:") });
    assert.equal(result.status, 200);
    assert.match(result.headers.get("set-cookie"), /^__Host-proto=.*Path=\/; HttpOnly; SameSite=Strict;.*; Secure$/);
  } finally {
    process.env.NODE_ENV = "test";
  }
});

test("Reject bad dictionaries, block identities, URL paths, vehicles and oversize input", async () => {
  const cookie = await issueCookie();
  for (const changes of [
    { revision: -1 }, { extra: 1 }, { texts: null }, { texts: { nested: {} } },
    { texts: { ["__proto__"]: "x" } }, { texts: { "hero.constructor": "x" } },
    { texts: { "hero.title": "<b>Title</b>" } }, { texts: { title: "x".repeat(4001) } },
    { images: { hero: "https://example.invalid/car.webp" } },
    { images: { hero: "assets/../car.webp" } }, { images: { hero: "/media/" + randomUUID() + ".webp" } },
    { blocks: [block, block] }, { blocks: [{ ...block, section: "custom" }] },
    { vehicles: [vehicle, vehicle] }, { vehicles: [{ ...vehicle, id: "unsupported" }] },
    { vehicles: [{ ...vehicle, metrics: [{ label: "missing" }] }] },
    { vehicles: [{ ...vehicle, features: [{}] }] },
    { vehicles: [{ ...vehicle, dailyRate: 0 }] }, { vehicles: [{ ...vehicle, dailyRate: 2.2 }] }
  ]) {
    await error(await put(cookie, { ...empty, ...changes }), 400);
  }
  await error(await put(cookie, { ...empty, texts: { title: "x".repeat(512 * 1024) } }), 413);
  assert.deepEqual(await (await request("/api/content")).json(), empty);
});

test("Still WebP upload, MIME and size limits, image serving and publication", async () => {
  const cookie = await issueCookie();
  const bytes = await readFile(new URL("../assets/car-audi.webp", import.meta.url));
  await error(await upload(cookie, bytes, "image/jpeg"), 415);
  await error(await upload(cookie, bytes.subarray(0, 32)), 400);
  await error(await upload(cookie, Buffer.alloc(2 * 1024 * 1024 + 1)), 413);
  const wrongSignature = Buffer.from(bytes);
  wrongSignature[23] = 0;
  await error(await upload(cookie, wrongSignature), 400);
  const tooWide = Buffer.from(bytes);
  tooWide.writeUInt16LE(4097, 26);
  await error(await upload(cookie, tooWide), 400);
  const response = await upload(cookie, bytes);
  assert.equal(response.status, 201);
  const { url } = await response.json();
  assert.match(url, /^\/media\/[a-f0-9-]{36}\.webp$/);
  const head = await request(url, { method: "HEAD" });
  assert.equal(head.status, 200);
  assert.equal(head.headers.get("content-type"), "image/webp");
  assert.equal(Number(head.headers.get("content-length")), bytes.length);
  assert.equal(await head.text(), "");
  const image = await request(url);
  assert.deepEqual(Buffer.from(await image.arrayBuffer()), bytes);
  const next = {
    ...empty,
    texts: { "hero.title": "İlk yolculuğunuz" },
    images: { fleet: url },
    blocks: [block, { ...block, id: "image-block", title: "", body: "", image: url }],
    vehicles: [vehicle, { ...vehicle, id: "custom-" + randomUUID(), image: url }]
  };
  const published = await put(cookie, next);
  assert.equal(published.status, 200);
  assert.deepEqual(await published.json(), { ...next, revision: 1 });
  assert.deepEqual(await (await request("/api/content")).json(), { ...next, revision: 1 });
  assert.deepEqual(JSON.parse(await readFile(join(root, "content.json"), "utf8")), { ...next, revision: 1 });
  await error(await put(cookie, next), 409);
});

test("Concurrent updates using one revision publish once and leave no partial files", async () => {
  const cookie = await issueCookie();
  const initial = await (await request("/api/content")).json();
  const writes = await Promise.all(["A", "B"].map(title => put(cookie, { ...initial, texts: { title } })));
  assert.deepEqual(writes.map(r => r.status).sort(), [200, 409]);
  const winner = await writes.find(r => r.status === 200).json();
  assert.equal(winner.revision, initial.revision + 1);
  assert.deepEqual(await (await request("/api/content")).json(), winner);
  assert.equal((await readdir(root)).some(file => file.endsWith(".tmp")), false);
  const restored = await put(cookie, { ...empty, revision: winner.revision });
  assert.equal(restored.status, 200);
});

test("A failed save cannot poison the write queue", async t => {
  const errors = t.mock.method(console, "error", () => {});
  const cookie = await issueCookie();
  const broken = join(root, "broken");
  await mkdir(join(broken, "content.json"), { recursive: true });
  process.env.DATA_DIR = broken;
  try {
    await error(await put(cookie, empty), 500);
    assert.equal(errors.mock.callCount(), 1);
  } finally {
    process.env.DATA_DIR = root;
  }
  const current = await (await request("/api/content")).json();
  assert.equal((await put(cookie, current)).status, 200);
});

test("Login retries have a timed lockout and recover after the window", async t => {
  for (let i = 0; i < 8; i++) await error(await login({ body: { password: "wrong" } }), 401);
  const blocked = await login();
  await error(blocked, 429);
  assert.ok(Number(blocked.headers.get("retry-after")) > 0);
  const future = Date.now() + 11 * 60 * 1000;
  t.mock.method(Date, "now", () => future);
  assert.equal((await login()).status, 200);
});
