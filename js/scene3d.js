// BMW M4 showroom, shared by the public site and visual editor.
import { createStudioSign } from "./studioSign.js";
import { lightStudioSign } from "./signLighting.js";
import { createSignOrbit } from "./signOrbit.js";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { PAINT_PRESETS } from "./fleetData.js";
import { ShowroomPlatform } from "./showroomPlatform.js";

// Real-world BMW G82 M4 Competition overall length in meters
const BMW_M4_LENGTH_METERS = 4.794;

// Dependency-free 360° Free Orbit spherical bounds
const ORBIT_MIN_POLAR = 0.15;
const ORBIT_MAX_POLAR = 1.35;
const ORBIT_MIN_RADIUS = 3.4;
const ORBIT_MAX_RADIUS = 8.0;

// 4-chapter scroll camera choreography calibrated to remaining rental sections
const KEYFRAMES_DESKTOP = [
  {
    p: 0.0,
    chapter: "01 · M4 COMPETITION ATELIER",
    lens: "35mm · 3/4 ÖN AÇI",
    cam: [5.2, 1.64, 5.85],
    look: [0, 0.70, 0],
    fov: 34,
    carYaw: -0.04,
    steer: -0.16,
    keyColor: 0xf7f9ff,
    keyIntensity: 1.10,
    rimColor: 0x88a0bf,
    rimIntensity: 0.90,
    neonIntensity: 0.12,
    tailGlow: 1.8
  },
  {
    p: 0.34,
    chapter: "02 · GÜVENCE & HİZMET",
    lens: "65mm · DETAY & GÜVEN",
    cam: [2.35, 0.72, 2.85],
    look: [0.95, 0.44, 0.45],
    fov: 30,
    carYaw: 0.06,
    steer: 0.22,
    keyColor: 0xf7f9ff,
    keyIntensity: 1.10,
    rimColor: 0x88a0bf,
    rimIntensity: 0.90,
    neonIntensity: 0.12,
    tailGlow: 1.8
  },
  {
    p: 0.68,
    chapter: "03 · TÜRKİYE ROTALARI",
    lens: "35mm · ARKA 3/4",
    cam: [-4.25, 1.34, 3.05],
    look: [0.18, 0.64, 0.0],
    fov: 36,
    carYaw: 0.34,
    steer: -0.12,
    keyColor: 0xf7f9ff,
    keyIntensity: 1.10,
    rimColor: 0x88a0bf,
    rimIntensity: 0.90,
    neonIntensity: 0.12,
    tailGlow: 2.1
  },
  {
    p: 1.0,
    chapter: "04 · SEÇKİN FİLO",
    lens: "40mm · GALERİ BAKIŞI",
    cam: [5.05, 2.55, 4.9],
    look: [0.0, 0.42, 0.0],
    fov: 38,
    carYaw: -0.48,
    steer: -0.1,
    keyColor: 0xf7f9ff,
    keyIntensity: 1.10,
    rimColor: 0x88a0bf,
    rimIntensity: 0.90,
    neonIntensity: 0.12,
    tailGlow: 1.8
  }
];

const KEYFRAMES_MOBILE = [
  {
    p: 0.0,
    chapter: "01 · M4 COMPETITION ATELIER",
    lens: "35mm · 3/4 ÖN AÇI",
    cam: [5.2, 1.64, 5.85],
    look: [0, 0.70, 0],
    fov: 34,
    carYaw: -0.04,
    steer: -0.15,
    keyColor: 0xf7f9ff,
    keyIntensity: 1.10,
    rimColor: 0x88a0bf,
    rimIntensity: 0.90,
    neonIntensity: 0.12,
    tailGlow: 1.8
  },
  {
    p: 0.34,
    chapter: "02 · GÜVENCE & HİZMET",
    lens: "65mm · DETAY & GÜVEN",
    cam: [2.45, 0.82, 3.05],
    look: [1.1, 0.28, 0.55],
    fov: 34,
    carYaw: 0.08,
    steer: 0.22,
    keyColor: 0xf7f9ff,
    keyIntensity: 1.10,
    rimColor: 0x88a0bf,
    rimIntensity: 0.90,
    neonIntensity: 0.12,
    tailGlow: 1.8
  },
  {
    p: 0.68,
    chapter: "03 · TÜRKİYE ROTALARI",
    lens: "35mm · ARKA 3/4",
    cam: [-4.65, 1.56, 3.42],
    look: [0.0, 0.42, 0.0],
    fov: 40,
    carYaw: 0.32,
    steer: -0.1,
    keyColor: 0xf7f9ff,
    keyIntensity: 1.10,
    rimColor: 0x88a0bf,
    rimIntensity: 0.90,
    neonIntensity: 0.12,
    tailGlow: 2.1
  },
  {
    p: 1.0,
    chapter: "04 · SEÇKİN FİLO",
    lens: "40mm · GALERİ BAKIŞI",
    cam: [5.35, 2.82, 5.25],
    look: [0.0, 0.38, 0.0],
    fov: 42,
    carYaw: -0.48,
    steer: -0.08,
    keyColor: 0xf7f9ff,
    keyIntensity: 1.10,
    rimColor: 0x88a0bf,
    rimIntensity: 0.90,
    neonIntensity: 0.12,
    tailGlow: 1.8
  }
];

function smoothstep01(t) {
  const c = t < 0 ? 0 : t > 1 ? 1 : t;
  return c * c * (3 - 2 * c);
}

function shouldUseMobileAssetProfile() {
  const narrowViewport = window.innerWidth <= 820;
  const mobileUA = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");
  const lowMem = typeof navigator.deviceMemory === "number" && navigator.deviceMemory <= 4;
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  return narrowViewport || mobileUA || lowMem || saveData;
}

/**
 * Splits a merged 4-wheel Mesh (whose `matrixWorld` is already in normalized
 * BMW M4 meter coordinates: +X front, +Y up, +Z right) into 4 per-quadrant
 * full-precision Float32 BufferGeometries (handling KHR_mesh_quantization Int16
 * attributes cleanly without truncation):
 *   0: Front-Left  (x > 0.1,  z < 0)
 *   1: Front-Right (x > 0.1,  z >= 0)
 *   2: Rear-Left   (x <= 0.1, z < 0)
 *   3: Rear-Right  (x <= 0.1, z >= 0)
 */
function splitMeshByWheelQuadrant(mesh) {
  const geo = mesh.geometry;
  const posAttr = geo.attributes.position;
  const normAttr = geo.attributes.normal;
  const uvAttr = geo.attributes.uv;
  const indexAttr = geo.index;
  const matWorld = mesh.matrixWorld;
  const normalMat = new THREE.Matrix3().getNormalMatrix(matWorld);

  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const vn = new THREE.Vector3();

  const triCount = indexAttr ? indexAttr.count / 3 : posAttr.count / 3;
  const triBuckets = [[], [], [], []];

  for (let t = 0; t < triCount; t++) {
    const i0 = indexAttr ? indexAttr.getX(t * 3) : t * 3;
    const i1 = indexAttr ? indexAttr.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = indexAttr ? indexAttr.getX(t * 3 + 2) : t * 3 + 2;

    v0.fromBufferAttribute(posAttr, i0).applyMatrix4(matWorld);
    v1.fromBufferAttribute(posAttr, i1).applyMatrix4(matWorld);
    v2.fromBufferAttribute(posAttr, i2).applyMatrix4(matWorld);

    const cx = (v0.x + v1.x + v2.x) / 3;
    const cz = (v0.z + v1.z + v2.z) / 3;

    const q = (cx > 0.1 ? 0 : 2) + (cz >= 0.0 ? 1 : 0);
    triBuckets[q].push(i0, i1, i2);
  }

  return triBuckets.map((indices) => {
    if (indices.length === 0) return null;
    const remap = new Map();
    const newIndices = [];
    const newPos = [];
    const newNorm = [];
    const newUv = [];

    for (let k = 0; k < indices.length; k++) {
      const oldIdx = indices[k];
      let mapped = remap.get(oldIdx);
      if (mapped === undefined) {
        mapped = newPos.length / 3;
        remap.set(oldIdx, mapped);

        v0.fromBufferAttribute(posAttr, oldIdx).applyMatrix4(matWorld);
        newPos.push(v0.x, v0.y, v0.z);

        if (normAttr) {
          vn.fromBufferAttribute(normAttr, oldIdx).applyMatrix3(normalMat).normalize();
          newNorm.push(vn.x, vn.y, vn.z);
        }
        if (uvAttr) {
          newUv.push(uvAttr.getX(oldIdx), uvAttr.getY(oldIdx));
        }
      }
      newIndices.push(mapped);
    }

    const subGeo = new THREE.BufferGeometry();
    subGeo.setAttribute("position", new THREE.Float32BufferAttribute(newPos, 3));
    if (newNorm.length > 0) {
      subGeo.setAttribute("normal", new THREE.Float32BufferAttribute(newNorm, 3));
    }
    if (newUv.length > 0) {
      subGeo.setAttribute("uv", new THREE.Float32BufferAttribute(newUv, 2));
    }
    subGeo.setIndex(newIndices);
    if (newNorm.length === 0) {
      subGeo.computeVertexNormals();
    }
    subGeo.computeBoundingBox();
    return subGeo;
  });
}

