import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { FLEET_VEHICLES } from "./js/fleetData.js";

const SESSION_SECONDS = 8 * 60 * 60;
const LOGIN_WINDOW = 10 * 60 * 1000;
const MAX_UPLOAD = 2 * 1024 * 1024;
const MAX_CONTENT = 512 * 1024;
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}";
const customId = new RegExp("^custom-" + UUID + "$");
const mediaPath = new RegExp("^/media/(" + UUID + "\\.webp)$");
const fleetIds = new Set(FLEET_VEHICLES.map(vehicle => vehicle.id));
const sessions = new Map();
const attempts = new Map();
const dataRoot = () => resolve(process.env.DATA_DIR || "./data");
const secure = () => process.env.NODE_ENV === "production" || !!process.env.RAILWAY_ENVIRONMENT_ID;
const cookieName = () => secure() ? "__Host-proto" : "proto";
const hash = input => createHash("sha256").update(input).digest();

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function json(res, status, value) {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  res.end(body);
}

function requireOrigin(req) {
  const scheme = secure() || req.socket.encrypted ? "https://" : "http://";
  if (!req.headers.host || req.headers.origin !== scheme + req.headers.host ||
      (req.headers["sec-fetch-site"] && req.headers["sec-fetch-site"] !== "same-origin")) {
    throw new ApiError(403, "Yalnızca bu sitenin yönetim panelinden işlem yapabilirsiniz.");
  }
}

async function readBody(req, type, limit) {
  if (req.headers["content-type"]?.split(";")[0].trim().toLowerCase() !== type) {
    throw new ApiError(415, type === "image/webp" ? "WebP görseli gerekli." : "JSON içerik gerekli.");
  }
  const tooLarge = new ApiError(413, type === "image/webp"
    ? "Görsel boyutu 2 MB sınırını aşıyor." : "İstek boyutu izin verilen sınırı aşıyor.");
  if (Number(req.headers["content-length"]) > limit) throw tooLarge;
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > limit) throw tooLarge;
    chunks.push(chunk);
  }
  const body = Buffer.concat(chunks);
  if (type === "image/webp") return body;
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body));
  } catch {
    throw new ApiError(400, "JSON metni okunamadı.");
  }
}

function sessionId(req) {
  const prefix = cookieName() + "=";
  const token = req.headers.cookie?.split(/;\s*/).find(item => item.startsWith(prefix))?.slice(prefix.length);
  return token ? hash(token).toString("hex") : "";
}

function setSession(req, res, token) {
  sessions.delete(sessionId(req));
  if (token) {
    const now = Date.now();
    for (const [key, session] of sessions) {
      if (session.expires <= now) sessions.delete(key);
    }
    if (sessions.size >= 32) sessions.delete(sessions.keys().next().value);
    sessions.set(hash(token).toString("hex"), {
      expires: now + SESSION_SECONDS * 1000,
      credential: process.env.ADMIN_PASSWORD_HASH
    });
  }
  res.setHeader("Set-Cookie", cookieName() + "=" + token + "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" +
    (token ? SESSION_SECONDS : 0) + (secure() ? "; Secure" : ""));
}

function authenticated(req) {
  const key = sessionId(req);
  const session = sessions.get(key);
  if (session && session.expires > Date.now() && session.credential === process.env.ADMIN_PASSWORD_HASH) {
    return true;
  }
  sessions.delete(key);
  return false;
}

