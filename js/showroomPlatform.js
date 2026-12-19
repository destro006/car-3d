/**
 * Proto Rent A Car — Multi-Layered Concentric Automotive Showroom Platform
 *
 * Architectural layers (all flush around y = 0.000m tire contact datum):
 *  0. Reflective Obsidian Gallery Floor & Recessed Perimeter Ventilation Moat
 *     with 48 instanced radial anodized louver blades.
 *  1. Outer Beveled Brushed-Titanium Stadium Ring + Polished Aluminum Chamfers
 *     + 12 CNC-machined structural perimeter clamps (hydraulic scroll elevation).
 *  2. Independently Rotating Outer 24-Segment Volt-Lime LED Telemetry Ring
 *     with traveling sinusoidal light pulse & scroll-synchronized velocity.
 *  3. Smoked Tempered Glass Observation Annulus revealing an illuminated
 *     sub-floor mechanical chamber (24 radial titanium I-beam ribs, 36 heat-sink
 *     fins, and twin concentric optic-fiber power bus rings).
 *  4. Counter-Rotating 8-Sector 2x2 Twill Carbon-Fiber Carousel Ring with
 *     recessed radial ventilation channels, polished aluminum edge trims, and
 *     an inner 16-segment Volt-Lime LED ring.
 *  5. Central 2K Carbon-Fiber & Brushed-Titanium Vehicle Stage Core with
 *     precision-machined G82 M4 tire runway tracks and dual-layer contact shadows.
 *  6. Elegant Zeiss/Atelier Optical Holographic Contour Scan Ring driven by
 *     scroll velocity and chapter transitions.
 */

import * as THREE from "three";

/**
 * Generates a tileable 2x2 twill carbon-fiber PBR texture set (Albedo, Normal, Roughness).
 */
export function createCarbonFiberPBRTextures(maxAnisotropy = 8, isMobile = false) {
  const size = isMobile ? 256 : 512;
  const cell = size / 16; // 16x16 twill repeat inside tile, repeated 10x across surface -> effective >4K texel density!

  const colorCanvas = document.createElement("canvas");
  const normCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  colorCanvas.width = normCanvas.width = roughCanvas.width = size;
  colorCanvas.height = normCanvas.height = roughCanvas.height = size;

  const cCtx = colorCanvas.getContext("2d");
  const nCtx = normCanvas.getContext("2d");
  const rCtx = roughCanvas.getContext("2d");

  for (let gy = 0; gy < 16; gy++) {
    for (let gx = 0; gx < 16; gx++) {
      // 2x2 twill weave: warp over weft when ((gx + gy) % 4) < 2
      const isWarp = (gx + gy) % 4 < 2;
      const x0 = gx * cell;
      const y0 = gy * cell;

      // Subtle directional yarn highlight gradient
      const grad = isWarp
        ? cCtx.createLinearGradient(x0, y0, x0 + cell, y0)
        : cCtx.createLinearGradient(x0, y0, x0, y0 + cell);

      if (isWarp) {
        grad.addColorStop(0.0, "#101317");
        grad.addColorStop(0.5, "#252b33");
        grad.addColorStop(1.0, "#0e1115");
      } else {
        grad.addColorStop(0.0, "#0c0f12");
        grad.addColorStop(0.5, "#1b2027");
        grad.addColorStop(1.0, "#0b0d10");
      }
      cCtx.fillStyle = grad;
      cCtx.fillRect(x0, y0, cell, cell);

      // Micro-gap seam between fiber tows
      cCtx.fillStyle = "rgba(4, 5, 7, 0.72)";
      cCtx.fillRect(x0, y0, cell, 1.5);
      cCtx.fillRect(x0, y0, 1.5, cell);

      // Roughness variation between warp, weft, and resin interstitial seams
      rCtx.fillStyle = isWarp ? "rgb(64,64,64)" : "rgb(88,88,88)";
      rCtx.fillRect(x0, y0, cell, cell);
      rCtx.fillStyle = "rgb(140,140,140)";
      rCtx.fillRect(x0, y0, cell, 2);
      rCtx.fillRect(x0, y0, 2, cell);

      // Tangent-space normal crown across each fiber bundle
      const nGrad = isWarp
        ? nCtx.createLinearGradient(x0, y0, x0 + cell, y0)
        : nCtx.createLinearGradient(x0, y0, x0, y0 + cell);

      if (isWarp) {
        nGrad.addColorStop(0.0, "rgb(102, 128, 255)");
        nGrad.addColorStop(0.5, "rgb(128, 128, 255)");
        nGrad.addColorStop(1.0, "rgb(154, 128, 255)");
      } else {
        nGrad.addColorStop(0.0, "rgb(128, 102, 255)");
        nGrad.addColorStop(0.5, "rgb(128, 128, 255)");
        nGrad.addColorStop(1.0, "rgb(128, 154, 255)");
      }
      nCtx.fillStyle = nGrad;
      nCtx.fillRect(x0, y0, cell, cell);
    }
  }

  const configure = (canvas, isSRGB, repeat) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = maxAnisotropy;
    tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return tex;
  };

  return {
    map: configure(colorCanvas, true, 12),
    normalMap: configure(normCanvas, false, 12),
    roughnessMap: configure(roughCanvas, false, 12)
  };
}

