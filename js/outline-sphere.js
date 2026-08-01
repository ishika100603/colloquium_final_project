import * as THREE from "three";
import { OUTLINE_WORDS } from "./outline-words.js";

const SPHERE_RADIUS = 2.15;
const FONT_FAMILY = '"AirSpace-Light Light", "Gill Sans", "Helvetica Neue", sans-serif';
const CANVAS_WIDTH = 8192;
const CANVAS_HEIGHT = 168;
const FONT_WEIGHT = 500;
const TEXT_COLOR = "rgba(255, 255, 255, 0.96)";
const SPHERE_COVERAGE = 0.7;
const BAND_FILL = 0.9;
const TARGET_BAND_RAD = 0.082;

function computeLayout(wordCount) {
  const latExtent = Math.PI * SPHERE_COVERAGE;
  const bandSlot = TARGET_BAND_RAD / BAND_FILL;
  const ringCount = Math.max(14, Math.ceil(latExtent / bandSlot));
  const wordsPerRing = Math.ceil(wordCount / ringCount);
  const bandLatSpan = (latExtent / ringCount) * BAND_FILL;

  return { latExtent, ringCount, wordsPerRing, bandLatSpan };
}

function splitIntoRings(words, wordsPerRing) {
  const rings = [];
  for (let i = 0; i < words.length; i += wordsPerRing) {
    rings.push(words.slice(i, i + wordsPerRing));
  }
  return rings;
}

function measureScript(words, ctx, wordGap) {
  let width = 0;
  words.forEach((word, index) => {
    width += ctx.measureText(word).width;
    if (index < words.length - 1) width += wordGap;
  });
  return width;
}

function createRingTexture(words) {
  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext("2d");

  let fontSize = 58;
  let wordGap = 42;

  const fit = () => {
    ctx.font = `${FONT_WEIGHT} ${fontSize}px ${FONT_FAMILY}`;
    return measureScript(words, ctx, wordGap);
  };

  let totalWidth = fit();
  while (totalWidth > CANVAS_WIDTH * 0.9 && fontSize > 34) {
    fontSize -= 1;
    wordGap = Math.max(26, wordGap - 1);
    totalWidth = fit();
  }

  while (totalWidth < CANVAS_WIDTH * 0.82 && fontSize < 78) {
    fontSize += 1;
    wordGap += 2;
    totalWidth = fit();
    if (totalWidth > CANVAS_WIDTH * 0.9) {
      fontSize -= 1;
      wordGap -= 2;
      totalWidth = fit();
      break;
    }
  }

  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.font = `${FONT_WEIGHT} ${fontSize}px ${FONT_FAMILY}`;
  ctx.fillStyle = TEXT_COLOR;
  ctx.textBaseline = "middle";

  const lineWidth = measureScript(words, ctx, wordGap);
  let x = (CANVAS_WIDTH - lineWidth) / 2;
  const y = CANVAS_HEIGHT / 2;

  words.forEach((word, index) => {
    ctx.fillText(word, x, y);
    x += ctx.measureText(word).width + wordGap;
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

function createSphericalBandGeometry(radius, latCenter, latSpan, segU = 180, segV = 10) {
  const latMin = latCenter - latSpan / 2;
  const latMax = latCenter + latSpan / 2;
  const positions = [];
  const uvs = [];

  for (let j = 0; j <= segV; j++) {
    const lat = latMin + (j / segV) * (latMax - latMin);
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);

    for (let i = 0; i <= segU; i++) {
      const lon = (i / segU) * Math.PI * 2;
      positions.push(
        radius * cosLat * Math.cos(lon),
        radius * sinLat,
        radius * cosLat * Math.sin(lon)
      );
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

async function init() {
  const canvas = document.getElementById("outline-canvas");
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

  const layout = computeLayout(OUTLINE_WORDS.length);
  const rings = splitIntoRings(OUTLINE_WORDS, layout.wordsPerRing);
  const latStart = -layout.latExtent / 2;
  const bandHeight = layout.latExtent / rings.length;

  rings.forEach((words, index) => {
    const latCenter = latStart + (index + 0.5) * bandHeight;
    const texture = createRingTexture(words);
    const geometry = createSphericalBandGeometry(
      SPHERE_RADIUS * 1.006,
      latCenter,
      layout.bandLatSpan
    );
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    const band = new THREE.Mesh(geometry, material);
    band.rotation.y = index * 0.14;
    sphereGroup.add(band);
  });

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
  }

  animate();
}

init().catch((error) => {
  console.error("Outline sphere failed to load:", error);
});
