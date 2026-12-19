import * as THREE from "three";

const SLANT = 0.074;
const SCALE = 0.88;
const BASE = 0.108;
const MIDPOINT = 3.227;

// Custom outlines in cap-height units. The inner and outer shoulders share
// tangents so the edge highlights follow the type through every bend.
function bowl(leg) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(0, 1);
  s.lineTo(0.695, 1);
  s.bezierCurveTo(0.95, 1, 1.06, 0.90, 1.06, 0.675);
  s.bezierCurveTo(1.06, 0.50, 0.984, 0.398, 0.819, 0.36);
  if (leg) {
    s.lineTo(1.10, 0);
    s.lineTo(0.845, 0);
    s.lineTo(0.58, 0.346);
  } else {
    s.quadraticCurveTo(0.76, 0.346, 0.67, 0.346);
  }
  s.lineTo(0.216, 0.346);
  s.lineTo(0.216, 0);
  s.closePath();
  const hole = new THREE.Path();
  hole.moveTo(0.216, 0.523);
  hole.lineTo(0.672, 0.523);
  hole.bezierCurveTo(0.79, 0.523, 0.835, 0.57, 0.835, 0.674);
  hole.bezierCurveTo(0.835, 0.778, 0.79, 0.824, 0.672, 0.824);
  hole.lineTo(0.216, 0.824);
  hole.closePath();
  s.holes.push(hole);
  return s;
}

function oval() {
  const s = new THREE.Shape();
  s.moveTo(0.6, 1.016);
  s.bezierCurveTo(1.047, 1.016, 1.2, 0.88, 1.2, 0.5);
  s.bezierCurveTo(1.2, 0.12, 1.047, -0.016, 0.6, -0.016);
  s.bezierCurveTo(0.153, -0.016, 0, 0.12, 0, 0.5);
  s.bezierCurveTo(0, 0.88, 0.153, 1.016, 0.6, 1.016);
  const hole = new THREE.Path();
  hole.moveTo(0.6, 0.832);
  hole.bezierCurveTo(0.303, 0.832, 0.226, 0.752, 0.226, 0.5);
  hole.bezierCurveTo(0.226, 0.248, 0.303, 0.168, 0.6, 0.168);
  hole.bezierCurveTo(0.897, 0.168, 0.974, 0.248, 0.974, 0.5);
  hole.bezierCurveTo(0.974, 0.752, 0.897, 0.832, 0.6, 0.832);
  s.holes.push(hole);
  return s;
}

function crossbar() {
  return new THREE.Shape([
    [0, 1], [1.08, 1], [1.08, 0.818], [0.65, 0.818], [0.65, 0],
    [0.43, 0], [0.43, 0.818], [0, 0.818]
  ].map(([x, y]) => new THREE.Vector2(x, y)));
}

function milledLetter(shape) {
  const depth = 0.225;
  const radius = 0.029;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, curveSegments: 18, bevelThickness: radius,
    bevelSize: radius, bevelSegments: 4
  });
  geometry.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, SLANT, 0, 0, 0));
  // Give the front a shallow crown. Its reflection now changes across the
  // width of the letter and follows the camera instead of being painted on.
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const n = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    if (normal.getZ(i) < 0.999) {
      // The extrusion emits flat triangles. Reconstruct the rounded edge
      // normals from the quarter-circle profile, keeping sharp corners.
      const dz = position.getZ(i) - depth;
      if (dz < 0 || normal.getZ(i) < 0.001) continue;
      const nz = Math.min(1, dz / radius);
      n.set(normal.getX(i), normal.getY(i), 0).setLength(Math.sqrt(1 - nz * nz));
      normal.setXYZ(i, n.x, n.y, nz);
      continue;
    }
    const x = position.getX(i) - 0.6;
    const y = position.getY(i) - 0.5;
    n.set(0.108 * x, 0.204 * y + 0.036 * x, 1).normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
  }
  return geometry;
}

// A short translucent falloff on either side of the LED works in both the
// direct and bloom render paths, without another full-screen post-process.
function glowRibbon(path, segments) {
  const vertices = [];
  const colors = [];
  const indices = [];
  const tint = new THREE.Color(0xc7f432);
  const bands = [[-0.17, 0], [-0.077, 0.065], [-0.038, 0.19], [0, 0.62],
    [0.038, 0.19], [0.077, 0.065], [0.17, 0]];
  const count = bands.length;
  for (let i = 0; i <= segments; i++) {
    const p = path.getPointAt(i / segments);
    const t = path.getTangentAt(i / segments);
    const end = Math.min(1, i / 4, (segments - i) / 4);
    for (const [j, [offset, opacity]] of bands.entries()) {
      vertices.push(p.x - t.y * offset, p.y + t.x * offset, p.z - 0.03 - Math.abs(offset) * 0.1);
      colors.push(tint.r, tint.g, tint.b, opacity * end);
      if (i === 0 || j === 0) continue;
      const a = i * count + j;
      indices.push(a - count - 1, a - 1, a, a - count - 1, a, a - count);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 4));
  geometry.setIndex(indices);
  return geometry;
}

