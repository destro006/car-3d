import * as THREE from "three";

// A closed orbit in the logo's coordinate system. Project its control points
// on camera changes, then let a small SVG dash run under the alpha canvas.
// The car occludes the far arc without needing a second depth pass.
const arc = [
  [0, 1.136, -0.24],
  [2.94, 1.136, -0.24], [3.39, 1.14, -0.08], [3.39, 0.56, 0.06],
  [3.39, 0.035, 0.18], [2.51, -0.120, 0.26], [0, -0.120, 0.26],
  [-2.51, -0.120, 0.26], [-3.39, 0.01, 0.18], [-3.39, 0.56, 0.06],
  [-3.39, 1.14, -0.08], [-2.94, 1.136, -0.24], [0, 1.136, -0.24]
].map(coords => new THREE.Vector3(...coords));

const namespace = "http://www.w3.org/2000/svg";
const period = 9200;

export function createSignOrbit(canvas, sign) {
  const svg = document.createElementNS(namespace, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "sign-orbit");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke-linecap", "round");
  const strokes = [];
  const animations = [];
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false;

  // Overlapping trails have a common leading point, fading into a thin tail.
  const layers = [
    [115, 7, 0.25, "#cefa39"], [241, 0.86, 0.15, "#d8ef62"],
    [192, 1.08, 0.28, "#d8ef62"], [148, 1.36, 0.43, "#ddff6b"],
    [96, 1.75, 0.66, "#e1ff77"], [48, 2.08, 0.92, "#f1ffad"]
  ];
  for (const [length, width, opacity, color] of layers) {
    const stroke = document.createElementNS(namespace, "path");
    stroke.setAttribute("pathLength", "1000");
    stroke.setAttribute("stroke-dasharray", length + " " + (1000 - length));
    stroke.setAttribute("stroke-width", width);
    stroke.setAttribute("stroke-opacity", opacity);
    stroke.setAttribute("stroke", color);
    svg.append(stroke);
    strokes.push(stroke);
    const offset = length - 88;
    const animation = stroke.animate(
      [{ strokeDashoffset: String(offset) }, { strokeDashoffset: String(offset - 1000) }],
      { duration: period, iterations: Infinity, easing: "linear" }
    );
    animation.pause();
    animations.push(animation);
  }
  canvas.before(svg);
  const syncMotion = () => {
    for (const animation of animations) {
      if (motion.matches || !visible || document.hidden) {
        animation.pause();
        if (motion.matches) animation.currentTime = period * 0.16;
      } else {
        animation.play();
      }
    }
  };
  motion.addEventListener("change", syncMotion);
  document.addEventListener("visibilitychange", syncMotion);
  const setVisible = value => {
    if (value === visible) return;
    visible = value;
    svg.classList.toggle("is-visible", visible);
    syncMotion();
  };

  const projection = new THREE.Matrix4();
  const previous = new THREE.Matrix4();
  const p = new THREE.Vector3();
  let previousWidth = 0;
  let previousHeight = 0;
  return {
    hide: () => setVisible(false),
    update(camera, width, height) {
      setVisible(sign.visible);
      if (!visible) return;
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(sign.matrixWorld);
      if (width === previousWidth && height === previousHeight && previous.equals(projection)) return;
      previous.copy(projection);
      previousWidth = width;
      previousHeight = height;
      const scale = Math.max(0.65, Math.min(1.45, width / 1440));
      const w = width / scale;
      const h = height / scale;
      svg.setAttribute("viewBox", "0 0 " + w + " " + h);
      let d = "";
      for (let i = 0; i < arc.length; i++) {
        p.copy(arc[i]).applyMatrix4(projection);
        d += (i === 0 ? "M" : i === 1 ? "C" : " ") +
          ((p.x + 1) * 0.5 * w).toFixed(2) + "," + ((1 - p.y) * 0.5 * h).toFixed(2);
      }
      for (const stroke of strokes) stroke.setAttribute("d", d + "Z");
    },
    dispose() {
      motion.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncMotion);
      for (const animation of animations) animation.cancel();
      svg.remove();
    }
  };
}