function login(req, res, body) {
  const expected = process.env.ADMIN_PASSWORD_HASH;
  if (!/^[a-f0-9]{64}$/i.test(expected || "")) {
    throw new ApiError(503, "Yönetici girişi henüz yapılandırılmadı.");
  }
  const now = Date.now();
  for (const [key, value] of attempts) {
    if (value.until <= now) attempts.delete(key);
  }
  const proxied = process.env.RAILWAY_ENVIRONMENT_ID && req.headers["x-forwarded-for"]?.split(",").at(-1)?.trim();
  const ip = proxied || req.socket.remoteAddress;
  const counter = attempts.get(ip) || { count: 0, until: now + LOGIN_WINDOW };
  if (counter.count >= 8 || (!attempts.has(ip) && attempts.size >= 2048)) {
    res.setHeader("Retry-After", Math.ceil((counter.until - now) / 1000));
    throw new ApiError(429, "Çok fazla giriş denemesi yapıldı. Lütfen daha sonra tekrar deneyin.");
  }
  const candidate = typeof body?.password === "string" ? body.password : "";
  if (!candidate || !timingSafeEqual(hash(candidate), Buffer.from(expected, "hex"))) {
    counter.count += 1;
    attempts.set(ip, counter);
    throw new ApiError(401, "Yönetici parolası hatalı.");
  }
  attempts.delete(ip);
  setSession(req, res, randomBytes(32).toString("base64url"));
  json(res, 200, { authenticated: true });
}

function check(condition, message = "İçerik biçimi geçerli değil.") {
  if (!condition) throw new ApiError(400, message);
}

function record(value, fields) {
  check(value && typeof value === "object" && !Array.isArray(value));
  if (fields) check(Object.keys(value).length === fields.length && fields.every(key => Object.hasOwn(value, key)));
}

function text(value, max = 4000, required = false) {
  check(typeof value === "string" && value.length <= max && (!required || value.trim()) &&
    !/[<>]/.test(value) && !Array.from(value).some(c => c < " " && !"\t\n\r".includes(c)),
  "Metin alanını kontrol edin. HTML etiketleri kullanmadan karakter sınırına uyun.");
}

function list(value, max, validate) {
  check(Array.isArray(value) && value.length <= max);
  value.forEach(validate);
}

function safeKey(key) {
  return /^[a-zA-Z0-9._-]{1,160}$/.test(key) &&
    key.split(".").every(part => part && !Object.hasOwn(Object.prototype, part) && part !== "prototype");
}

function validateContent(content) {
  record(content, ["revision", "texts", "blocks", "vehicles", "images"]);
  check(Number.isSafeInteger(content.revision) && content.revision >= 0 && content.revision < Number.MAX_SAFE_INTEGER);
  const paths = new Set();
  function image(path) {
    check(typeof path === "string" && (mediaPath.test(path) || /^assets\/[A-Za-z0-9_-]{1,160}\.webp$/.test(path)),
      "Görsel adresi geçersiz. Galeriden seçin veya WebP görseli yükleyin.");
    paths.add(path);
  }
  for (const [dictionary, validate] of [[content.texts, text], [content.images, image]]) {
    record(dictionary);
    check(Object.keys(dictionary).length <= 1000);
    for (const [key, value] of Object.entries(dictionary)) {
      check(safeKey(key), "İçerik anahtarı geçersiz.");
      validate(value);
    }
  }
  const blocks = new Set();
  list(content.blocks, 100, block => {
    record(block, ["id", "section", "title", "body", "image"]);
    check(typeof block.id === "string" && /^[A-Za-z0-9-]{1,100}$/.test(block.id) &&
      safeKey(block.id) && !blocks.has(block.id), "Bölüm kimliği geçersiz veya tekrarlanmış.");
    blocks.add(block.id);
    check(["hero", "safety", "routes", "fleet", "terms", "footer"].includes(block.section));
    text(block.title, 250);
    text(block.body);
    if (block.image !== "") image(block.image);
    check(block.title.trim() || block.body.trim() || block.image, "Boş bölüm ekleyemezsiniz.");
  });
  const vehicles = new Set();
  list(content.vehicles, 100, vehicle => {
    record(vehicle, ["id", "name", "subtitle", "category", "dailyRate", "summary", "image",
      "routeTag", "pills", "features", "metrics"]);
    check(typeof vehicle.id === "string" && (fleetIds.has(vehicle.id) || customId.test(vehicle.id)) &&
      !vehicles.has(vehicle.id), "Araç kimliği geçersiz veya tekrarlanmış.");
    vehicles.add(vehicle.id);
    text(vehicle.name, 150, true);
    text(vehicle.subtitle, 250);
    text(vehicle.routeTag, 250);
    text(vehicle.summary);
    check(["executive", "suv", "compact", "vip"].includes(vehicle.category));
    check(Number.isInteger(vehicle.dailyRate) && vehicle.dailyRate >= 1 && vehicle.dailyRate <= 9999999,
      "Günlük ücret, 1 ile 9.999.999 arasında bir tam sayı olmalıdır.");
    image(vehicle.image);
    list(vehicle.pills, 20, value => text(value, 150, true));
    list(vehicle.features, 40, value => text(value, 500, true));
    list(vehicle.metrics, 30, metric => {
      record(metric, ["label", "value"]);
      text(metric.label, 150, true);
      text(metric.value, 500, true);
    });
  });
  return paths;
}

