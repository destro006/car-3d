import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { join } from "node:path";
import { test } from "node:test";
import { init, parse } from "es-module-lexer";
import { publicFiles } from "../tools/public-files.mjs";
import { CURATED_ROUTES, FLEET_VEHICLES, PAINT_PRESETS } from "../dist/js/fleetData.js";
import { addDays, calculateQuote, firstPickupDay, rentalDays } from "../dist/js/booking.js";

const dist = join(import.meta.dirname, "../dist");
const files = new Set([...publicFiles(dist)].map(file => "/" + file.name));
const read = name => readFileSync(join(dist, name), "utf8");
const map = read("index.html").match(/<script\b[^>]*type=["']importmap["'][^>]*>([\s\S]*?)<\/script>/i);
assert.ok(map, "Missing import map");
const { imports } = JSON.parse(map[1]);

function mappedImport(specifier) {
  const prefix = Object.keys(imports).find(key =>
    key === specifier || (key.endsWith("/") && specifier.startsWith(key)));
  return prefix && imports[prefix] + specifier.slice(prefix.length);
}

function requireFile(reference, base = "/index.html") {
  const url = new URL(reference, "https://proto.test" + base);
  if (url.origin !== "https://proto.test") return;
  let name = decodeURIComponent(url.pathname);
  if (name === "/") name = "/index.html";
  if (name === "/admin" || name === "/admin/") name = "/admin/index.html";
  assert.ok(files.has(name), base + " references missing file " + name);
}

function checkDocument(name) {
  const html = read(name);
  const ids = Array.from(html.matchAll(/\sid=["']([^"']+)["']/gi), match => match[1]);
  assert.equal(new Set(ids).size, ids.length, "HTML ids must be unique");
  for (const [, id] of html.matchAll(/\s(?:href=["']#|for=["']|aria-controls=["'])([^"']+)["']/gi)) {
    assert.ok(ids.includes(id), "Missing target #" + id);
  }
  for (const [, ref] of html.matchAll(/\s(?:src|href|poster)=["']([^"']+)["']/gi)) {
    requireFile(ref, name);
  }
}

test("HTML and CSS links resolve to public assets", () => {
  for (const name of files) {
    if (name.endsWith(".html")) checkDocument(name);
    if (!name.endsWith(".css")) continue;
    for (const [, ref] of read(name).matchAll(/url\(\s*['"]?([^'")\s]+)['"]?\s*\)/gi)) {
      requireFile(ref, name);
    }
  }
});

test("ES module imports resolve locally, including transitive Three.js dependencies", async () => {
  await init;
  for (const name of files) {
    if (!name.endsWith(".js")) continue;
    const [dependencies] = parse(read(name), name);
    for (const { n: specifier } of dependencies) {
      if (!specifier) continue;
      if (/^(\.{1,2})?\//.test(specifier)) {
        requireFile(specifier, name);
        continue;
      }
      const mapped = mappedImport(specifier);
      assert.ok(mapped, name + " has an unmapped import " + specifier);
      requireFile(mapped);
    }
  }
});

test("showroom loads the real Three.js scene and creates a solid, disposable PROTO sign", async t => {
  // Resolve the same local modules the browser loads, without needing a GPU.
  const base = new URL("../dist/index.html", import.meta.url);
  const hook = registerHooks({
    resolve(specifier, context, next) {
      const mapped = mappedImport(specifier);
      return mapped ? { shortCircuit: true, url: new URL(mapped, base).href } : next(specifier, context);
    }
  });
  t.after(() => hook.deregister());
  const { ProtoStudioScene } = await import("../dist/js/scene3d.js");
  assert.equal(typeof ProtoStudioScene, "function");
  const { createStudioSign } = await import("../dist/js/studioSign.js");
  const { lightStudioSign } = await import("../dist/js/signLighting.js");
  const { Vector3, WebGLCubeRenderTarget } = await import("three");
  const tracked = new Set();
  t.after(() => { for (const resource of tracked) resource.dispose(); });
  const track = resource => {
    tracked.add(resource);
    return resource;
  };
  const sign = createStudioSign(track);
  const map = new WebGLCubeRenderTarget(16);
  const temporary = new Set();
  const collect = resource => {
    temporary.add(resource);
    resource.addEventListener("dispose", () => temporary.delete(resource));
  };
  const pmrem = {
    fromScene(room) {
      assert.ok(room.isScene);
      assert.notEqual(room, sign.parent);
      room.traverse(panel => {
        if (!panel.isMesh) return;
        collect(panel.geometry);
        collect(panel.material);
        assert.equal(panel.material.toneMapped, false);
      });
      assert.ok(temporary.size > 1);
      return map;
    }
  };
  lightStudioSign(sign, pmrem, track);
  assert.equal(temporary.size, 0);
  assert.ok(tracked.has(map));
  let letters = 0;
  let curves = 0;
  sign.traverse(mesh => {
    if (!mesh.isMesh) return;
    const { geometry, material } = mesh;
    assert.ok(tracked.has(geometry));
    for (const item of [material].flat()) assert.ok(tracked.has(item));
    assert.ok(geometry.getAttribute("position").array.every(Number.isFinite));
    geometry.computeBoundingBox();
    const size = geometry.boundingBox.getSize(new Vector3());
    assert.ok(size.x > 0 && size.y > 0 && size.z > 0);
    if (geometry.type === "ExtrudeGeometry") {
      letters++;
      assert.equal(material.length, 2);
      for (const metal of material) {
        assert.equal(metal.envMap, map.texture);
        assert.equal(metal.metalness, 1);
        assert.ok(metal.roughness > 0 && metal.roughness < 0.3);
      }
      assert.ok(geometry.getAttribute("normal").array.every(Number.isFinite));
    }
    if (geometry.type === "TubeGeometry") {
      curves++;
      assert.ok(material.isMeshBasicMaterial && material.vertexColors);
      assert.ok(geometry.getAttribute("color").array.some(value => value > 1));
      assert.equal(material.envMap, null);
    }
  });
  assert.equal(letters, 5);
  assert.equal(curves, 4);
});

test("BMW derivatives match their published checksums and the HDRI is readable", () => {
  const attribution = read("assets/models/ATTRIBUTION.md");
  for (const variant of ["optimized", "web"]) {
    const name = "bmw-m4." + variant + ".glb";
    const model = readFileSync(join(dist, "assets/models", name));
    assert.equal(model.toString("ascii", 0, 4), "glTF");
    assert.equal(model.readUInt32LE(8), model.length);
    const sha = createHash("sha256").update(model).digest("hex");
    assert.ok(attribution.split("\n").some(line => line.includes(name) && line.includes(sha)));
  }
  const hdr = readFileSync(join(dist, "assets/hdri/studio_small_02_1k.hdr"));
  assert.match(hdr.toString("ascii", 0, 80), /^#\?RADIANCE[\s\S]+-Y 512 \+X 1024/);
});

test("catalog images, routes, prices and paint presets agree", () => {
  const ids = new Set(FLEET_VEHICLES.map(vehicle => vehicle.id));
  assert.equal(ids.size, FLEET_VEHICLES.length);
  for (const vehicle of FLEET_VEHICLES) {
    requireFile(vehicle.image);
    assert.ok(vehicle.dailyRate > 0);
    assert.ok(PAINT_PRESETS[vehicle.paintPreset]);
  }
  for (const route of Object.values(CURATED_ROUTES)) {
    assert.ok(ids.has(route.vehicleId));
    assert.ok(PAINT_PRESETS[route.paintPreset]);
  }
});

test("booking dates follow the Istanbul calendar and validate the day range", () => {
  assert.equal(firstPickupDay(new Date("2027-12-30T21:00:00Z")), "2028-01-01");
  assert.equal(addDays("2027-12-31", 1), "2028-01-01");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(rentalDays("2027-12-30", "2028-01-01"), 2);
  for (const invalid of ["", "2027-02-29", "2027-03-01", "2027-03-02"]) {
    assert.equal(rentalDays(invalid, "2027-03-01"), 0);
  }
});

test("quotes itemize extras by day and omit them by default", () => {
  const vehicle = { dailyRate: 3650 };
  assert.deepEqual(calculateQuote(vehicle, 3), { base: 10950, extras: [], total: 10950 });
  const items = [{ label: "Kasko", rate: 380 }, { label: "Ek sürücü", rate: 180 }];
  const quote = calculateQuote(vehicle, 3, items);
  assert.equal(quote.total, 12630);
  assert.deepEqual(quote.extras.map(item => item.subtotal), [1140, 540]);
});
