import * as THREE from "three";

const SPHERE_RADIUS = 2.15;

// Per-sketch tuning: scale multiplier and extra surface rotation (radians).
const SKETCH_OVERRIDES = {
  4: { scale: 1.42, rotationOffset: 0.52 }, // cinema projector
  10: { scale: 1.24, rotationOffset: -0.78 + Math.PI / 2 }, // architectural section
};

function sketchNumberFromUrl(url) {
  const match = String(url).match(/sketch-(\d+)/);
  return match ? Number(match[1]) : 0;
}

function sketchOverride(url) {
  return SKETCH_OVERRIDES[sketchNumberFromUrl(url)] ?? { scale: 1, rotationOffset: 0 };
}

const SKETCH_COUNT = 26;

function sketchUrl(index) {
  const id = String(index).padStart(2, "0");
  const relative = `assets/archive/sketch-${id}.png`;
  return new URL(relative, document.baseURI).href;
}

const sketchUrls = Array.from({ length: SKETCH_COUNT }, (_, i) => sketchUrl(i + 1));

function fibonacciSphere(count, radius) {
  const points = [];
  const golden = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    const y = 1 - (i / Math.max(count - 1, 1)) * 2;
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    points.push(
      new THREE.Vector3(
        Math.cos(theta) * ring * radius,
        y * radius,
        Math.sin(theta) * ring * radius
      )
    );
  }

  return points;
}

function relaxSpherePoints(points, radius, iterations = 14) {
  const dirs = points.map((p) => p.clone().normalize());
  const force = new THREE.Vector3();
  const delta = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 0; i < dirs.length; i++) {
      force.set(0, 0, 0);
      normal.copy(dirs[i]);

      for (let j = 0; j < dirs.length; j++) {
        if (i === j) continue;
        delta.subVectors(normal, dirs[j]);
        const distSq = Math.max(delta.lengthSq(), 1e-4);
        force.add(delta.multiplyScalar(1 / distSq));
      }

      delta.copy(normal).multiplyScalar(force.dot(normal));
      force.sub(delta);
      dirs[i].add(force.multiplyScalar(0.018)).normalize();
    }
  }

  return dirs.map((d) => d.clone().multiplyScalar(radius));
}

function angularDistance(a, b) {
  const dot = a
    .clone()
    .normalize()
    .dot(b.clone().normalize());
  return Math.acos(Math.min(1, Math.max(-1, dot)));
}

function localPatchSpan(positions, index, radius, count) {
  const neighbors = [];

  for (let j = 0; j < positions.length; j++) {
    if (j === index) continue;
    neighbors.push(angularDistance(positions[index], positions[j]));
  }

  neighbors.sort((a, b) => a - b);
  const avgNearArc =
    ((neighbors[0] + neighbors[1] + neighbors[2]) / 3) * radius;
  const globalAvg = radius * Math.sqrt((4 * Math.PI) / count);

  const localSpan = avgNearArc * 1.2;
  const floor = globalAvg * 1.28;
  const cap = globalAvg * 1.42;

  return Math.min(Math.max(localSpan, floor), cap);
}

function patchRotation(normal, index, positions) {
  const n = normal.clone().normalize();
  const ref = new THREE.Vector3(0, 1, 0);
  if (Math.abs(n.dot(ref)) > 0.9) ref.set(1, 0, 0);

  const tangent = new THREE.Vector3().crossVectors(ref, n).normalize();
  const bitangent = new THREE.Vector3().crossVectors(n, tangent).normalize();
  const golden = 2.399963229728653;
  let angle = (index * golden) % Math.PI;

  if (positions.length > 2) {
    const ranked = positions
      .map((point, j) => ({
        j,
        d: j === index ? Infinity : angularDistance(positions[index], point),
      }))
      .sort((a, b) => a.d - b.d);

    const towardA = positions[ranked[0].j].clone().normalize();
    const towardB = positions[ranked[1].j].clone().normalize();
    const bisector = towardA.add(towardB).normalize();
    const bx = bisector.dot(tangent);
    const by = bisector.dot(bitangent);
    angle = Math.atan2(by, bx) + Math.PI / 2 + (index % 2) * 0.42;
  }

  return angle;
}

function sketchSizeFromSpan(aspect, span) {
  if (aspect >= 1) {
    return { width: span, height: span / aspect };
  }
  return { width: span * aspect, height: span };
}