async function loadContent(root) {
  try {
    const content = JSON.parse(await readFile(join(root, "content.json"), "utf8"));
    validateContent(content);
    return content;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return { revision: 0, texts: {}, blocks: [], vehicles: [], images: {} };
  }
}

async function atomicWrite(dir, file, data) {
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const temporary = join(dir, "." + randomUUID() + ".tmp");
  try {
    await writeFile(temporary, data, { flag: "wx", mode: 0o600, flush: true });
    await rename(temporary, join(dir, file));
  } finally {
    await unlink(temporary).catch(error => { if (error.code !== "ENOENT") throw error; });
  }
}

// One application process owns the volume. Serialize read/compare/rename together.
let writeQueue = Promise.resolve();
async function publish(root, content) {
  const paths = validateContent(content);
  for (const path of paths) {
    const local = path.startsWith("/") ? join(root, path) : join(import.meta.dirname, path);
    const file = await stat(local).catch(error => {
      if (error.code !== "ENOENT") throw error;
    });
    check(file?.isFile(), "Seçili görsel bulunamadı. Lütfen yeniden yükleyin.");
  }
  const write = writeQueue.then(async () => {
    const previous = await loadContent(root);
    if (content.revision !== previous.revision) {
      throw new ApiError(409, "İçerik başka bir oturumda değişti. Sayfayı yenileyip yeniden deneyin.");
    }
    content.revision += 1;
    await atomicWrite(root, "content.json", JSON.stringify(content));
    return content;
  });
  writeQueue = write.catch(() => undefined);
  return write;
}

// Accept still images from canvas.toBlob. Check RIFF lengths, frame signatures,
// dimensions, chunk boundaries and padding without decoding pixels on the server.
function stillWebp(buffer) {
  if (buffer.length < 26 || buffer.toString("latin1", 0, 4) !== "RIFF" ||
      buffer.readUInt32LE(4) + 8 !== buffer.length || buffer.toString("latin1", 8, 12) !== "WEBP") return false;
  let width, height, canvasWidth, canvasHeight;
  let pos = 12;
  const seen = new Set();
  while (pos < buffer.length) {
    if (pos + 8 > buffer.length) return false;
    const type = buffer.toString("latin1", pos, pos + 4);
    const size = buffer.readUInt32LE(pos + 4);
    const end = pos + 8 + size;
    if (!size || end > buffer.length || (size % 2 && buffer[end] !== 0) || seen.has(type)) return false;
    const frame = buffer.subarray(pos + 8, end);
    if (type === "VP8X") {
      if (pos !== 12 || size !== 10 || (frame[0] & 0xc3)) return false;
      canvasWidth = 1 + frame.readUIntLE(4, 3);
      canvasHeight = 1 + frame.readUIntLE(7, 3);
    } else if (type === "VP8 ") {
      if (width || size < 12 || (frame[0] & 0x11) !== 0x10 || frame.readUIntBE(3, 3) !== 0x9d012a) return false;
      const partition = frame.readUIntLE(0, 3) >>> 5;
      if (!partition || partition >= size - 10) return false;
      width = frame.readUInt16LE(6) & 0x3fff;
      height = frame.readUInt16LE(8) & 0x3fff;
    } else if (type === "VP8L") {
      if (width || size < 6 || frame[0] !== 0x2f || frame[4] & 0xe0 || seen.has("ALPH")) return false;
      const bits = frame.readUInt32LE(1);
      width = 1 + (bits & 0x3fff);
      height = 1 + ((bits >>> 14) & 0x3fff);
    } else if (!canvasWidth || width || !["ALPH", "ICCP"].includes(type)) {
      return false;
    }
    seen.add(type);
    pos = end + (size % 2);
  }
  return width > 0 && height > 0 && width <= 4096 && height <= 4096 &&
    (!canvasWidth || (width === canvasWidth && height === canvasHeight));
}

