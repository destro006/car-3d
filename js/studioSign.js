import * as THREE from "three";

// Letter outlines share a unit cap height. Counters stay open through the
// extrusion so the brushed bevel is visible inside both O's, the P and the R.
function bowl(isR) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(0, 1);
  s.lineTo(0.72, 1);
  s.bezierCurveTo(1.17, 1, 1.22, 0.48, 0.85, 0.36);
  if (isR) {
    s.lineTo(1.12, 0);
    s.lineTo(0.79, 0);
    s.lineTo(0.55, 0.33);
  }
  s.lineTo(0.27, 0.33);
  s.lineTo(0.27, 0);
  s.closePath();
  const hole = new THREE.Path();
  hole.moveTo(0.27, 0.555);
  hole.lineTo(0.68, 0.555);
  hole.bezierCurveTo(0.86, 0.555, 0.86, 0.775, 0.68, 0.775);
  hole.lineTo(0.27, 0.775);
  hole.closePath();
  s.holes.push(hole);
  return s;
}

function oval() {
  const s = new THREE.Shape();
  s.absellipse(0.6, 0.5, 0.60, 0.52, 0, Math.PI * 2, true);
  const hole = new THREE.Path();
  hole.absellipse(0.6, 0.5, 0.316, 0.29, 0, Math.PI * 2, false);
  s.holes.push(hole);
  return s;
}

function crossbar() {
  return new THREE.Shape([
    [0, 1], [1.09, 1], [1.09, 0.76], [0.69, 0.76], [0.69, 0],
    [0.40, 0], [0.40, 0.76], [0, 0.76]
  ].map(([x, y]) => new THREE.Vector2(x, y)));
}

export function createStudioSign(track) {
  const group = new THREE.Group();
  group.name = "PROTO • Rent A Car";
  const face = track(new THREE.MeshStandardMaterial({
    vertexColors: true, metalness: 0.42, roughness: 0.44, envMapIntensity: 0.36
  }));
  const bevel = track(new THREE.MeshStandardMaterial({
    color: 0x536171, metalness: 0.7, roughness: 0.31, envMapIntensity: 0.38
  }));
  const top = new THREE.Color(0xdce5eb);
  const bottom = new THREE.Color(0x43505c);
  const tint = new THREE.Color();
  const letters = [bowl(false), bowl(true), oval(), crossbar(), oval()];
  const x = [0, 1.23, 2.48, 3.79, 4.99];
  letters.forEach((outline, i) => {
    const geo = track(new THREE.ExtrudeGeometry(outline, {
      depth: 0.17, curveSegments: 24, bevelThickness: 0.014,
      bevelSize: 0.013, bevelSegments: 3
    }));
    geo.translate(x[i] - 3.095, 0, 0);
    const positions = geo.getAttribute("position");
    const colors = new Float32Array(positions.count * 3);
    for (let j = 0; j < positions.count; j++) {
      tint.copy(bottom).lerp(top, THREE.MathUtils.clamp(positions.getY(j), 0, 1));
      tint.toArray(colors, j * 3);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    group.add(new THREE.Mesh(geo, [face, bevel]));
  });

  // Reuse the exact curves from the site masthead as machined tube profiles.
  const silver = track(new THREE.MeshStandardMaterial({
    color: 0xd4dfe8, metalness: 0.44, roughness: 0.39, envMapIntensity: 0.36
  }));
  const volt = track(new THREE.MeshStandardMaterial({
    color: 0xd8ee5e, emissive: 0xaabb43, emissiveIntensity: 0.18, roughness: 0.46
  }));
  const point = (x, y) => new THREE.Vector3((x - 58) * 0.029, 1.22 + (21.5 - y) * 0.029, 0.125);
  const arch = (points, radius, material) => {
    const path = new THREE.CurvePath();
    for (let i = 0; i < points.length - 1; i += 3) {
      path.add(new THREE.CubicBezierCurve3(...points.slice(i, i + 4).map(p => point(...p))));
    }
    const geo = track(new THREE.TubeGeometry(path, 64, radius, 8, false));
    group.add(new THREE.Mesh(geo, material));
  };
  arch([[4,20.5],[14,18.2],[26,14.2],[41,8.4],[53.5,3.6],[68.5,3.4],[81.5,9.8],[91.5,14.7],[102.5,16.4],[112,19.6]], 0.031, silver);
  arch([[34,14.2],[47,8.4],[63,8.2],[76,14.2]], 0.022, volt);
  arch([[16,21.5],[20.5,17.5],[27.5,17.5],[32,21.5]], 0.022, volt);
  arch([[83,21.5],[87.5,17.5],[94.5,17.5],[99,21.5]], 0.022, volt);
  const yaw = Math.atan2(5.2, 5.85);
  group.rotation.y = yaw - 0.07;
  group.position.set(-3.4 * Math.sin(yaw), 1.14, -3.4 * Math.cos(yaw));
  return group;
}