export class ProtoStudioScene {
  constructor({
    canvas,
    onChapterChange,
    onLoadProgress,
    onLoadComplete,
    onLoadError
  }) {
    this.canvas = canvas;
    this.stageEl = canvas?.parentElement || canvas;
    this.onChapterChange = onChapterChange;
    this.onLoadProgress = onLoadProgress;
    this.onLoadComplete = onLoadComplete;
    this.onLoadError = onLoadError;
    this.heroFrame = document.getElementById("studio-frame");
    this._orbitMix = 0;

    this.disposed = false;
    this.isReady = false;
    this.stageVisible = true;
    this._vehicleRevealFactor = 0.0;
    this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.isMobileProfile = shouldUseMobileAssetProfile();

    // Scroll, pointer & adaptive FPS state
    this.targetScroll = 0;
    this.smoothScroll = 0;
    this.prevSmoothScroll = 0;
    this.wheelSpinAngle = 0;
    this.pointerX = 0;
    this.pointerY = 0;
    this.smoothPointerX = 0;
    this.smoothPointerY = 0;
    this.headlightsEnabled = true;
    this.activeChapterLabel = "";
    this._isAnimating = false;
    this._rafId = 0;

    // Dependency-free 360° Free Orbit
    this.freeOrbitActive = false;
    this._orbitCenter = new THREE.Vector3(0, 0.48, 0);
    this._orbitAzimuth = 0.85;
    this._orbitTargetAzimuth = 0.85;
    this._orbitPolar = 1.12;
    this._orbitTargetPolar = 1.12;
    this._orbitRadius = 5.6;
    this._orbitTargetRadius = 5.6;
    this._orbitPointers = new Map();
    this._lastPinchDist = 0;
    this._lastOrbitSoftwareWake = 0;
    // Adaptive resolution governor for consistent 60 FPS
    this._fpsSampleCount = 0;
    this._fpsAccumSec = 0;
    this._qualityScale = 1.0;

    // Pre-allocated scratch math objects (zero per-frame heap allocations)
    this._camTarget = new THREE.Vector3(5.2, 1.64, 5.85);
    this._camCurrent = new THREE.Vector3(5.2, 1.64, 5.85);
    this._lookTarget = new THREE.Vector3(0, 0.70, 0);
    this._lookCurrent = new THREE.Vector3(0, 0.70, 0);
    this._colorA = new THREE.Color();
    this._colorB = new THREE.Color();
    this._targetPaintColor = new THREE.Color(PAINT_PRESETS.matteBlack.hex);
    this._targetMetalness = PAINT_PRESETS.matteBlack.metalness;
    this._targetRoughness = PAINT_PRESETS.matteBlack.roughness;
    this._targetClearcoat = PAINT_PRESETS.matteBlack.clearcoat;
    this._targetClearcoatRoughness = PAINT_PRESETS.matteBlack.clearcoatRoughness;
    this._targetEnvMapIntensity = PAINT_PRESETS.matteBlack.envMapIntensity;

    this._disposables = new Set();
    this.bodyPaintMaterials = [];
    this.headlampLedMaterials = [];
    this.taillightMaterials = [];
    this.wheelCorners = [];

    this._initRendererAndScene();
    this._initShowroomLighting();
    this._measureFrame();
    this.camera.fov = this._heroFov;
    this._initPlatform();
    this._initPostProcessing();
    this.sign = createStudioSign(this._track, { linearTarget: this.useComposer });
    this.scene.add(this.sign);
    this.signOrbit = createSignOrbit(canvas, this.sign);
    this._bindEvents();
    this._sizeObserver = new ResizeObserver(() => {
      this._measureFrame();
      this._wake(1);
    });
    if (this.heroFrame) this._sizeObserver.observe(this.heroFrame);

    // The poster covers the stage until both the car and lighting are ready.
    this.camera.lookAt(this._lookCurrent);
    this.camera.updateProjectionMatrix();

    // Non-blocking background preload of studio_small_02_1k HDRI + BMW M4 Competition GLB
    this._loadEssentialAssets();
  }