/**
 * Generates a 2K radial brushed-titanium & CNC-calibrated degree Vernier PBR texture set.
 */
function createBrushedTitaniumTextures(maxAnisotropy = 8, isMobile = false) {
  const size = isMobile ? 1024 : 2048;
  const half = size * 0.5;

  const colorCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  colorCanvas.width = roughCanvas.width = size;
  colorCanvas.height = roughCanvas.height = size;

  const cCtx = colorCanvas.getContext("2d");
  const rCtx = roughCanvas.getContext("2d");

  cCtx.fillStyle = "#59626e";
  cCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = "rgb(66, 66, 66)";
  rCtx.fillRect(0, 0, size, size);

  // Concentric lathe-turned micro-brush rings
  const ringSteps = isMobile ? 220 : 420;
  for (let i = 12; i < ringSteps; i++) {
    const r = (i / ringSteps) * half * 0.98;
    const shade = 78 + ((i * 37) % 28);
    const alpha = 0.14 + ((i * 19) % 10) * 0.012;
    cCtx.strokeStyle = `rgba(${shade + 25}, ${shade + 32}, ${shade + 42}, ${alpha})`;
    cCtx.lineWidth = 1.2;
    cCtx.beginPath();
    cCtx.arc(half, half, r, 0, Math.PI * 2);
    cCtx.stroke();

    const rVal = 48 + ((i * 29) % 36);
    rCtx.strokeStyle = `rgba(${rVal}, ${rVal}, ${rVal}, 0.25)`;
    rCtx.lineWidth = 1.2;
    rCtx.beginPath();
    rCtx.arc(half, half, r, 0, Math.PI * 2);
    rCtx.stroke();
  }

  // Machined concentric panel seam grooves
  for (const seamFrac of [0.34, 0.52, 0.71, 0.88, 0.95]) {
    cCtx.strokeStyle = "rgba(14, 18, 24, 0.72)";
    cCtx.lineWidth = size * 0.0022;
    cCtx.beginPath();
    cCtx.arc(half, half, half * seamFrac, 0, Math.PI * 2);
    cCtx.stroke();
  }

  // Radial panel expansion joints & precision 5-degree CNC Vernier ticks
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const isMajor = deg % 45 === 0;
    const isMed = deg % 15 === 0;

    if (isMajor) {
      cCtx.strokeStyle = "rgba(15, 19, 24, 0.65)";
      cCtx.lineWidth = size * 0.0018;
      cCtx.beginPath();
      cCtx.moveTo(half + cos * half * 0.34, half + sin * half * 0.34);
      cCtx.lineTo(half + cos * half * 0.96, half + sin * half * 0.96);
      cCtx.stroke();
    }

    const rIn = half * (isMajor ? 0.885 : isMed ? 0.905 : 0.92);
    const rOut = half * 0.945;
    cCtx.strokeStyle = isMajor
      ? "rgba(216, 238, 94, 0.75)"
      : "rgba(210, 220, 232, 0.38)";
    cCtx.lineWidth = isMajor ? size * 0.0022 : size * 0.0011;
    cCtx.beginPath();
    cCtx.moveTo(half + cos * rIn, half + sin * rIn);
    cCtx.lineTo(half + cos * rOut, half + sin * rOut);
    cCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap, bumpMap: roughnessMap };
}

/**
 * Generates a realistic automotive chassis + 4-tire contact shadow AO map (1024x1024).
 */
