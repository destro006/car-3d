import * as THREE from "three";

// The satin paint and the polished sign require very different reflections.
// Bake a second, private light rig once. None of these panels light the car.
export function lightStudioSign(sign, pmrem, track) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0.026, 0.038, 0.056);
  const panels = new THREE.Group();
  panels.rotation.copy(sign.rotation);
  room.add(panels);
  const plane = new THREE.PlaneGeometry();
  const panel = (x, y, z, width, height, tilt, rgb) => {
    const card = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({
      color: new THREE.Color(...rgb), side: THREE.DoubleSide, toneMapped: false
    }));
    card.position.set(x, y, z);
    card.scale.set(width, height, 1);
    if (z <= 0 || Math.abs(x) > 6 || Math.abs(y) > 5) card.lookAt(0, 0, 0);
    card.rotateZ(tilt);
    panels.add(card);
  };

  // Split overhead bank, sloping flags, cool bounce below the dark horizon.
  panel(0, 3.26, 8, 17, 6, -0.06, [1.24, 1.54, 1.93]);
  panel(-2.54, 1.02, 7.6, 4.3, 0.61, -0.14, [6.4, 6.65, 6.8]);
  panel(2.74, 1.3, 7.6, 4.55, 1.02, 0.09, [4.6, 4.9, 5.5]);
  panel(0, -2.42, 8, 17, 3.22, 0.04, [0.55, 0.67, 0.92]);
  panel(-1.4, -1.79, 7.3, 7.1, 0.36, 0.079, [3.2, 3.4, 3.75]);
  panel(-2.14, 0.2, 6, 0.37, 6, -0.58, [4.6, 5.1, 5.4]);
  panel(1.58, -0.25, 6, 0.48, 6, -0.58, [2.8, 3.22, 3.8]);

  panel(0, 2.02, 6.5, 4.4, 0.13, 0, [3.6, 4.1, 0.78]);

  // Long grazing strips define the bevels and the return inside each counter.
  panel(0, 6, 0, 16, 1.9, 0, [7.8, 8.4, 9.1]);
  panel(0, -6, 0, 14, 1.35, 0, [3.8, 4.2, 4.7]);
  panel(-7, 1, -1, 1.8, 14, 0.18, [6.9, 7.35, 8]);
  panel(7, 0, 1, 2.3, 13, -0.12, [5, 5.6, 6.6]);
  panel(0, 0, -6, 13, 8, 0, [0.57, 0.68, 0.82]);
  panel(0, 4, -4, 10, 0.35, -0.04, [3.4, 4, 0.75]);

  try {
    const reflection = track(pmrem.fromScene(room, 0, 0.1, 25, { size: 128 }));
    reflection.texture.name = "PROTO studio softboxes";
    const metals = new Set();
    sign.traverse(object => {
      if (object.geometry?.type === "ExtrudeGeometry") {
        for (const material of object.material) metals.add(material);
      }
    });
    for (const material of metals) {
      material.envMap = reflection.texture;
      material.needsUpdate = true;
    }
  } finally {
    for (const mesh of panels.children) mesh.material.dispose();
    plane.dispose();
  }
}