  _detectSoftwareWebGL(gl) {
    try {
      const baseRenderer = String(gl.getParameter(gl.RENDERER) || "");
      if (/SwiftShader|llvmpipe|Software|Basic Render/i.test(baseRenderer)) {
        return true;
      }
      const dbg = gl.getExtension("WEBGL_debug_renderer_info");
      if (dbg) {
        const rendererStr = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "");
        if (/SwiftShader|llvmpipe|Software|Microsoft Basic Render|Subzero/i.test(rendererStr)) {
          return true;
        }
      }
    } catch (_) {
      // Ignore extension errors
    }
    return false;
  }

  _getOptimalPixelRatio() {
    if (this.isSoftwareGPU) return Math.min(1, 1600 / window.innerWidth);
    const cap = this.isMobileProfile ? 1.25 : 1.35;
    return Math.min(window.devicePixelRatio || 1, cap) * this._qualityScale;
  }

  _track = (resource) => {
    if (resource) {
      this._disposables.add(resource);
    }
    return resource;
  };

  _initRendererAndScene() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });

    const gl = this.renderer.getContext();
    this.isSoftwareGPU = this._detectSoftwareWebGL(gl);
    this.maxAnisotropy = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);

    this.renderer.setPixelRatio(this._getOptimalPixelRatio());
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.84;
    this.renderer.shadowMap.enabled = !this.isSoftwareGPU;
    this.renderer.shadowMap.autoUpdate = false;
    if (!this.isSoftwareGPU) {
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
      this.renderer.shadowMap.needsUpdate = true;
    }

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x07090d, 0.042);

    this.camera = new THREE.PerspectiveCamera(
      34,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      65
    );
    this.camera.position.copy(this._camCurrent);

    this.stageRoot = new THREE.Group();
    this.vehicleRig = new THREE.Group();
    this.stageRoot.add(this.vehicleRig);
    this.scene.add(this.stageRoot);
  }

  _initShowroomLighting() {
    // Soft ambient studio base fill complementing studio_small_02 HDRI
    this.hemiLight = new THREE.HemisphereLight(0xe4eeff, 0x0b0f15, 0.42);
    this.scene.add(this.hemiLight);

    // Primary overhead studio softbox key light
    this.keyLight = new THREE.DirectionalLight(0xf7f9ff, 1.10);
    this.keyLight.position.set(5.4, 7.2, 4.6);
    if (!this.isSoftwareGPU) {
      this.keyLight.castShadow = true;
      const mapRes = this.isMobileProfile ? 1024 : 2048;
      this.keyLight.shadow.mapSize.set(mapRes, mapRes);
      this.keyLight.shadow.camera.near = 1.5;
      this.keyLight.shadow.camera.far = 18.0;
      const d = 3.8;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.0004;
      this.keyLight.shadow.normalBias = 0.015;
    }
    this.scene.add(this.keyLight);

    // Sculpting rear-quarter rim light (neutral silver-blue 0x88a0bf)
    this.rimLight = new THREE.DirectionalLight(0x88a0bf, 0.90);
    this.rimLight.position.set(-5.6, 3.4, -4.4);
    this.scene.add(this.rimLight);

    // Subtle side fill lights
    this.neonSideLightR = new THREE.PointLight(0x88a0bf, 0.12, 7.5, 1.7);
    this.neonSideLightR.position.set(0.6, 0.34, 2.85);
    this.stageRoot.add(this.neonSideLightR);

    this.neonSideLightL = new THREE.PointLight(0x88a0bf, 0.12, 7.5, 1.7);
    this.neonSideLightL.position.set(-0.6, 0.42, -2.85);
    this.stageRoot.add(this.neonSideLightL);

    // Dedicated caliper & forged 826M spoke fill light for macro clarity
    this.wheelFillLight = new THREE.PointLight(0xf0f6ff, 1.75, 7.0, 1.6);
    this.wheelFillLight.position.set(1.85, 0.62, 2.55);
    this.scene.add(this.wheelFillLight);

    // Projected BMW Laserlight floor beam pool
    this.headlampPool = new THREE.SpotLight(0xdcf0ff, 2.8, 9.5, Math.PI / 5, 0.68, 1.5);
    this.headlampPool.position.set(2.28, 0.62, 0.0);
    this.headlampPool.target.position.set(5.8, -0.06, 0.0);
    this.vehicleRig.add(this.headlampPool);
    this.vehicleRig.add(this.headlampPool.target);
  }

  _initPlatform() {
    this.platform = new ShowroomPlatform({
      maxAnisotropy: this.maxAnisotropy,
      isMobile: this.isMobileProfile,
      isSoftwareGPU: this.isSoftwareGPU,
      trackResource: this._track
    });
    this.stageRoot.add(this.platform.root);
  }

  _initPostProcessing() {
    this.useComposer = !this.isSoftwareGPU;
    if (!this.useComposer) {
      this.composer = null;
      return;
    }

    const pr = this._getOptimalPixelRatio();
    const w = Math.max(Math.floor(window.innerWidth * pr), 1);
    const h = Math.max(Math.floor(window.innerHeight * pr), 1);

    const rt = new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      samples: this.isMobileProfile ? 0 : 2
    });
    this._composerRT = rt;

    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(window.innerWidth, window.innerHeight);

    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);

    // Half-resolution selective high-threshold HDR bloom
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(
        Math.max(1, Math.floor(window.innerWidth * 0.5)),
        Math.max(1, Math.floor(window.innerHeight * 0.5))
      ),
      0.05,
      0.14,
      1.42
    );
    this.composer.addPass(this.bloomPass);

    const outputPass = new OutputPass();
    this.composer.addPass(outputPass);
  }

  _emitProgress(percent, stageText) {
    if (this.onLoadProgress) {
      this.onLoadProgress(Math.min(100, Math.max(0, Math.round(percent))), stageText);
    }
  }

  async _loadEssentialAssets() {
    // Use compact 1K Poly Haven HDRI (1.70 MB) on both desktop and mobile profiles
    const hdriUrl = "./assets/hdri/studio_small_02_1k.hdr";

    const primaryModelUrl = this.isMobileProfile
      ? "./assets/models/bmw-m4.web.glb"
      : "./assets/models/bmw-m4.optimized.glb";

    const fallbackModelUrl = "./assets/models/bmw-m4.web.glb";

    let hdriPct = 0;
    let glbPct = 0;
    const reportCombined = (label) => {
      // Weight: 8% Meshopt/Platform setup + 18% 1K HDRI + 74% BMW M4 Competition GLB
      const total = 8 + hdriPct * 0.18 + glbPct * 0.74;
      this._emitProgress(total, label);
    };

    try {
      this._emitProgress(4, "Meshopt Çözücü Hazırlanıyor...");
      await MeshoptDecoder.ready;
      if (this.disposed) return;
      this._emitProgress(8, "Studio 1K HDRI Kalibre Ediliyor...");

      const rgbeLoader = new HDRLoader();
      const gltfLoader = new GLTFLoader();
      gltfLoader.setMeshoptDecoder(MeshoptDecoder);

      // Load 1K HDRI and BMW M4 GLB concurrently with real byte-level XHR progress
      const hdriPromise = new Promise((resolve, reject) => {
        rgbeLoader.load(
          hdriUrl,
          (hdrTex) => {
            hdriPct = 100;
            reportCombined("BMW M4 Competition PBR Dokuları İşleniyor...");
            resolve(hdrTex);
          },
          (xhr) => {
            if (xhr.lengthComputable && xhr.total > 0) {
              hdriPct = (xhr.loaded / xhr.total) * 100;
              reportCombined("Studio HDRI Işıklandırma Yükleniyor...");
            }
          },
          reject
        );
      });

      const loadGlbWithUrl = (url) =>
        new Promise((resolve, reject) => {
          gltfLoader.load(
            url,
            (gltf) => {
              glbPct = 100;
              reportCombined("BMW M4 Competition Sahneye Yerleştiriliyor...");
              resolve(gltf);
            },
            (xhr) => {
              if (xhr.lengthComputable && xhr.total > 0) {
                glbPct = (xhr.loaded / xhr.total) * 100;
                const mbLoaded = (xhr.loaded / 1048576).toFixed(1);
                const mbTotal = (xhr.total / 1048576).toFixed(1);
                reportCombined(`BMW M4 Competition Yükleniyor (${mbLoaded} / ${mbTotal} MB)`);
              }
            },
            reject
          );
        });

      const [hdrTexture, gltf] = await Promise.all([
        hdriPromise,
        loadGlbWithUrl(primaryModelUrl).catch((err) => {
          if (primaryModelUrl !== fallbackModelUrl) {
            console.warn("[ProtoStudioScene] Retrying with bmw-m4.web.glb:", err);
            return loadGlbWithUrl(fallbackModelUrl);
          }
          throw err;
        })
      ]);

      if (this.disposed) {
        hdrTexture.dispose();
        return;
      }

      // Generate prefiltered PMREM environment map from studio_small_02_1k.hdr
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      try {
        pmrem.compileEquirectangularShader();
        this._envRT = pmrem.fromEquirectangular(hdrTexture);
        this.scene.environment = this._envRT.texture;
        lightStudioSign(this.sign, pmrem, this._track);
      } finally {
        hdrTexture.dispose();
        pmrem.dispose();
      }

      this._emitProgress(96, "Otomotiv Clearcoat & Karbon Fiber Gölgelendiriciler Derleniyor...");
      this._setupBmwM4Model(gltf.scene);

      // Compile shaders without blocking GPU readback stalls
      if (typeof this.renderer.compileAsync === "function") {
        await this.renderer.compileAsync(this.scene, this.camera);
      } else {
        this.renderer.compile(this.scene, this.camera);
      }

      if (!this.isSoftwareGPU) {
        this.renderer.shadowMap.needsUpdate = true;
      }

      // Soft studio & HDRI lighting reveal once the M4 enters the stage
      this.isReady = true;
      this._vehicleRevealFactor = this.isSoftwareGPU || this.reducedMotion ? 1.0 : 0.12;
      this.scene.environmentIntensity = 0.12 + 0.26 * this._vehicleRevealFactor;

      if (this.stageVisible) {
        this._renderSingleFrame(performance.now());
        if (!this.isSoftwareGPU) {
          this._wake(4);
        }
      }
      this._emitProgress(100, "Showroom Hazır");

      if (this.onLoadComplete) {
        this.onLoadComplete({
          modelVariant: this.isMobileProfile ? "bmw-m4.web.glb" : "bmw-m4.optimized.glb",
          hdriVariant: "studio_small_02_1k.hdr"
        });
      }
    } catch (err) {
      console.error("[ProtoStudioScene] Critical 3D asset load error:", err);
      if (this.onLoadError) {
        this.onLoadError(err);
      }
    }
  }

  /**
   * Normalizes the BMW M4 Competition G82 assembly to exact real-world meter scale
   * (+X forward, +Y up, yMin = 0.000m on platform), preserves original WebP PBR
   * textures while applying realistic automotive clearcoat/carbon/glass/chrome/rubber
   * materials, and splits the 4 merged wheels/tires/calipers into independent
   * spinning & steering axle assemblies.
   */
  _setupBmwM4Model(rawScene) {
    rawScene.updateMatrixWorld(true);
    const rawBox = new THREE.Box3().setFromObject(rawScene);
    const rawSize = rawBox.getSize(new THREE.Vector3());
    const rawCenter = rawBox.getCenter(new THREE.Vector3());

    // Raw BMW M4 faces +Z with length rawSize.z (~19.794); normalize to 4.794 meters
    const longestHoriz = Math.max(rawSize.x, rawSize.z, 0.001);
    const normScale = BMW_M4_LENGTH_METERS / longestHoriz;

    // Wrapper holding static chassis, cabin, trim, lights & grille meshes
    const m4BodyWrapper = new THREE.Group();
    m4BodyWrapper.name = "BMW_M4_Competition_G82";

    const alignGroup = new THREE.Group();
    alignGroup.rotation.y = Math.PI / 2;
    alignGroup.scale.setScalar(normScale);

    const offsetGroup = new THREE.Group();
    offsetGroup.position.set(-rawCenter.x, -rawBox.min.y, -rawCenter.z);

    offsetGroup.add(rawScene);
    alignGroup.add(offsetGroup);
    m4BodyWrapper.add(alignGroup);
    this.vehicleRig.add(m4BodyWrapper);

    // Material caches so shared materials aren't duplicated redundantly
    const upgradedMatCache = new Map();
    const preset = PAINT_PRESETS.matteBlack;
    const carbonTex = this.platform.carbonTextures;

    let mergedRimsMesh = null;
    let mergedTiresMesh = null;
    let mergedCalipersMesh = null;

    rawScene.traverse((child) => {
      if (!child.isMesh) return;
      this._track(child.geometry);

      const srcMats = Array.isArray(child.material) ? child.material : [child.material];
      for (const sm of srcMats) {
        if (!sm) continue;
        for (const mapKey of ["map", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "emissiveMap"]) {
          if (sm[mapKey]) {
            sm[mapKey].anisotropy = this.maxAnisotropy;
            this._track(sm[mapKey]);
          }
        }
      }

      if (child.name === "Object_33") mergedRimsMesh = child;
      if (child.name === "Object_34") mergedTiresMesh = child;
      if (child.name === "Object_32") mergedCalipersMesh = child;

      const upgradedList = srcMats.map((srcMat) =>
        this._upgradeAutomotiveMaterial(srcMat, child.name, preset, carbonTex, upgradedMatCache)
      );

      child.material = Array.isArray(child.material) ? upgradedList : upgradedList[0];

      if (!child.geometry.attributes.normal) {
        child.geometry.computeVertexNormals();
      }

      if (!this.isSoftwareGPU) {
        const matName = srcMats[0]?.name || "";
        const vtxCount = child.geometry.attributes.position?.count || 0;
        const isInteriorOrSmall =
          matName === "Meshesheadlight51Mtl" ||
          matName === "Meshesled111Mtl" ||
          matName === "Meshesredlight1Mtl" ||
          matName === "Mesheslogo11Mtl" ||
          matName.includes("interior") ||
          matName.includes("dash") ||
          vtxCount < 220;
        child.castShadow = !isInteriorOrSmall;
        child.receiveShadow = !isInteriorOrSmall;
      }
    });

    // Isolate stageRoot & vehicleRig rotations to identity so mesh.matrixWorld is in pure
    // unrotated normalized BMW M4 meter space (+X front, +Y up, +Z right) regardless of t=0 carYaw
    const savedStageYaw = this.stageRoot.rotation.y;
    const savedRigPitch = this.vehicleRig.rotation.z;
    this.stageRoot.rotation.set(0, 0, 0);
    this.vehicleRig.rotation.set(0, 0, 0);
    this.stageRoot.updateMatrixWorld(true);

    this._splitAndRigM4Wheels({
      rimsMesh: mergedRimsMesh,
      tiresMesh: mergedTiresMesh,
      calipersMesh: mergedCalipersMesh
    });

    this.stageRoot.rotation.y = savedStageYaw;
    this.vehicleRig.rotation.z = savedRigPitch;
    this.stageRoot.updateMatrixWorld(true);
  }

  _upgradeAutomotiveMaterial(srcMat, meshName, paintPreset, carbonTex, cache) {
    if (!srcMat) return srcMat;
    const matName = srcMat.name || "";
    const cacheKey = `${matName}::${meshName === "Object_30" ? "bumper" : "std"}`;
    if (cache.has(cacheKey)) {
      return cache.get(cacheKey);
    }

    let resultMat;

    if (
      matName === "Mesheszx1Mtl" ||
      matName === "Meshesbody151Mtl" ||
      matName === "Mesheslivery1Mtl" ||
      meshName === "Object_30"
    ) {
      const keepBakedBodyAO = matName === "Meshesbody151Mtl" ? srcMat.map : null;
      resultMat = this._track(
        new THREE.MeshPhysicalMaterial({
          name: matName || "M4_BodyPaint",
          color: new THREE.Color(paintPreset.hex),
          map: keepBakedBodyAO,
          normalMap: srcMat.normalMap || null,
          aoMap: srcMat.aoMap || null,
          metalness: paintPreset.metalness,
          roughness: paintPreset.roughness,
          clearcoat: paintPreset.clearcoat,
          clearcoatRoughness: paintPreset.clearcoatRoughness,
          ior: 1.52,
          reflectivity: 0.92,
          envMapIntensity: paintPreset.envMapIntensity,
          side: srcMat.side
        })
      );
      this.bodyPaintMaterials.push(resultMat);
    } else if (matName === "Meshespiggrill1Mtl") {
      resultMat = this._track(
        new THREE.MeshPhysicalMaterial({
          name: matName,
          color: 0xffffff,
          map: srcMat.map || carbonTex.map,
          normalMap: srcMat.normalMap || carbonTex.normalMap,
          normalScale: new THREE.Vector2(0.24, 0.24),
          roughnessMap: carbonTex.roughnessMap,
          metalness: 0.24,
          roughness: 0.26,
          clearcoat: 0.86,
          clearcoatRoughness: 0.09,
          envMapIntensity: 1.32,
          side: srcMat.side
        })
      );
    } else if (matName === "Mesheswindows1Mtl") {
      const hasCabinInterior = !this.isMobileProfile;
      resultMat = this._track(
        new THREE.MeshPhysicalMaterial({
          name: matName,
          color: 0x070d14,
          metalness: 0.34,
          roughness: 0.055,
          clearcoat: 1.0,
          clearcoatRoughness: 0.025,
          ior: 1.52,
          transparent: hasCabinInterior,
          opacity: hasCabinInterior ? 0.78 : 1.0,
          depthWrite: true,
          envMapIntensity: 0.48,
          side: srcMat.side
        })
      );
    } else if (matName === "Meshesheadlight51Mtl") {
      resultMat = this._track(
        new THREE.MeshPhysicalMaterial({
          name: matName,
          color: 0xdcecff,
          metalness: 0.06,
          roughness: 0.03,
          clearcoat: 1.0,
          clearcoatRoughness: 0.02,
          ior: 1.5,
          transparent: true,
          opacity: 0.25,
          depthWrite: false,
          envMapIntensity: 0.52,
          side: srcMat.side
        })
      );
    } else if (matName === "Meshesled111Mtl") {
      resultMat = this._track(
        new THREE.MeshStandardMaterial({
          name: matName,
          color: 0xffffff,
          map: srcMat.map,
          emissive: new THREE.Color(0xdcf0ff),
          emissiveMap: srcMat.map || null,
          emissiveIntensity: 2.35,
          roughness: 0.12,
          metalness: 0.1,
          side: srcMat.side
        })
      );
      this.headlampLedMaterials.push(resultMat);
    } else if (matName === "Meshesredlight1Mtl") {
      resultMat = this._track(
        new THREE.MeshPhysicalMaterial({
          name: matName,
          color: 0xff161e,
          emissive: new THREE.Color(0xff0f18),
          emissiveIntensity: 2.1,
          roughness: 0.1,
          metalness: 0.08,
          clearcoat: 0.9,
          side: srcMat.side
        })
      );
      this.taillightMaterials.push(resultMat);
    } else if (matName === "Mesheschrome51Mtl" || matName === "Mesheswhite41Mtl") {
      resultMat = this._track(
        new THREE.MeshStandardMaterial({
          name: matName,
          color: 0xe8eef7,
          metalness: 0.97,
          roughness: 0.08,
          envMapIntensity: 0.50,
          side: srcMat.side
        })
      );
    } else if (matName === "Meshespillars1Mtl") {
      resultMat = this._track(
        new THREE.MeshPhysicalMaterial({
          name: matName,
          color: 0x06080b,
          metalness: 0.32,
          roughness: 0.075,
          clearcoat: 1.0,
          clearcoatRoughness: 0.03,
          envMapIntensity: 0.44,
          side: srcMat.side
        })
      );
    } else if (matName === "Meshesblack161Mtl") {
      resultMat = this._track(
        new THREE.MeshPhysicalMaterial({
          name: matName,
          color: 0x12151a,
          metalness: 0.25,
          roughness: 0.38,
          clearcoat: 0.22,
          envMapIntensity: 0.40,
          side: srcMat.side
        })
      );
    } else if (matName === "Meshesm8rim1Mtl") {
      resultMat = this._track(
        new THREE.MeshPhysicalMaterial({
          name: matName,
          color: srcMat.map ? 0xffffff : 0xc4ccd6,
          map: srcMat.map || null,
          normalMap: srcMat.normalMap || null,
          metalness: 0.89,
          roughness: 0.21,
          clearcoat: 0.55,
          clearcoatRoughness: 0.14,
          envMapIntensity: 0.44,
          side: srcMat.side
        })
      );
    } else if (matName === "Meshesm8rim0011Mtl") {
      resultMat = this._track(
        new THREE.MeshStandardMaterial({
          name: matName,
          color: srcMat.map ? 0x3b3e44 : 0x181a1e,
          map: srcMat.map || null,
          normalMap: srcMat.normalMap || null,
          roughness: 0.85,
          metalness: 0.05,
          envMapIntensity: 0.42,
          side: srcMat.side
        })
      );
    } else if (matName === "Caliper1Mtl") {
      resultMat = this._track(
        new THREE.MeshPhysicalMaterial({
          name: matName,
          color: 0xd8ee5e,
          metalness: 0.42,
          roughness: 0.18,
          clearcoat: 0.94,
          clearcoatRoughness: 0.06,
          envMapIntensity: 1.35,
          side: srcMat.side
        })
      );
    } else {
      const cloned = this._track(srcMat.clone());
      if (matName === "Mesheslogo11Mtl") {
        cloned.roughness = 0.18;
        cloned.metalness = 0.28;
        cloned.envMapIntensity = 1.3;
      } else if (matName.includes("interior") || matName.includes("dash")) {
        cloned.roughness = 0.72;
        cloned.metalness = 0.08;
        cloned.envMapIntensity = 0.65;
      }
      resultMat = cloned;
    }

    cache.set(cacheKey, resultMat);
    return resultMat;
  }

  _splitAndRigM4Wheels({ rimsMesh, tiresMesh, calipersMesh }) {
    if (!rimsMesh || !tiresMesh) return;

    const rimQuads = splitMeshByWheelQuadrant(rimsMesh);
    const tireQuads = splitMeshByWheelQuadrant(tiresMesh);
    const calQuads = calipersMesh ? splitMeshByWheelQuadrant(calipersMesh) : [null, null, null, null];

    // Hide merged originals now that individual 4-corner Float32 wheel rigs take over
    rimsMesh.visible = false;
    tiresMesh.visible = false;
    if (calipersMesh) calipersMesh.visible = false;

    this.wheelCorners = [];
    const castShadow = !this.isSoftwareGPU;

    for (let q = 0; q < 4; q++) {
      const rGeo = rimQuads[q];
      const tGeo = tireQuads[q];
      if (!rGeo || !tGeo) continue;

      const axleCenter = tGeo.boundingBox.getCenter(new THREE.Vector3());
      const isFront = axleCenter.x > 0;

      rGeo.translate(-axleCenter.x, -axleCenter.y, -axleCenter.z);
      tGeo.translate(-axleCenter.x, -axleCenter.y, -axleCenter.z);
      this._track(rGeo);
      this._track(tGeo);

      const steerPivot = new THREE.Group();
      steerPivot.name = `M4_WheelSteer_Q${q}`;
      steerPivot.position.copy(axleCenter);

      const spinPivot = new THREE.Group();
      spinPivot.name = `M4_WheelSpin_Q${q}`;
      steerPivot.add(spinPivot);

      const rimPart = new THREE.Mesh(rGeo, rimsMesh.material);
      rimPart.castShadow = castShadow;
      rimPart.receiveShadow = castShadow;

      const tirePart = new THREE.Mesh(tGeo, tiresMesh.material);
      tirePart.castShadow = castShadow;
      tirePart.receiveShadow = castShadow;

      spinPivot.add(rimPart, tirePart);

      const cGeo = calQuads[q];
      if (cGeo && calipersMesh) {
        cGeo.translate(-axleCenter.x, -axleCenter.y, -axleCenter.z);
        this._track(cGeo);
        const calPart = new THREE.Mesh(cGeo, calipersMesh.material);
        calPart.castShadow = false;
        calPart.receiveShadow = false;
        steerPivot.add(calPart);
      }

      this.vehicleRig.add(steerPivot);
      this.wheelCorners.push({ steerPivot, spinPivot, isFront });
    }
  }

  setPaintFinish(presetKey) {
    const preset = PAINT_PRESETS[presetKey] || PAINT_PRESETS.matteBlack;
    this._targetPaintColor.set(preset.hex);
    this._targetMetalness = preset.metalness;
    this._targetRoughness = preset.roughness;
    this._targetClearcoat = preset.clearcoat;
    this._targetClearcoatRoughness = preset.clearcoatRoughness;
    this._targetEnvMapIntensity = preset.envMapIntensity;
    this._wake(this.isSoftwareGPU ? 1 : 4);
  }

  setStageVisible(visible) {
    const next = Boolean(visible);
    if (next === this.stageVisible) return;
    this.stageVisible = next;
    if (!next) {
      this.signOrbit.hide();
      clearTimeout(this._softwareScrollTimer);
      if (this._isAnimating) {
        cancelAnimationFrame(this._rafId);
        this._isAnimating = false;
      }
      this._pendingFrames = 0;
    } else {
      this._wake(this.isSoftwareGPU ? 1 : 3);
    }
  }

  setHeadlights(enabled) {
    this.headlightsEnabled = Boolean(enabled);
    for (const m of this.headlampLedMaterials) {
      m.emissiveIntensity = this.headlightsEnabled ? 2.35 : 0.12;
    }
    this.headlampPool.intensity = this.headlightsEnabled ? 2.8 : 0.0;
    this._wake(this.isSoftwareGPU ? 1 : 2);
  }

  setFreeOrbitMode(enabled) {
    const next = Boolean(enabled);
    if (next === this.freeOrbitActive) return;

    if (next) {
      const dx = this._camCurrent.x - this._orbitCenter.x;
      const dy = this._camCurrent.y - this._orbitCenter.y;
      const dz = this._camCurrent.z - this._orbitCenter.z;
      const rawR = Math.max(Math.hypot(dx, dy, dz), 0.001);
      const cosP = THREE.MathUtils.clamp(dy / rawR, -1, 1);
      const rawPolar = Math.acos(cosP);
      const azimuth = Math.atan2(dx, dz);

      this._orbitRadius = THREE.MathUtils.clamp(rawR, ORBIT_MIN_RADIUS, ORBIT_MAX_RADIUS);
      this._orbitTargetRadius = this._orbitRadius;
      this._orbitPolar = THREE.MathUtils.clamp(rawPolar, ORBIT_MIN_POLAR, ORBIT_MAX_POLAR);
      this._orbitTargetPolar = this._orbitPolar;
      this._orbitAzimuth = azimuth;
      this._orbitTargetAzimuth = azimuth;

      this.freeOrbitActive = true;
      this.activeChapterLabel = "360° · SERBEST İNCELEME";
      if (this.onChapterChange) {
        this.onChapterChange("360° · SERBEST İNCELEME", "SÜRÜKLE · TEKERLEK ZOOM");
      }
      this._wake(this.isSoftwareGPU ? 1 : 4);
    } else {
      this.freeOrbitActive = false;
      this._orbitPointers.clear();
      this._lastPinchDist = 0;
      this.stageEl?.classList.remove("is-dragging");
      this.activeChapterLabel = "";
      this._sampleKeyframes(this.smoothScroll);
      this._wake(this.isSoftwareGPU ? 1 : 6);
    }
  }

  getOrbitTelemetry() {
    return {
      active: this.freeOrbitActive,
      azimuth: this._orbitAzimuth,
      polar: this._orbitPolar,
      radius: this._orbitRadius
    };
  }

  setScrollProgress(progress01) {
    const clamped = progress01 < 0 ? 0 : progress01 > 1 ? 1 : progress01;
    if (Math.abs(clamped - this.targetScroll) <= 0.00001) return;
    this.targetScroll = clamped;

    if (!this.stageVisible) {
      this._sampleKeyframes(clamped);
      return;
    }

    if (this.isSoftwareGPU) {
      this._sampleKeyframes(clamped);
      clearTimeout(this._softwareScrollTimer);
      this._softwareScrollTimer = setTimeout(() => {
        this._wake(1);
      }, 90);
      return;
    }
    this._wake(2);
  }

  _wake(frames = 2) {
    if (this.disposed || !this.stageVisible || !this.isReady) return;
    this._pendingFrames = Math.max(this._pendingFrames || 0, frames);
    if (!this._isAnimating) {
      this._isAnimating = true;
      this._lastTime = performance.now();
      this._rafId = requestAnimationFrame(this._animate);
    }
  }

  _sampleKeyframes(p) {
    const frames = window.innerWidth <= 720 ? KEYFRAMES_MOBILE : KEYFRAMES_DESKTOP;
    let idx = 0;
    for (let i = 0; i < frames.length - 1; i++) {
      if (p >= frames[i].p) {
        idx = i;
      }
    }
    const a = frames[idx];
    const b = frames[Math.min(idx + 1, frames.length - 1)];
    const span = Math.max(b.p - a.p, 0.0001);
    const t = smoothstep01((p - a.p) / span);
    const activeFrame = t < 0.5 ? a : b;

    if (!this.freeOrbitActive && activeFrame.chapter !== this.activeChapterLabel) {
      this.activeChapterLabel = activeFrame.chapter;
      if (this.onChapterChange) {
        this.onChapterChange(activeFrame.chapter, activeFrame.lens);
      }
    }

    return { a, b, t };
  }

  _renderSingleFrame(now) {
    const rawElapsed = (now - (this._lastTime || now)) * 0.001;
    const dt = Math.min(Math.max(rawElapsed, 0.001), 0.05);
    this._lastTime = now;

    if (this.isReady && !this.isSoftwareGPU && rawElapsed > 0) {
      this._fpsSampleCount++;
      this._fpsAccumSec += rawElapsed;
      if (this._fpsSampleCount >= 45) {
        const avgFps = this._fpsSampleCount / Math.max(this._fpsAccumSec, 0.001);
        if (avgFps < 42 && this._qualityScale > 0.72) {
          this._qualityScale = Math.max(0.7, this._qualityScale - 0.15);
          this._onResize();
        }
        this._fpsSampleCount = 0;
        this._fpsAccumSec = 0;
      }
    }

    // Soft studio & HDRI lighting transition once BMW M4 Competition GLB enters the stage
    if (this.isReady && this._vehicleRevealFactor < 0.999) {
      if (this.isSoftwareGPU || this.reducedMotion) {
        this._vehicleRevealFactor = 1.0;
      } else {
        const revealDamp = 1.0 - Math.exp(-3.4 * dt);
        this._vehicleRevealFactor += (1.0 - this._vehicleRevealFactor) * revealDamp;
        if (this._vehicleRevealFactor > 0.995) this._vehicleRevealFactor = 1.0;
      }
      if (this.scene.environment) {
        this.scene.environmentIntensity = 0.12 + 0.26 * this._vehicleRevealFactor;
      }
    }

    const damp = this.reducedMotion || this.isSoftwareGPU
      ? 1.0
      : 1.0 - Math.exp(-6.8 * dt);

    if (Math.abs(this.targetScroll - this.smoothScroll) <= 0.0002) {
      this.smoothScroll = this.targetScroll;
    } else {
      this.smoothScroll += (this.targetScroll - this.smoothScroll) * damp;
    }

    if (Math.abs(this.pointerX - this.smoothPointerX) <= 0.0012) {
      this.smoothPointerX = this.pointerX;
    } else {
      this.smoothPointerX += (this.pointerX - this.smoothPointerX) * damp;
    }

    if (Math.abs(this.pointerY - this.smoothPointerY) <= 0.0012) {
      this.smoothPointerY = this.pointerY;
    } else {
      this.smoothPointerY += (this.pointerY - this.smoothPointerY) * damp;
    }

    const scrollDelta = this.smoothScroll - this.prevSmoothScroll;
    this.prevSmoothScroll = this.smoothScroll;

    let maxPaintErr = 0;
    for (let i = 0; i < this.bodyPaintMaterials.length; i++) {
      const mat = this.bodyPaintMaterials[i];
      if (damp >= 0.999) {
        mat.color.copy(this._targetPaintColor);
        mat.metalness = this._targetMetalness;
        mat.roughness = this._targetRoughness;
        mat.clearcoat = this._targetClearcoat;
        mat.clearcoatRoughness = this._targetClearcoatRoughness;
        mat.envMapIntensity = this._targetEnvMapIntensity;
      } else {
        mat.color.lerp(this._targetPaintColor, damp);
        mat.metalness += (this._targetMetalness - mat.metalness) * damp;
        mat.roughness += (this._targetRoughness - mat.roughness) * damp;
        mat.clearcoat += (this._targetClearcoat - mat.clearcoat) * damp;
        mat.clearcoatRoughness += (this._targetClearcoatRoughness - mat.clearcoatRoughness) * damp;
        mat.envMapIntensity += (this._targetEnvMapIntensity - mat.envMapIntensity) * damp;
      }

      const err =
        Math.abs(mat.color.r - this._targetPaintColor.r) +
        Math.abs(mat.color.g - this._targetPaintColor.g) +
        Math.abs(mat.color.b - this._targetPaintColor.b) +
        Math.abs(mat.metalness - this._targetMetalness) +
        Math.abs(mat.roughness - this._targetRoughness) +
        Math.abs(mat.clearcoat - this._targetClearcoat) +
        Math.abs(mat.clearcoatRoughness - this._targetClearcoatRoughness) +
        Math.abs(mat.envMapIntensity - this._targetEnvMapIntensity);

      if (err <= 0.0018) {
        mat.color.copy(this._targetPaintColor);
        mat.metalness = this._targetMetalness;
        mat.roughness = this._targetRoughness;
        mat.clearcoat = this._targetClearcoat;
        mat.clearcoatRoughness = this._targetClearcoatRoughness;
        mat.envMapIntensity = this._targetEnvMapIntensity;
      } else if (err > maxPaintErr) {
        maxPaintErr = err;
      }
    }
    this._lastPaintErr = maxPaintErr;

    const { a, b, t } = this._sampleKeyframes(this.smoothScroll);

    if (this.freeOrbitActive) {
      const orbitDamp = this.reducedMotion || this.isSoftwareGPU
        ? 1.0
        : 1.0 - Math.exp(-9.5 * dt);

      if (Math.abs(this._orbitTargetAzimuth - this._orbitAzimuth) <= 0.0004) {
        this._orbitAzimuth = this._orbitTargetAzimuth;
      } else {
        this._orbitAzimuth += (this._orbitTargetAzimuth - this._orbitAzimuth) * orbitDamp;
      }

      if (Math.abs(this._orbitTargetPolar - this._orbitPolar) <= 0.0004) {
        this._orbitPolar = this._orbitTargetPolar;
      } else {
        this._orbitPolar = THREE.MathUtils.clamp(
          this._orbitPolar + (this._orbitTargetPolar - this._orbitPolar) * orbitDamp,
          ORBIT_MIN_POLAR,
          ORBIT_MAX_POLAR
        );
      }

      if (Math.abs(this._orbitTargetRadius - this._orbitRadius) <= 0.0008) {
        this._orbitRadius = this._orbitTargetRadius;
      } else {
        this._orbitRadius = THREE.MathUtils.clamp(
          this._orbitRadius + (this._orbitTargetRadius - this._orbitRadius) * orbitDamp,
          ORBIT_MIN_RADIUS,
          ORBIT_MAX_RADIUS
        );
      }

      const sinP = Math.sin(this._orbitPolar);
      const cosP = Math.cos(this._orbitPolar);
      this._camTarget.set(
        this._orbitCenter.x + this._orbitRadius * sinP * Math.sin(this._orbitAzimuth),
        this._orbitCenter.y + this._orbitRadius * cosP,
        this._orbitCenter.z + this._orbitRadius * sinP * Math.cos(this._orbitAzimuth)
      );
      this._lookTarget.copy(this._orbitCenter);

      if (orbitDamp >= 0.999 || this._camCurrent.distanceToSquared(this._camTarget) <= 0.000004) {
        this._camCurrent.copy(this._camTarget);
      } else {
        this._camCurrent.lerp(this._camTarget, orbitDamp);
      }

      if (orbitDamp >= 0.999 || this._lookCurrent.distanceToSquared(this._lookTarget) <= 0.000004) {
        this._lookCurrent.copy(this._lookTarget);
      } else {
        this._lookCurrent.lerp(this._lookTarget, orbitDamp);
      }
    } else {
      const parallaxX = this.reducedMotion || this.isSoftwareGPU ? 0 : this.smoothPointerX * 0.16;
      const parallaxY = this.reducedMotion || this.isSoftwareGPU ? 0 : this.smoothPointerY * 0.09;

      this._camTarget.set(
        THREE.MathUtils.lerp(a.cam[0], b.cam[0], t) + parallaxX,
        THREE.MathUtils.lerp(a.cam[1], b.cam[1], t) + parallaxY,
        THREE.MathUtils.lerp(a.cam[2], b.cam[2], t)
      );
      this._lookTarget.set(
        THREE.MathUtils.lerp(a.look[0], b.look[0], t),
        THREE.MathUtils.lerp(a.look[1], b.look[1], t),
        THREE.MathUtils.lerp(a.look[2], b.look[2], t)
      );

      if (damp >= 0.999 || this._camCurrent.distanceToSquared(this._camTarget) <= 0.000004) {
        this._camCurrent.copy(this._camTarget);
      } else {
        this._camCurrent.lerp(this._camTarget, damp);
      }

      if (damp >= 0.999 || this._lookCurrent.distanceToSquared(this._lookTarget) <= 0.000004) {
        this._lookCurrent.copy(this._lookTarget);
      } else {
        this._lookCurrent.lerp(this._lookTarget, damp);
      }
    }

    this.camera.position.copy(this._camCurrent);
    this.camera.lookAt(this._lookCurrent);

    const orbitTarget = this.freeOrbitActive ? 1 : 0;
    this._orbitMix = THREE.MathUtils.lerp(this._orbitMix, orbitTarget, damp);
    if (Math.abs(orbitTarget - this._orbitMix) < 0.001) this._orbitMix = orbitTarget;
    const heroMix = (1 - this._orbitMix) * (1 - smoothstep01(this.smoothScroll / 0.34));
    const w = window.innerWidth;
    const h = Math.max(window.innerHeight, 1);
    const detailMix = (1 - this._orbitMix) * (1 - smoothstep01(Math.abs(this.smoothScroll - 0.34) / 0.29));
    const detailLift = w <= 820 ? Math.max(0, h / 2 - 118) * detailMix : 0;
    this.camera.setViewOffset(w, h, this._offsetX * heroMix, this._offsetY * heroMix + detailLift, w, h);
    this.sign.visible = heroMix > 0.54;
    this.sign.position.y = 1.14 + (1 - heroMix) * 4.5;
    const orbitFov = Math.max(35, THREE.MathUtils.radToDeg(2 * Math.atan(0.39 * h / w)));
    const baseFov = THREE.MathUtils.lerp(a.fov, b.fov, t);
    const targetFov = this.freeOrbitActive ? orbitFov :
      THREE.MathUtils.lerp(baseFov, this._heroFov, heroMix);
    if (Math.abs(this.camera.fov - targetFov) <= 0.01 || damp >= 0.999) {
      if (this.camera.fov !== targetFov) {
        this.camera.fov = targetFov;
        this.camera.updateProjectionMatrix();
      }
    } else {
      this.camera.fov += (targetFov - this.camera.fov) * damp;
      this.camera.updateProjectionMatrix();
    }

    this.stageRoot.rotation.y = THREE.MathUtils.lerp(a.carYaw, b.carYaw, t);
    const targetPitch = this.isSoftwareGPU ? 0 : THREE.MathUtils.clamp(scrollDelta * 1.5, -0.025, 0.025);
    if (damp >= 0.999 || Math.abs(targetPitch - this.vehicleRig.rotation.z) <= 0.00025) {
      this.vehicleRig.rotation.z = targetPitch;
    } else {
      this.vehicleRig.rotation.z += (targetPitch - this.vehicleRig.rotation.z) * damp;
    }

    this.wheelSpinAngle += scrollDelta * 27.0;
    const targetSteer = THREE.MathUtils.lerp(a.steer, b.steer, t);

    for (let i = 0; i < this.wheelCorners.length; i++) {
      const corner = this.wheelCorners[i];
      corner.spinPivot.rotation.z = -this.wheelSpinAngle;
      if (corner.isFront) {
        corner.steerPivot.rotation.y = targetSteer;
      }
    }

    if (this.platform) {
      this.platform.update(
        this.reducedMotion ? 0 : dt,
        this.smoothScroll,
        scrollDelta,
        this.headlightsEnabled
      );
    }

    const studioReveal = this.isReady ? 0.55 + 0.45 * this._vehicleRevealFactor : 0.74;
    const vehicleFillReveal = this.isReady ? this._vehicleRevealFactor : 0.0;

    this._colorA.setHex(a.keyColor);
    this._colorB.setHex(b.keyColor);
    this.keyLight.color.copy(this._colorA).lerp(this._colorB, t);
    this.keyLight.intensity = THREE.MathUtils.lerp(a.keyIntensity, b.keyIntensity, t) * studioReveal;

    this._colorA.setHex(a.rimColor);
    this._colorB.setHex(b.rimColor);
    this.rimLight.color.copy(this._colorA).lerp(this._colorB, t);
    this.rimLight.intensity = THREE.MathUtils.lerp(a.rimIntensity, b.rimIntensity, t) * studioReveal;

    this.wheelFillLight.intensity = 1.75 * vehicleFillReveal;
    this.headlampPool.intensity = this.headlightsEnabled ? 2.8 * vehicleFillReveal : 0.0;

    const neonInt = THREE.MathUtils.lerp(a.neonIntensity, b.neonIntensity, t);
    this.neonSideLightR.intensity = this.headlightsEnabled ? neonInt : 0.025;
    this.neonSideLightL.intensity = this.headlightsEnabled ? neonInt * 0.82 : 0.02;

    const tailGlow = THREE.MathUtils.lerp(a.tailGlow, b.tailGlow, t);
    for (let i = 0; i < this.taillightMaterials.length; i++) {
      this.taillightMaterials[i].emissiveIntensity = this.headlightsEnabled
        ? tailGlow
        : 0.35;
    }


    if (this.useComposer && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    this.signOrbit.update(this.camera, w, h);

    if (this.isSoftwareGPU || this.reducedMotion) {
      return false;
    }

    const scrollActive = Math.abs(this.targetScroll - this.smoothScroll) > 0;
    const pointerActive =
      !this.freeOrbitActive &&
      (Math.abs(this.pointerX - this.smoothPointerX) > 0 ||
        Math.abs(this.pointerY - this.smoothPointerY) > 0);
    const orbitActive =
      this.freeOrbitActive &&
      (Math.abs(this._orbitTargetAzimuth - this._orbitAzimuth) > 0 ||
        Math.abs(this._orbitTargetPolar - this._orbitPolar) > 0 ||
        Math.abs(this._orbitTargetRadius - this._orbitRadius) > 0);
    const camActive =
      this._camCurrent.distanceToSquared(this._camTarget) > 0 ||
      this._lookCurrent.distanceToSquared(this._lookTarget) > 0 ||
      Math.abs(this.camera.fov - targetFov) > 0.01;
    const pitchActive = Math.abs(this.vehicleRig.rotation.z) > 0.00025;
    const revealActive = this.isReady && this._vehicleRevealFactor < 0.999;

    return (
      this._orbitMix !== orbitTarget ||
      scrollActive ||
      pointerActive ||
      orbitActive ||
      camActive ||
      pitchActive ||
      maxPaintErr > 0 ||
      revealActive
    );
  }

  _animate = (now) => {
    if (this.disposed || document.hidden || !this.stageVisible) {
      this._isAnimating = false;
      return;
    }

    const needsMoreFrames = this._renderSingleFrame(now);
    this._pendingFrames = Math.max(0, (this._pendingFrames || 0) - 1);

    if (needsMoreFrames || this._pendingFrames > 0) {
      this._rafId = requestAnimationFrame(this._animate);
    } else {
      this._isAnimating = false;
    }
  };

  _measureFrame() {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    const box = this.heroFrame.getBoundingClientRect();
    // Project the car into its own slot without skewing the perspective.
    const scale = Math.min(box.width / 4.86, box.height / 3.12);
    const distance = Math.hypot(5.2, 1.64 - 0.7, 5.85);
    this._heroFov = THREE.MathUtils.radToDeg(2 * Math.atan(h / (2 * scale * distance)));
    this._offsetX = w / 2 - box.left - box.width / 2;
    this._offsetY = h / 2 - box.top - window.scrollY - box.height / 2 - scale * 0.43;
  }

  _onResize = () => {
    if (this.disposed) return;
    const w = window.innerWidth;
    const h = Math.max(window.innerHeight, 1);
    const pr = this._getOptimalPixelRatio();

    this._measureFrame();
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();

    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);

    if (this.composer) {
      this.composer.setPixelRatio(pr);
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.setSize(
        Math.max(1, Math.floor(w * 0.5)),
        Math.max(1, Math.floor(h * 0.5))
      );
    }
    this._wake(1);
  };

  _onPointerMove = (event) => {
    if (this.freeOrbitActive || this.isSoftwareGPU || this.reducedMotion) return;
    const nx = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
    const ny = -(event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    if (Math.abs(nx - this.pointerX) > 0.005 || Math.abs(ny - this.pointerY) > 0.005) {
      this.pointerX = nx;
      this.pointerY = ny;
      this._wake(2);
    }
  };

  _onOrbitPointerDown = (event) => {
    if (!this.freeOrbitActive) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;

    this._orbitPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    this.stageEl?.classList.add("is-dragging");
    try {
      this.stageEl?.setPointerCapture?.(event.pointerId);
    } catch (_) {
      // Synthetic pointer events may not hold an active pointerId
    }

    if (this._orbitPointers.size === 2) {
      const [p1, p2] = [...this._orbitPointers.values()];
      this._lastPinchDist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
    }
  };

  _onOrbitPointerMove = (event) => {
    if (!this.freeOrbitActive || !this._orbitPointers.has(event.pointerId)) return;
    const prev = this._orbitPointers.get(event.pointerId);
    this._orbitPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (this._orbitPointers.size === 1 && prev) {
      const dx = event.clientX - prev.x;
      const dy = event.clientY - prev.y;
      // Horizontal drag: full 360° unconstrained azimuth
      this._orbitTargetAzimuth -= dx * 0.0072;
      // Vertical drag: clamped strictly between 0.15 and 1.35 radians above ground
      this._orbitTargetPolar = THREE.MathUtils.clamp(
        this._orbitTargetPolar - dy * 0.0062,
        ORBIT_MIN_POLAR,
        ORBIT_MAX_POLAR
      );
    } else if (this._orbitPointers.size >= 2) {
      const [p1, p2] = [...this._orbitPointers.values()];
      const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
      if (this._lastPinchDist > 0) {
        this._orbitTargetRadius = THREE.MathUtils.clamp(
          this._orbitTargetRadius + (this._lastPinchDist - dist) * 0.016,
          ORBIT_MIN_RADIUS,
          ORBIT_MAX_RADIUS
        );
      }
      this._lastPinchDist = dist;
    }

    if (this.isSoftwareGPU) {
      const now = performance.now();
      if (now - this._lastOrbitSoftwareWake >= 55) {
        this._lastOrbitSoftwareWake = now;
        this._wake(1);
      }
    } else {
      this._wake(6);
    }
  };

  _onOrbitPointerUp = (event) => {
    if (!this._orbitPointers.has(event.pointerId)) return;
    this._orbitPointers.delete(event.pointerId);
    try {
      this.stageEl?.releasePointerCapture?.(event.pointerId);
    } catch (_) {
      // Ignore synthetic pointer capture release
    }
    if (this._orbitPointers.size < 2) {
      this._lastPinchDist = 0;
    }
    if (this._orbitPointers.size === 0) {
      this.stageEl?.classList.remove("is-dragging");
    }
    if (this.freeOrbitActive) {
      this._wake(this.isSoftwareGPU ? 1 : 4);
    }
  };

  _onOrbitWheel = (event) => {
    if (!this.freeOrbitActive) return;
    event.preventDefault();
    const rawDelta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
    const step = THREE.MathUtils.clamp(rawDelta * 0.0038, -0.85, 0.85);
    this._orbitTargetRadius = THREE.MathUtils.clamp(
      this._orbitTargetRadius + step,
      ORBIT_MIN_RADIUS,
      ORBIT_MAX_RADIUS
    );
    this._wake(this.isSoftwareGPU ? 1 : 6);
  };

  _onVisibilityChange = () => {
    if (!document.hidden) {
      this._wake(0.8);
    }
  };

  _bindEvents() {
    window.addEventListener("resize", this._onResize, { passive: true });
    window.addEventListener("pointermove", this._onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", this._onVisibilityChange);

    if (this.stageEl) {
      this.stageEl.addEventListener("pointerdown", this._onOrbitPointerDown);
      this.stageEl.addEventListener("pointermove", this._onOrbitPointerMove);
      this.stageEl.addEventListener("pointerup", this._onOrbitPointerUp);
      this.stageEl.addEventListener("pointercancel", this._onOrbitPointerUp);
      this.stageEl.addEventListener("wheel", this._onOrbitWheel, { passive: false });
    }
  }

  dispose() {
    this._sizeObserver?.disconnect();
    if (this.disposed) return;
    this.disposed = true;
    this.signOrbit.dispose();
    clearTimeout(this._softwareScrollTimer);
    cancelAnimationFrame(this._rafId);
    this._isAnimating = false;
    window.removeEventListener("resize", this._onResize);
    window.removeEventListener("pointermove", this._onPointerMove);
    document.removeEventListener("visibilitychange", this._onVisibilityChange);

    if (this.stageEl) {
      this.stageEl.removeEventListener("pointerdown", this._onOrbitPointerDown);
      this.stageEl.removeEventListener("pointermove", this._onOrbitPointerMove);
      this.stageEl.removeEventListener("pointerup", this._onOrbitPointerUp);
      this.stageEl.removeEventListener("pointercancel", this._onOrbitPointerUp);
      this.stageEl.removeEventListener("wheel", this._onOrbitWheel);
    }

    for (const res of this._disposables) {
      if (res && typeof res.dispose === "function") {
        res.dispose();
      }
    }
    this._disposables.clear();

    if (this._composerRT) {
      this._composerRT.dispose();
      this._composerRT = null;
    }
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }
    if (this._envRT) {
      this._envRT.dispose();
      this._envRT = null;
    }

    this.renderer.dispose();
  }
}