function createVehicleContactShadowTexture() {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, size, size);

  // Soft outer ambient occlusion penumbra under the 4.79m x 1.98m M4 body
  ctx.save();
  ctx.translate(size * 0.5, size * 0.5);
  ctx.scale(1.0, 0.44);
  const bodyGrad = ctx.createRadialGradient(0, 0, size * 0.08, 0, 0, size * 0.47);
  bodyGrad.addColorStop(0.0, "rgba(0, 0, 0, 0.95)");
  bodyGrad.addColorStop(0.62, "rgba(0, 0, 0, 0.78)");
  bodyGrad.addColorStop(0.86, "rgba(0, 0, 0, 0.32)");
  bodyGrad.addColorStop(1.0, "rgba(0, 0, 0, 0.0)");
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.47, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Four dense Michelin tire contact-patch occlusion spots
  const tireSpots = [
    [0.77, 0.31],
    [0.77, 0.69],
    [0.25, 0.30],
    [0.25, 0.70]
  ];
  for (const [fx, fy] of tireSpots) {
    const tx = size * fx;
    const ty = size * fy;
    const tGrad = ctx.createRadialGradient(tx, ty, 2, tx, ty, size * 0.095);
    tGrad.addColorStop(0.0, "rgba(0, 0, 0, 0.98)");
    tGrad.addColorStop(0.55, "rgba(0, 0, 0, 0.68)");
    tGrad.addColorStop(1.0, "rgba(0, 0, 0, 0.0)");
    ctx.fillStyle = tGrad;
    ctx.fillRect(tx - size * 0.1, ty - size * 0.1, size * 0.2, size * 0.2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates subtle mottled roughness map for polished obsidian gallery floor reflections.
 */
function createShowroomFloorRoughnessTexture(maxAnisotropy = 4) {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "rgb(42, 42, 42)";
  ctx.fillRect(0, 0, size, size);

  // Subtle architectural troweled resin sheen variation
  for (let i = 0; i < 140; i++) {
    const x = ((i * 97) % 100) * 0.01 * size;
    const y = ((i * 53 + 17) % 100) * 0.01 * size;
    const r = 28 + (i % 5) * 18;
    const val = 28 + (i % 7) * 6;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, `rgba(${val}, ${val}, ${val}, 0.28)`);
    g.addColorStop(1, "rgba(42, 42, 42, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = maxAnisotropy;
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

/**
 * Generates radial infinity-cove alpha falloff so the outer showroom floor
 * melts seamlessly into the dark obsidian studio background without a hard horizon edge.
 */
function createShowroomFloorAlphaTexture() {
  const size = 512;
  const half = size * 0.5;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const grad = ctx.createRadialGradient(half, half, half * 0.22, half, half, half * 0.98);
  grad.addColorStop(0.0, "rgb(255, 255, 255)");
  grad.addColorStop(0.45, "rgb(235, 235, 235)");
  grad.addColorStop(0.78, "rgb(90, 90, 90)");
  grad.addColorStop(1.0, "rgb(0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

function mergeStaticGeometries(geometries, includeColors = false) {
  let totalVerts = 0;
  let totalIndices = 0;
  let hasUv = true;

  for (const g of geometries) {
    const pos = g.attributes.position;
    totalVerts += pos.count;
    totalIndices += g.index ? g.index.count : pos.count;
    if (!g.attributes.uv) hasUv = false;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = hasUv ? new Float32Array(totalVerts * 2) : null;
  const colors = includeColors ? new Float32Array(totalVerts * 3) : null;
  const indices =
    totalVerts > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);

  let vOffset = 0;
  let iOffset = 0;

  for (const g of geometries) {
    if (!g.attributes.normal) g.computeVertexNormals();
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const uv = g.attributes.uv;
    const col = g.attributes.color;
    const count = pos.count;

    for (let i = 0; i < count; i++) {
      const p3 = (vOffset + i) * 3;
      positions[p3] = pos.getX(i);
      positions[p3 + 1] = pos.getY(i);
      positions[p3 + 2] = pos.getZ(i);

      normals[p3] = norm.getX(i);
      normals[p3 + 1] = norm.getY(i);
      normals[p3 + 2] = norm.getZ(i);

      if (uvs && uv) {
        const p2 = (vOffset + i) * 2;
        uvs[p2] = uv.getX(i);
        uvs[p2 + 1] = uv.getY(i);
      }

      if (colors) {
        const p3c = (vOffset + i) * 3;
        colors[p3c] = col ? col.getX(i) : 1.0;
        colors[p3c + 1] = col ? col.getY(i) : 1.0;
        colors[p3c + 2] = col ? col.getZ(i) : 1.0;
      }
    }

    if (g.index) {
      const idx = g.index;
      for (let k = 0; k < idx.count; k++) {
        indices[iOffset + k] = idx.getX(k) + vOffset;
      }
      iOffset += idx.count;
    } else {
      for (let k = 0; k < count; k++) {
        indices[iOffset + k] = vOffset + k;
      }
      iOffset += count;
    }

    vOffset += count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  merged.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  if (uvs) merged.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  if (colors) merged.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  return merged;
}

export class ShowroomPlatform {
  constructor({ maxAnisotropy = 8, isMobile = false, isSoftwareGPU = false, trackResource }) {
    this.track = trackResource || ((r) => r);
    this.isMobile = isMobile;
    this.isSoftwareGPU = isSoftwareGPU;

    this.root = new THREE.Group();
    this.root.name = "ShowroomPlatformRoot";

    // Independently animated concentric groups
    this.outerStadiumGroup = new THREE.Group();
    this.outerLedRingGroup = new THREE.Group();
    this.glassChamberGroup = new THREE.Group();
    this.carbonCarouselGroup = new THREE.Group();
    this.innerLedRingGroup = new THREE.Group();
    this.centerCoreGroup = new THREE.Group();

    this.root.add(
      this.outerStadiumGroup,
      this.outerLedRingGroup,
      this.glassChamberGroup,
      this.carbonCarouselGroup,
      this.innerLedRingGroup,
      this.centerCoreGroup
    );

    this._pulseTime = 0;
    this._ringAAngle = 0;
    this._ringBAngle = 0;
    this._ringCAngle = 0;

    this._buildMaterials(maxAnisotropy);
    this._buildShowroomFloorAndMoat();
    this._buildOuterTitaniumStadium();
    this._buildSegmentedLedRings();
    this._buildSmokedGlassAndInternalTruss();
    this._buildCarbonCarouselRing();
    this._buildCenterVehicleCore();
  }

  _buildMaterials(maxAnisotropy) {
    const carbonTex = createCarbonFiberPBRTextures(maxAnisotropy, this.isMobile);
    this.track(carbonTex.map);
    this.track(carbonTex.normalMap);
    this.track(carbonTex.roughnessMap);

    const tiTex = createBrushedTitaniumTextures(maxAnisotropy, this.isMobile);
    this.track(tiTex.map);
    this.track(tiTex.roughnessMap);

    const floorRough = this.track(createShowroomFloorRoughnessTexture(maxAnisotropy));

    this.carbonTextures = carbonTex;

    // Fast single-lobe PBR MeshStandardMaterial for platform carbon panels
    this.matCarbonPanel = this.track(
      new THREE.MeshStandardMaterial({
        name: "PlatformCarbon2K",
        color: 0xffffff,
        map: carbonTex.map,
        normalMap: carbonTex.normalMap,
        normalScale: new THREE.Vector2(0.45, 0.45),
        roughnessMap: carbonTex.roughnessMap,
        roughness: 0.28,
        metalness: 0.26,
        envMapIntensity: 0.28
      })
    );

    this.matBrushedTitanium = this.track(
      new THREE.MeshStandardMaterial({
        name: "PlatformBrushedTitanium2K",
        color: 0xc2cbd6,
        map: tiTex.map,
        roughnessMap: tiTex.roughnessMap,
        bumpMap: tiTex.bumpMap,
        bumpScale: 0.004,
        metalness: 0.92,
        roughness: 0.26,
        envMapIntensity: 0.30
      })
    );

    this.matPolishedAluminum = this.track(
      new THREE.MeshStandardMaterial({
        name: "PlatformPolishedAluminum",
        color: 0xe8eef6,
        metalness: 0.98,
        roughness: 0.09,
        envMapIntensity: 0.34
      })
    );

    this.matDarkAnodized = this.track(
      new THREE.MeshStandardMaterial({
        name: "PlatformDarkAnodized",
        color: 0x10141a,
        metalness: 0.78,
        roughness: 0.38,
        envMapIntensity: 0.24
      })
    );

    this.matSmokedGlass = this.track(
      new THREE.MeshStandardMaterial({
        name: "PlatformSmokedGlass",
        color: 0x060b10,
        metalness: 0.24,
        roughness: 0.05,
        transparent: true,
        opacity: 0.64,
        envMapIntensity: 0.32,
        depthWrite: false
      })
    );

    this.matSubConduitGlow = this.track(
      new THREE.MeshStandardMaterial({
        name: "PlatformSubConduit",
        color: 0x93e8d8,
        emissive: new THREE.Color(0x88e560),
        emissiveIntensity: 0.20,
        metalness: 0.2,
        roughness: 0.25
      })
    );

    // Shared single-draw-call materials for merged 24-segment outer & 16-segment inner LED rings
    this.matOuterLedRing = this.track(
      new THREE.MeshStandardMaterial({
        name: "PlatformOuterLedRingMerged",
        color: 0xd8ee5e,
        emissive: new THREE.Color(0xc9e842),
        emissiveIntensity: 0.20,
        roughness: 0.18,
        metalness: 0.1,
        vertexColors: true
      })
    );

    this.matInnerLedRing = this.track(
      new THREE.MeshStandardMaterial({
        name: "PlatformInnerLedRingMerged",
        color: 0xd8ee5e,
        emissive: new THREE.Color(0xc9e842),
        emissiveIntensity: 0.20,
        roughness: 0.2,
        metalness: 0.1,
        vertexColors: true
      })
    );

    const floorAlpha = this.track(createShowroomFloorAlphaTexture());

    // Fast single-lobe PBR MeshStandardMaterial for gallery floor
    this.matShowroomFloor = this.track(
      new THREE.MeshStandardMaterial({
        name: "ShowroomPolishedFloor",
        color: 0x07090d,
        roughnessMap: floorRough,
        alphaMap: floorAlpha,
        transparent: true,
        depthWrite: false,
        roughness: 0.18,
        metalness: 0.2,
        envMapIntensity: 0.26
      })
    );
  }

  _buildShowroomFloorAndMoat() {
    const floorRadius = 18.0;
    const floorGeo = this.track(new THREE.RingGeometry(3.92, floorRadius, 80, 1));
    floorGeo.rotateX(-Math.PI / 2);
    const fPos = floorGeo.attributes.position;
    const fUv = new Float32Array(fPos.count * 2);
    for (let i = 0; i < fPos.count; i++) {
      fUv[i * 2] = 0.5 + fPos.getX(i) / (floorRadius * 2.0);
      fUv[i * 2 + 1] = 0.5 + fPos.getZ(i) / (floorRadius * 2.0);
    }
    floorGeo.setAttribute("uv", new THREE.BufferAttribute(fUv, 2));
    const floorMesh = new THREE.Mesh(floorGeo, this.matShowroomFloor);
    floorMesh.position.y = -0.11;
    floorMesh.receiveShadow = !this.isSoftwareGPU;
    this.root.add(floorMesh);

    const moatFloorGeo = this.track(new THREE.RingGeometry(3.35, 3.94, 72));
    moatFloorGeo.rotateX(-Math.PI / 2);
    const moatFloor = new THREE.Mesh(moatFloorGeo, this.matDarkAnodized);
    moatFloor.position.y = -0.175;
    this.root.add(moatFloor);

    const moatRimGeo = this.track(
      new THREE.CylinderGeometry(3.94, 3.92, 0.07, 72, 1, true)
    );
    const moatRim = new THREE.Mesh(moatRimGeo, this.matPolishedAluminum);
    moatRim.position.y = -0.14;
    this.root.add(moatRim);

    // 48 Radial Recessed Ventilation Louver Blades in 1 InstancedMesh
    const louverCount = 48;
    const louverGeo = this.track(new THREE.BoxGeometry(0.42, 0.012, 0.045));
    const louverInst = new THREE.InstancedMesh(
      louverGeo,
      this.matDarkAnodized,
      louverCount
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < louverCount; i++) {
      const a = (i / louverCount) * Math.PI * 2;
      const r = 3.66;
      dummy.position.set(Math.cos(a) * r, -0.125, Math.sin(a) * r);
      dummy.rotation.set(0.28, -a, 0);
      dummy.updateMatrix();
      louverInst.setMatrixAt(i, dummy.matrix);
    }
    louverInst.instanceMatrix.needsUpdate = true;
    this.root.add(louverInst);
  }

  _buildOuterTitaniumStadium() {
    const pts = [
      new THREE.Vector2(3.04, -0.16),
      new THREE.Vector2(3.04, -0.012),
      new THREE.Vector2(3.08, 0.002),
      new THREE.Vector2(3.38, 0.002),
      new THREE.Vector2(3.46, -0.025),
      new THREE.Vector2(3.54, -0.095),
      new THREE.Vector2(3.52, -0.16)
    ];
    const stadiumGeo = this.track(new THREE.LatheGeometry(pts, 84));
    const pos = stadiumGeo.attributes.position;
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uvs[i * 2] = 0.5 + pos.getX(i) / 7.2;
      uvs[i * 2 + 1] = 0.5 + pos.getZ(i) / 7.2;
    }
    stadiumGeo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));

    const stadiumMesh = new THREE.Mesh(stadiumGeo, this.matBrushedTitanium);
    stadiumMesh.receiveShadow = !this.isSoftwareGPU;
    this.outerStadiumGroup.add(stadiumMesh);

    // Merged Inner & Outer Polished Aluminum Chamfer Trims (1 draw call)
    const innerTrimGeo = new THREE.TorusGeometry(3.06, 0.011, 10, 84);
    innerTrimGeo.rotateX(Math.PI / 2);
    innerTrimGeo.translate(0, 0.002, 0);

    const outerTrimGeo = new THREE.TorusGeometry(3.39, 0.009, 10, 84);
    outerTrimGeo.rotateX(Math.PI / 2);

    const mergedTrimsGeo = this.track(mergeStaticGeometries([innerTrimGeo, outerTrimGeo]));
    this.outerStadiumGroup.add(new THREE.Mesh(mergedTrimsGeo, this.matPolishedAluminum));

    // 12 CNC Structural Clamping Lugs (1 InstancedMesh)
    const lugCount = 12;
    const lugGeo = this.track(new THREE.BoxGeometry(0.18, 0.024, 0.11));
    const lugInst = new THREE.InstancedMesh(
      lugGeo,
      this.matPolishedAluminum,
      lugCount
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < lugCount; i++) {
      const a = (i / lugCount) * Math.PI * 2;
      const r = 3.24;
      dummy.position.set(Math.cos(a) * r, 0.006, Math.sin(a) * r);
      dummy.rotation.set(0, -a, 0);
      dummy.updateMatrix();
      lugInst.setMatrixAt(i, dummy.matrix);
    }
    lugInst.instanceMatrix.needsUpdate = true;
    this.outerStadiumGroup.add(lugInst);
  }

  _buildSegmentedLedRings() {
    // Outer 24-segment Volt-Lime LED Ring merged into 1 single BufferGeometry + 1 Material
    const outerSegs = 24;
    const arcSpan = (Math.PI * 2) / outerSegs;
    const activeArc = arcSpan * 0.76;
    const outerGeos = [];

    for (let i = 0; i < outerSegs; i++) {
      const startAngle = i * arcSpan;
      const segGeo = new THREE.RingGeometry(2.975, 3.022, 6, 1, startAngle, activeArc);
      segGeo.rotateX(-Math.PI / 2);

      const wave = 0.72 + 0.28 * Math.sin((i / outerSegs) * Math.PI * 4.0);
      const count = segGeo.attributes.position.count;
      const colArr = new Float32Array(count * 3);
      for (let v = 0; v < count; v++) {
        colArr[v * 3] = wave;
        colArr[v * 3 + 1] = wave;
        colArr[v * 3 + 2] = wave;
      }
      segGeo.setAttribute("color", new THREE.BufferAttribute(colArr, 3));
      outerGeos.push(segGeo);
    }

    const outerMergedGeo = this.track(mergeStaticGeometries(outerGeos, true));
    const outerLedMesh = new THREE.Mesh(outerMergedGeo, this.matOuterLedRing);
    outerLedMesh.position.y = -0.001;
    this.outerLedRingGroup.add(outerLedMesh);

    // Inner 16-segment Volt-Lime LED Ring merged into 1 single BufferGeometry + 1 Material
    const innerSegs = 16;
    const inArcSpan = (Math.PI * 2) / innerSegs;
    const inActiveArc = inArcSpan * 0.72;
    const innerGeos = [];

    for (let i = 0; i < innerSegs; i++) {
      const startAngle = i * inArcSpan;
      const segGeo = new THREE.RingGeometry(1.678, 1.712, 6, 1, startAngle, inActiveArc);
      segGeo.rotateX(-Math.PI / 2);

      const wave = 0.74 + 0.26 * Math.cos((i / innerSegs) * Math.PI * 4.0);
      const count = segGeo.attributes.position.count;
      const colArr = new Float32Array(count * 3);
      for (let v = 0; v < count; v++) {
        colArr[v * 3] = wave;
        colArr[v * 3 + 1] = wave;
        colArr[v * 3 + 2] = wave;
      }
      segGeo.setAttribute("color", new THREE.BufferAttribute(colArr, 3));
      innerGeos.push(segGeo);
    }

    const innerMergedGeo = this.track(mergeStaticGeometries(innerGeos, true));
    const innerLedMesh = new THREE.Mesh(innerMergedGeo, this.matInnerLedRing);
    innerLedMesh.position.y = 0.001;
    this.innerLedRingGroup.add(innerLedMesh);
  }

  _buildSmokedGlassAndInternalTruss() {
    const chamberBasinGeo = this.track(new THREE.RingGeometry(2.2, 2.98, 64));
    chamberBasinGeo.rotateX(-Math.PI / 2);
    const chamberBasin = new THREE.Mesh(chamberBasinGeo, this.matDarkAnodized);
    chamberBasin.position.y = -0.115;
    this.glassChamberGroup.add(chamberBasin);

    // 24 Internal Radial Titanium I-Beam Ribs (1 InstancedMesh)
    const ribCount = 24;
    const ribGeo = this.track(new THREE.BoxGeometry(0.72, 0.075, 0.026));
    const ribInst = new THREE.InstancedMesh(
      ribGeo,
      this.matBrushedTitanium,
      ribCount
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < ribCount; i++) {
      const a = (i / ribCount) * Math.PI * 2;
      const r = 2.59;
      dummy.position.set(Math.cos(a) * r, -0.062, Math.sin(a) * r);
      dummy.rotation.set(0, -a, 0);
      dummy.updateMatrix();
      ribInst.setMatrixAt(i, dummy.matrix);
    }
    ribInst.instanceMatrix.needsUpdate = true;
    this.glassChamberGroup.add(ribInst);

    // 36 Internal Micro Heat-Sink Cooling Modules (1 InstancedMesh)
    const finCount = 36;
    const finGeo = this.track(new THREE.BoxGeometry(0.14, 0.045, 0.065));
    const finInst = new THREE.InstancedMesh(
      finGeo,
      this.matPolishedAluminum,
      finCount
    );
    for (let i = 0; i < finCount; i++) {
      const a = ((i + 0.5) / finCount) * Math.PI * 2;
      const r = 2.41;
      dummy.position.set(Math.cos(a) * r, -0.082, Math.sin(a) * r);
      dummy.rotation.set(0, -a, 0);
      dummy.updateMatrix();
      finInst.setMatrixAt(i, dummy.matrix);
    }
    finInst.instanceMatrix.needsUpdate = true;
    this.glassChamberGroup.add(finInst);

    // Twin Illuminated Sub-Surface Power Conduits merged into 1 draw call
    const condGeos = [2.52, 2.78].map((conduitR) => {
      const g = new THREE.TorusGeometry(conduitR, 0.011, 8, 72);
      g.rotateX(Math.PI / 2);
      return g;
    });
    const mergedCondGeo = this.track(mergeStaticGeometries(condGeos));
    const condMesh = new THREE.Mesh(mergedCondGeo, this.matSubConduitGlow);
    condMesh.position.y = -0.052;
    this.glassChamberGroup.add(condMesh);

    // Flush Smoked Tempered Glass Top Window
    const glassGeo = this.track(new THREE.RingGeometry(2.23, 2.965, 72));
    glassGeo.rotateX(-Math.PI / 2);
    const glassMesh = new THREE.Mesh(glassGeo, this.matSmokedGlass);
    glassMesh.position.y = -0.003;
    this.glassChamberGroup.add(glassMesh);

    // Polished Aluminum Retaining Bezels merged into 1 draw call
    const bezGeos = [2.225, 2.968].map((bezelR) => {
      const g = new THREE.TorusGeometry(bezelR, 0.008, 8, 72);
      g.rotateX(Math.PI / 2);
      return g;
    });
    const mergedBezGeo = this.track(mergeStaticGeometries(bezGeos));
    const bezMesh = new THREE.Mesh(mergedBezGeo, this.matPolishedAluminum);
    bezMesh.position.y = -0.001;
    this.glassChamberGroup.add(bezMesh);
  }

  _buildCarbonCarouselRing() {
    // 8-Sector 2x2 Twill Carbon-Fiber Counter-Rotating Ring merged into 1 single BufferGeometry
    const sectors = 8;
    const sectorSpan = (Math.PI * 2) / sectors;
    const panelArc = sectorSpan * 0.91;

    const subRingGeo = this.track(new THREE.CylinderGeometry(2.21, 2.21, 0.05, 64));
    const subRing = new THREE.Mesh(subRingGeo, this.matDarkAnodized);
    subRing.position.y = -0.032;
    this.carbonCarouselGroup.add(subRing);

    const panelGeos = [];
    const barGeos = [];
    const mat4 = new THREE.Matrix4();
    const rotY = new THREE.Matrix4();

    for (let i = 0; i < sectors; i++) {
      const start = i * sectorSpan + sectorSpan * 0.045;
      const panelGeo = new THREE.RingGeometry(1.73, 2.205, 12, 1, start, panelArc);
      panelGeo.rotateX(-Math.PI / 2);
      panelGeos.push(panelGeo);

      const barAngle = i * sectorSpan;
      const barGeo = new THREE.BoxGeometry(0.47, 0.012, 0.016);
      rotY.makeRotationY(-barAngle);
      mat4.makeTranslation(
        Math.cos(barAngle) * 1.968,
        -0.002,
        Math.sin(barAngle) * 1.968
      ).multiply(rotY);
      barGeo.applyMatrix4(mat4);
      barGeos.push(barGeo);
    }

    const mergedPanelsGeo = this.track(mergeStaticGeometries(panelGeos));
    const panelsMesh = new THREE.Mesh(mergedPanelsGeo, this.matCarbonPanel);
    panelsMesh.position.y = -0.001;
    panelsMesh.receiveShadow = !this.isSoftwareGPU;
    this.carbonCarouselGroup.add(panelsMesh);

    const mergedBarsGeo = this.track(mergeStaticGeometries(barGeos));
    this.carbonCarouselGroup.add(new THREE.Mesh(mergedBarsGeo, this.matPolishedAluminum));
  }

  _buildCenterVehicleCore() {
    const coreDiscGeo = this.track(new THREE.CircleGeometry(1.56, 64));
    coreDiscGeo.rotateX(-Math.PI / 2);
    const coreDisc = new THREE.Mesh(coreDiscGeo, this.matCarbonPanel);
    coreDisc.position.y = -0.0005;
    coreDisc.receiveShadow = !this.isSoftwareGPU;
    this.centerCoreGroup.add(coreDisc);

    // Merge titanium outer collar + twin M4 tire runway pads into 1 single draw call
    const collarGeo = new THREE.RingGeometry(1.555, 1.675, 64);
    collarGeo.rotateX(-Math.PI / 2);

    const padL = new THREE.PlaneGeometry(2.75, 0.36);
    padL.rotateX(-Math.PI / 2);
    padL.translate(0.1, 0.0004, -0.79);

    const padR = new THREE.PlaneGeometry(2.75, 0.36);
    padR.rotateX(-Math.PI / 2);
    padR.translate(0.1, 0.0004, 0.79);

    const mergedTitaniumCore = this.track(mergeStaticGeometries([collarGeo, padL, padR]));
    const tiCoreMesh = new THREE.Mesh(mergedTitaniumCore, this.matBrushedTitanium);
    tiCoreMesh.receiveShadow = !this.isSoftwareGPU;
    this.centerCoreGroup.add(tiCoreMesh);

    const seamGeo = this.track(new THREE.TorusGeometry(1.558, 0.007, 8, 64));
    seamGeo.rotateX(Math.PI / 2);
    const seam = new THREE.Mesh(seamGeo, this.matPolishedAluminum);
    seam.position.y = 0.0005;
    this.centerCoreGroup.add(seam);

    // Realistic Dual-Layer G82 M4 Chassis + 4-Tire Contact Shadow Plane
    const shadowTex = this.track(createVehicleContactShadowTexture());
    const shadowGeo = this.track(new THREE.PlaneGeometry(5.15, 2.48));
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = this.track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.92,
        depthWrite: false
      })
    );
    this.contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadow.position.set(0.06, 0.002, 0.0);
    this.contactShadow.renderOrder = 1;
    this.centerCoreGroup.add(this.contactShadow);
  }

  update(dtFrame, smoothScroll, scrollDelta, headlightsOn = true) {
    const absVel = Math.abs(scrollDelta);
    if (absVel > 0.00002) {
      this._pulseTime += dtFrame;
    }

    // 1. Controlled differential rotation of concentric rings synced to scroll timeline
    this._ringAAngle = smoothScroll * Math.PI * 1.55 + this._pulseTime * 0.06;
    this._ringBAngle = -smoothScroll * Math.PI * 2.1 - this._pulseTime * 0.04;
    this._ringCAngle = smoothScroll * Math.PI * 1.85 + this._pulseTime * 0.075;

    this.outerLedRingGroup.rotation.y = this._ringAAngle;
    this.carbonCarouselGroup.rotation.y = this._ringBAngle;
    this.innerLedRingGroup.rotation.y = this._ringCAngle;
    this.outerStadiumGroup.rotation.y = smoothScroll * 0.42;

    // 2. Subtle precision hydraulic vertical movements across scroll chapters
    const chapterWave = Math.sin(smoothScroll * Math.PI * 2.0);
    this.outerStadiumGroup.position.y = chapterWave * 0.016;
    this.outerLedRingGroup.position.y = chapterWave * 0.016;
    this.carbonCarouselGroup.position.y = -chapterWave * 0.009;
    this.innerLedRingGroup.position.y = -chapterWave * 0.009;

    // 3. Keep floor LED rings at 0.20 (below bloom threshold)
    this.matOuterLedRing.emissiveIntensity = headlightsOn ? 0.20 : 0.08;
    this.matInnerLedRing.emissiveIntensity = headlightsOn ? 0.20 : 0.08;
    this.matSubConduitGlow.emissiveIntensity = headlightsOn ? 0.20 : 0.08;

    return absVel > 0.0001;
  }
}