async function serveImage(req, res, name) {
  const bytes = await readFile(join(dataRoot(), "media", name)).catch(error => {
    if (error.code === "ENOENT") throw new ApiError(404, "Görsel bulunamadı.");
    throw error;
  });
  res.writeHead(200, {
    "Content-Type": "image/webp",
    "Content-Length": bytes.length,
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "Cross-Origin-Resource-Policy": "same-origin"
  });
  res.end(req.method === "HEAD" ? undefined : bytes);
}

const routes = new Map([
  ["/api/session", ["GET"]],
  ["/api/login", ["POST"]],
  ["/api/logout", ["POST"]],
  ["/api/content", ["GET", "PUT"]],
  ["/api/upload", ["POST"]]
]);

async function dispatch(req, res, path) {
  const image = mediaPath.exec(path);
  const methods = image ? ["GET", "HEAD"] : routes.get(path);
  if (!methods) throw new ApiError(404, "Adres bulunamadı.");
  if (!methods.includes(req.method)) {
    res.setHeader("Allow", methods.join(", "));
    throw new ApiError(405, "Bu işlem desteklenmiyor.");
  }
  if (image) return serveImage(req, res, image[1]);
  if (path === "/api/session") return json(res, 200, { authenticated: authenticated(req) });
  if (req.method === "GET") return json(res, 200, await loadContent(dataRoot()));
  requireOrigin(req);
  if (path === "/api/login") return login(req, res, await readBody(req, "application/json", 4096));
  if (path === "/api/logout") {
    await readBody(req, "application/json", 4096);
    setSession(req, res, "");
    return json(res, 200, { authenticated: false });
  }
  if (!authenticated(req)) throw new ApiError(401, "Oturum açmanız gerekiyor.");
  if (path === "/api/upload") {
    const bytes = await readBody(req, "image/webp", MAX_UPLOAD);
    check(stillWebp(bytes), "Görsel geçersiz. En fazla 4096 × 4096 piksel, sabit bir WebP görseli seçin.");
    const name = randomUUID() + ".webp";
    await atomicWrite(join(dataRoot(), "media"), name, bytes);
    return json(res, 201, { url: "/media/" + name });
  }
  const content = await readBody(req, "application/json", MAX_CONTENT);
  return json(res, 200, await publish(dataRoot(), content));
}

export async function handleAdminApi(req, res) {
  const path = req.url.split("?", 1)[0];
  if (!path.startsWith("/api/") && !path.startsWith("/media/")) return false;
  try {
    await dispatch(req, res, path);
  } catch (error) {
    if (!req.complete) req.resume();
    if (error instanceof ApiError) json(res, error.status, { error: error.message });
    else {
      console.error("İçerik hizmeti hatası", error.code || error.name);
      json(res, 500, { error: "İçerik hizmetine şu anda ulaşılamıyor." });
    }
  }
  return true;
}