function createSphericalPatch(
  normal,
  radius,
  width,
  height,
  rotation = 0,
  segU = 28,
  segV = 28
) {
  const n = normal.clone().normalize();
  const ref = new THREE.Vector3(0, 1, 0);
  if (Math.abs(n.dot(ref)) > 0.9) ref.set(1, 0, 0);

  let tangent = new THREE.Vector3().crossVectors(ref, n).normalize();
  let bitangent = new THREE.Vector3().crossVectors(n, tangent).normalize();

  if (rotation !== 0) {
    tangent = tangent.clone().applyAxisAngle(n, rotation);
    bitangent = bitangent.clone().applyAxisAngle(n, rotation);
  }

  const spanU = width / radius;
  const spanV = height / radius;

  const positions = [];
  const uvs = [];

  for (let j = 0; j <= segV; j++) {
    for (let i = 0; i <= segU; i++) {
      const fu = (i / segU - 0.5) * spanU;
      const fv = (j / segV - 0.5) * spanV;
      const dir = n.clone();
      dir.applyAxisAngle(bitangent, fu);
      dir.applyAxisAngle(tangent, fv);
      dir.normalize();
      positions.push(dir.x * radius, dir.y * radius, dir.z * radius);
      uvs.push(i / segU, 1 - j / segV);
    }
  }

  const indices = [];
  const row = segU + 1;
  for (let j = 0; j < segV; j++) {
    for (let i = 0; i < segU; i++) {
      const a = j * row + i;
      const b = a + row;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function loadSketch(loader, url) {
  return new Promise((resolve, reject) => {
    loader.load(url, (texture) => resolve(texture), undefined, reject);
  });
}

function addSketchToSphere(sphereGroup, positions, loader, url, index) {
  return loadSketch(loader, url)
    .then((texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.generateMipmaps = false;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;

      const override = sketchOverride(url);
      const aspect = texture.image.width / texture.image.height;
      const span = localPatchSpan(positions, index, SPHERE_RADIUS, sketchUrls.length) * override.scale;
      const { width, height } = sketchSizeFromSpan(aspect, span);
      const normal = positions[index].clone().normalize();
      const rotation = patchRotation(normal, index, positions) + override.rotationOffset;
      const geometry = createSphericalPatch(
        normal,
        SPHERE_RADIUS * 1.001,
        width,
        height,
        rotation
      );
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide,
      });
      sphereGroup.add(new THREE.Mesh(geometry, material));
    })
    .catch((error) => {
      console.warn(`Archive sketch failed to load: ${url}`, error);
    });
}

function updateSphereBounds(canvas, camera, sphereGroup) {
  const center = new THREE.Vector3(0, 0, 0);
  sphereGroup.localToWorld(center);

  const edge = new THREE.Vector3(SPHERE_RADIUS, 0, 0);
  sphereGroup.localToWorld(edge);

  const toScreen = (point) => {
    const projected = point.clone().project(camera);
    return {
      x: (projected.x * 0.5 + 0.5) * canvas.clientWidth,
      y: (-projected.y * 0.5 + 0.5) * canvas.clientHeight,
    };
  };

  const centerScreen = toScreen(center);
  const edgeScreen = toScreen(edge);
  const radius = Math.hypot(edgeScreen.x - centerScreen.x, edgeScreen.y - centerScreen.y);

  window.archiveSphereBounds = {
    cx: centerScreen.x,
    cy: centerScreen.y,
    r: radius,
  };
}

async function init() {
  const canvas = document.getElementById("archive-canvas");
  if (!canvas) return;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, 6.8);

  const sphereGroup = new THREE.Group();
  sphereGroup.position.y = -0.18;
  scene.add(sphereGroup);

  const sphereGeo = new THREE.IcosahedronGeometry(SPHERE_RADIUS, 5);
  const wireGeo = new THREE.WireframeGeometry(sphereGeo);
  const wireMat = new THREE.LineBasicMaterial({
    color: 0x777777,
    transparent: true,
    opacity: 0.32,
  });
  sphereGroup.add(new THREE.LineSegments(wireGeo, wireMat));

  let dragX = 0;
  let dragY = 0;
  let pointerDown = false;
  let lastX = 0;
  let lastY = 0;

  canvas.addEventListener("pointerdown", (event) => {
    pointerDown = true;
    lastX = event.clientX;
    lastY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!pointerDown) return;
    dragY += (event.clientX - lastX) * 0.005;
    dragX += (event.clientY - lastY) * 0.005;
    lastX = event.clientX;
    lastY = event.clientY;
  });

  canvas.addEventListener("pointerup", () => {
    pointerDown = false;
  });

  canvas.addEventListener("pointerleave", () => {
    pointerDown = false;
  });

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  resize();
  window.addEventListener("resize", resize);

  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    sphereGroup.rotation.y = dragY + t * 0.08;
    sphereGroup.rotation.x = dragX + Math.sin(t * 0.15) * 0.06;
    renderer.render(scene, camera);
    updateSphereBounds(canvas, camera, sphereGroup);
  }

  animate();

  const loader = new THREE.TextureLoader();
  const positions = relaxSpherePoints(fibonacciSphere(sketchUrls.length, SPHERE_RADIUS), SPHERE_RADIUS);
  await Promise.all(
    sketchUrls.map((url, index) => addSketchToSphere(sphereGroup, positions, loader, url, index))
  );
}

init().catch((error) => {
  console.error("Archive sphere failed to load:", error);
});
