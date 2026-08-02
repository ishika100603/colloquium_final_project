import { ARCHIVE_WORDS } from "./archive-words.js";

const ROW_COUNT = 7;
const RED_ROW_COUNT = 2;
const FONT_FAMILY = '"AirSpace-Light Light", "Gill Sans", "Helvetica Neue", sans-serif';
const FONT_SIZE = 11;
const RED_FONT_SIZE = 10.5;
const WORD_GAP = "   ·   ";
const SCROLL_SPEED = 42;
const RED_SCROLL_SPEED = 36;
const TEXT_COLOR = "rgba(255, 255, 255, 0.42)";
const RED_TEXT_COLOR = "rgba(215, 68, 68, 0.62)";
const RED_OUTGOING_COLOR = "rgba(255, 108, 108, 0.92)";
const PATH_MARGIN = 96;

function splitRows(words, count) {
  const perRow = Math.ceil(words.length / count);
  const rows = [];
  for (let i = 0; i < words.length; i += perRow) {
    rows.push(words.slice(i, i + perRow));
  }
  while (rows.length < count) rows.push([]);
  return rows.slice(0, count);
}

function buildGreyPath(width, height, cx, cy, radius, y) {
  const points = [];
  const dy = y - cy;

  if (Math.abs(dy) >= radius * 0.96) {
    points.push({ x: width + PATH_MARGIN, y });
    points.push({ x: -PATH_MARGIN, y });
    return points;
  }

  const halfChord = Math.sqrt(radius * radius - dy * dy);
  const xRight = cx + halfChord;
  const thetaRight = Math.atan2(dy, halfChord);
  const thetaLeft = Math.atan2(dy, -halfChord);

  points.push({ x: width + PATH_MARGIN, y });
  points.push({ x: xRight, y });

  const arcSteps = 56;
  let start = thetaRight;
  let end = thetaLeft;
  if (end <= start) end += Math.PI * 2;

  for (let i = 1; i <= arcSteps; i += 1) {
    const angle = start + ((end - start) * i) / arcSteps;
    points.push({
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
    });
  }

  points.push({ x: xRight, y });
  points.push({ x: width + PATH_MARGIN, y });
  return points;
}

function buildRedPath(width, height, cx, cy, radius, rowIndex) {
  const outerR = radius * 1.06;
  const lanes = [
    { in: -0.1, exitAngle: -Math.PI * 0.78 },
    { in: 0.1, exitAngle: -Math.PI * 0.62 },
  ];
  const lane = lanes[rowIndex] || lanes[0];
  const approachY = cy + lane.in * radius;
  const points = [{ x: width + PATH_MARGIN, y: approachY }];

  const dy = approachY - cy;
  const halfIn = Math.sqrt(Math.max(0, outerR * outerR - dy * dy));
  const thetaIn = Math.atan2(dy, halfIn);
  points.push({ x: cx + halfIn, y: approachY });

  const arcSteps = 52;
  for (let i = 1; i <= arcSteps; i += 1) {
    const angle = thetaIn + ((lane.exitAngle - thetaIn) * i) / arcSteps;
    points.push({
      x: cx + outerR * Math.cos(angle),
      y: cy + outerR * Math.sin(angle),
    });
  }

  const exit = points[points.length - 1];
  points.push({ x: exit.x, y: height + PATH_MARGIN });

  const lens = cumulativeLengths(points);
  const outgoingStartDist = lens[lens.length - 2];

  return { points, outgoingStartDist };
}

function pointAt(points, lengths, distance) {
  const total = lengths[lengths.length - 1];
  let d = ((distance % total) + total) % total;

  for (let i = 1; i < points.length; i += 1) {
    const segLen = lengths[i] - lengths[i - 1];
    if (d <= segLen) {
      const t = segLen === 0 ? 0 : d / segLen;
      const x = points[i - 1].x + (points[i].x - points[i - 1].x) * t;
      const y = points[i - 1].y + (points[i].y - points[i - 1].y) * t;
      const angle = Math.atan2(points[i].y - points[i - 1].y, points[i].x - points[i - 1].x);
      return { x, y, angle };
    }
    d -= segLen;
  }

  const last = points.length - 1;
  return {
    x: points[last].x,
    y: points[last].y,
    angle: Math.atan2(points[last].y - points[last - 1].y, points[last].x - points[last - 1].x),
  };
}

function cumulativeLengths(points) {
  const lengths = [0];
  for (let i = 1; i < points.length; i += 1) {
    lengths.push(
      lengths[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)
    );
  }
  return lengths;
}

function defaultBounds(width, height) {
  return {
    cx: width * 0.58,
    cy: height * 0.52,
    r: Math.min(width, height) * 0.28,
  };
}

function init() {
  const canvas = document.getElementById("archive-word-belt");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const greyRows = splitRows(ARCHIVE_WORDS, ROW_COUNT);
  const redRows = splitRows([...ARCHIVE_WORDS].reverse(), RED_ROW_COUNT);
  let width = 0;
  let height = 0;
  let offset = 0;
  let redOffset = 0;
  let lastTime = performance.now();

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * devicePixelRatio);
    canvas.height = Math.floor(height * devicePixelRatio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  }

  function drawRow(words, pathPoints, pathLens, rowOffset, color, fontSize, outgoingStartDist) {
    const loopWords = [...words, ...words];
    ctx.font = `300 ${fontSize}px ${FONT_FAMILY}`;
    ctx.textBaseline = "middle";

    const gapWidth = ctx.measureText(WORD_GAP).width;
    const total = pathLens[pathLens.length - 1];
    let dist = 0;
    let wordIndex = 0;

    while (dist < total + 320) {
      const word = loopWords[wordIndex % loopWords.length];
      const wordWidth = ctx.measureText(word).width + gapWidth;
      const pathDist = ((rowOffset + dist) % total + total) % total;
      const pos = pointAt(pathPoints, pathLens, rowOffset + dist);

      ctx.fillStyle =
        outgoingStartDist != null && pathDist >= outgoingStartDist
          ? RED_OUTGOING_COLOR
          : color;

      ctx.save();
      ctx.translate(pos.x, pos.y);
      if (Math.abs(pos.angle) > Math.PI / 2) {
        ctx.rotate(pos.angle + Math.PI);
      } else {
        ctx.rotate(pos.angle);
      }
      ctx.fillText(word, 0, 0);
      ctx.restore();

      dist += wordWidth;
      wordIndex += 1;
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    offset += SCROLL_SPEED * dt;
    redOffset += RED_SCROLL_SPEED * dt;

    const bounds = window.archiveSphereBounds || defaultBounds(width, height);
    ctx.clearRect(0, 0, width, height);

    greyRows.forEach((words, index) => {
      const rowY = bounds.cy + (index - (ROW_COUNT - 1) / 2) * (bounds.r * 0.19);
      const pathPoints = buildGreyPath(width, height, bounds.cx, bounds.cy, bounds.r * 1.02, rowY);
      const pathLens = cumulativeLengths(pathPoints);
      drawRow(words, pathPoints, pathLens, offset + index * 48, TEXT_COLOR, FONT_SIZE);
    });

    redRows.forEach((words, index) => {
      const { points, outgoingStartDist } = buildRedPath(
        width,
        height,
        bounds.cx,
        bounds.cy,
        bounds.r,
        index
      );
      const pathLens = cumulativeLengths(points);
      drawRow(
        words,
        points,
        pathLens,
        redOffset + index * 96,
        RED_TEXT_COLOR,
        RED_FONT_SIZE,
        outgoingStartDist
      );
    });

    requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener("resize", resize);
  requestAnimationFrame(frame);
}

init();