function addNeonCrest(group, track, linearTarget) {
  const led = track(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  const glow = track(new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, fog: false,
    toneMapped: false, side: THREE.DoubleSide, forceSinglePass: true
  }));
  // In a linear render target the premultiplied halo also passes through
  // ACES and bloom. Match its output to the direct sRGB renderer.
  if (linearTarget) glow.color.setScalar(0.05);
  const edge = new THREE.Color(0.56, 0.93, 0.022);
  const core = new THREE.Color(2.55, 3.65, 0.52);
  const color = new THREE.Color();
  const point = (x, y) => new THREE.Vector3((x - 58) * 0.032, 1.252 + (21.5 - y) * 0.032, 0.125);
  const arch = (points, radius) => {
    const path = new THREE.CurvePath();
    for (let i = 0; i < points.length - 1; i += 3) {
      path.add(new THREE.CubicBezierCurve3(...points.slice(i, i + 4).map(p => point(...p))));
    }
    const segments = points.length * 7;
    const geo = track(new THREE.TubeGeometry(path, segments, radius, 12, false));
    const normals = geo.getAttribute("normal");
    const colors = new Float32Array(normals.count * 3);
    for (let i = 0; i < normals.count; i++) {
      const facing = Math.max(0, normals.getZ(i));
      color.copy(edge).lerp(core, facing ** 5).toArray(colors, i * 3);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    group.add(new THREE.Mesh(geo, led), new THREE.Mesh(track(glowRibbon(path, segments)), glow));
  };
  // Match the four strokes of the original masthead.
  arch([[4,20.5],[14,18.2],[26,14.2],[41,8.4],[53.5,3.6],[68.5,3.4],[81.5,9.8],[91.5,14.7],[102.5,16.4],[112,19.6]], 0.018);
  arch([[34,14.2],[47,8.4],[63,8.2],[76,14.2]], 0.013);
  arch([[16,21.5],[20.5,17.5],[27.5,17.5],[32,21.5]], 0.013);
  arch([[83,21.5],[87.5,17.5],[94.5,17.5],[99,21.5]], 0.013);
}

function addShadow(group, track, outlines, offsets) {
  const surface = document.createElement("canvas");
  surface.width = 1024;
  surface.height = 256;
  const ctx = surface.getContext("2d");
  if (!ctx) return;
  // Render the same counters and outlines into a single soft backplate shadow.
  const scale = surface.width / 6.8;
  ctx.translate(surface.width / 2, surface.height / 2);
  ctx.scale(scale, -scale);
  ctx.beginPath();
  outlines.forEach((shape, i) => {
    const { shape: outer, holes } = shape.extractPoints(20);
    for (const boundary of [outer, ...holes]) {
      for (const [j, { x, y }] of boundary.entries()) {
        const u = (x + SLANT * y + offsets[i] - MIDPOINT) * SCALE;
        const v = (y - 0.5) * SCALE;
        if (j === 0) ctx.moveTo(u, v);
        else ctx.lineTo(u, v);
      }
      ctx.closePath();
    }
  });
  ctx.shadowColor = "#000";
  ctx.shadowBlur = 21;
  ctx.shadowOffsetY = 8;
  ctx.fill("evenodd");
  const map = track(new THREE.CanvasTexture(surface));
  const material = track(new THREE.MeshBasicMaterial({
    color: 0x030508, transparent: true, opacity: 0.57, map, fog: false, depthWrite: false
  }));
  const shadow = new THREE.Mesh(track(new THREE.PlaneGeometry(6.8, 1.7)), material);
  shadow.position.set(0, BASE + SCALE * 0.5, -0.125);
  group.add(shadow);
}

export function createStudioSign(track, { linearTarget = false } = {}) {
  const group = new THREE.Group();
  group.name = "PROTO • Rent A Car";
  const face = track(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0.56, 0.575, 0.59), metalness: 1, roughness: 0.111,
    envMapIntensity: 0.235, fog: false
  }));
  face.envMapRotation.set(-0.012, -0.091, 0.06);
  const bevel = track(new THREE.MeshStandardMaterial({
    color: new THREE.Color(0.51, 0.53, 0.56), metalness: 1, roughness: 0.185,
    envMapIntensity: 0.45, fog: false
  }));
  const letters = [bowl(false), bowl(true), oval(), crossbar(), oval()];
  const x = [0, 1.27, 2.56, 3.93, 5.18];
  letters.forEach((outline, i) => {
    const geo = track(milledLetter(outline));
    geo.translate(x[i] - MIDPOINT, 0, 0);
    geo.scale(SCALE, SCALE, 1);
    geo.translate(0, BASE, -0.085);
    group.add(new THREE.Mesh(geo, [face, bevel]));
  });
  addNeonCrest(group, track, linearTarget);
  if (typeof document !== "undefined") addShadow(group, track, letters, x);
  const yaw = Math.atan2(5.2, 5.85);
  group.rotation.y = yaw - 0.07;
  group.position.set(-3.4 * Math.sin(yaw), 1.14, -3.4 * Math.cos(yaw));
  return group;
}
