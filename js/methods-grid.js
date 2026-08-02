const IMAGE_GROUPS = [
  {
    category: "sketches",
    numbers: [
      108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133,
      134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144,
    ],
  },
  {
    category: "abstract",
    numbers: [43, 49, 64, 67, 68, 69, 71, 72, 75, 79, 80, 83, 84, 85, 86, 87, 89, 90, 95, 96, 101, 102],
  },
  {
    category: "realistic",
    numbers: [39, 40, 41, 42, 50, 52, 53, 59, 60, 63, 65, 66, 70, 73, 74, 81, 82, 91, 93, 104, 105, 107],
  },
  {
    category: "relief",
    numbers: [31, 32, 34, 35, 36, 45, 46, 47, 48, 51, 57, 58, 76, 77, 78, 88, 92, 94, 97, 98, 99, 100, 103, 106, 145, 146],
  },
];

const categoryByNumber = new Map();
IMAGE_GROUPS.forEach(({ category, numbers }) => {
  numbers.forEach((number) => categoryByNumber.set(number, category));
});

const imageNumbers = IMAGE_GROUPS.flatMap((group) => group.numbers);

function getCategory(number) {
  return categoryByNumber.get(number) || "sketches";
}

const SLOT_VARIANTS = {
  2: [
    [
      { x: 0.22, y: 0.1 },
      { x: 0.74, y: 0.58 },
    ],
    [
      { x: 0.3, y: 0.55 },
      { x: 0.78, y: 0.12 },
    ],
  ],
  3: [
    [
      { x: 0.15, y: 0.06 },
      { x: 0.52, y: 0.62 },
      { x: 0.86, y: 0.24 },
    ],
    [
      { x: 0.18, y: 0.52 },
      { x: 0.5, y: 0.08 },
      { x: 0.82, y: 0.48 },
    ],
    [
      { x: 0.24, y: 0.28 },
      { x: 0.62, y: 0.66 },
      { x: 0.84, y: 0.04 },
    ],
  ],
  4: [
    [
      { x: 0.14, y: 0.04 },
      { x: 0.78, y: 0.18 },
      { x: 0.28, y: 0.58 },
      { x: 0.68, y: 0.72 },
    ],
    [
      { x: 0.2, y: 0.62 },
      { x: 0.72, y: 0.06 },
      { x: 0.38, y: 0.14 },
      { x: 0.84, y: 0.55 },
    ],
  ],
};

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function transformOriginForPosition(left, top, width, height, canvasWidth, canvasHeight) {
  const cx = left + width / 2;
  const cy = top + height / 2;
  const originX = cx < canvasWidth * 0.28 ? "left" : cx > canvasWidth * 0.72 ? "right" : "center";
  const originY = cy < canvasHeight * 0.18 ? "top" : cy > canvasHeight * 0.82 ? "bottom" : "center";
  return `${originX} ${originY}`;
}

function getCanvasWidth(grid) {
  const measured = grid.clientWidth || grid.parentElement?.clientWidth || 0;
  if (measured > 0) return measured;
  return Math.max(window.innerWidth, 320);
}

function getItemSize(canvasWidth, isMobile) {
  const targetHeight = isMobile ? 150 : 168;
  const maxWidth = isMobile ? canvasWidth * 0.72 : canvasWidth * 0.42;
  const layoutWidth = isMobile ? canvasWidth * 0.36 : canvasWidth * 0.15;
  return { width: layoutWidth, height: targetHeight, maxWidth, targetHeight };
}

function getSlots(count, screenIndex) {
  const variants = SLOT_VARIANTS[count] || SLOT_VARIANTS[3];
  return variants[screenIndex % variants.length];
}

function placeFromSlot(slot, width, height, canvasWidth, bandTop, bandHeight, rng) {
  const jitterX = (rng() - 0.5) * canvasWidth * 0.018;
  const jitterY = (rng() - 0.5) * bandHeight * 0.04;

  const centerX = slot.x * canvasWidth + jitterX;
  let x = centerX - width / 2;
  x = Math.max(0, Math.min(x, canvasWidth - width));

  let y = bandTop + slot.y * Math.max(bandHeight - height, 48) + jitterY;
  y = Math.max(bandTop + 4, Math.min(y, bandTop + bandHeight - height));

  return { x, y };
}

function getScreenCounts(total, isMobile) {
  const counts = [];
  let remaining = total;
  let toggle = 0;

  while (remaining > 0) {
    const preferred = isMobile ? 2 : toggle % 2 === 0 ? 3 : 4;
    const count = Math.min(preferred, remaining);
    counts.push(count);
    remaining -= count;
    toggle += 1;
  }

  return counts;
}

function buildScatterLayout(total, canvasWidth) {
  const rng = seededRandom(91823);
  const isMobile = canvasWidth < 640;
  const gap = isMobile ? 28 : 36;
  const bandGap = isMobile ? 64 : 80;
  const labelHeight = 16;
  const { width: itemWidth, height: itemHeight, maxWidth, targetHeight } = getItemSize(canvasWidth, isMobile);
  const bandHeight = isMobile ? targetHeight + 180 : targetHeight + 220;
  const screenCounts = getScreenCounts(total, isMobile);
  const positions = [];
  let bandTop = 36;

  screenCounts.forEach((count, screenIndex) => {
    const slots = getSlots(count, screenIndex);

    for (let slotIndex = 0; slotIndex < count; slotIndex += 1) {
      const slot = slots[slotIndex];
      const width = itemWidth;
      const height = labelHeight + itemHeight;
      const { x, y } = placeFromSlot(slot, width, height, canvasWidth, bandTop, bandHeight, rng);

      positions.push({
        x,
        y,
        width,
        height,
        screenIndex,
        bandTop,
        bandHeight,
      });
    }

    bandTop += bandHeight + bandGap;
  });

  const canvasHeight = bandTop + 72;

  return { positions, canvasHeight, gap, itemHeight, itemWidth, maxWidth, targetHeight };
}

function boxesOverlap(a, b, gap) {
  return !(
    a.x + a.width + gap <= b.x ||
    b.x + b.width + gap <= a.x ||
    a.y + a.height + gap <= b.y ||
    b.y + b.height + gap <= a.y
  );
}

function normalizeCellSizes(grid, maxWidth, targetImgHeight) {
  const labelHeight = 16;

  grid.querySelectorAll(".methods__cell").forEach((cell) => {
    const img = cell.querySelector("img");
    if (!img?.naturalWidth) return;

    const label = cell.querySelector(".methods__index")?.textContent;
    const itemHeight = label === "9" ? targetImgHeight * 1.12 : targetImgHeight;
    const aspect = img.naturalWidth / img.naturalHeight;
    let displayH = itemHeight;
    let displayW = displayH * aspect;

    if (displayW > maxWidth) {
      displayW = maxWidth;
      displayH = displayW / aspect;
    }

    cell.style.width = `${displayW}px`;
    cell.style.setProperty("--methods-item-h", `${displayH}px`);
    cell.dataset.layoutHeight = String(labelHeight + displayH);
  });
}

function resolveAllOverlaps(grid, gap) {
  const canvasWidth = grid.clientWidth;

  function readItems() {
    return [...grid.querySelectorAll(".methods__cell")].map((cell) => ({
      cell,
      x: parseFloat(cell.style.left),
      y: parseFloat(cell.style.top),
      width: cell.offsetWidth,
      height: cell.offsetHeight,
    }));
  }

  function applyItem(item) {
    item.x = Math.max(0, Math.min(item.x, canvasWidth - item.width));
    item.cell.style.left = `${item.x}px`;
    item.cell.style.top = `${item.y}px`;
  }

  let items = readItems();
  if (!items.length) return;

  items.sort((a, b) => a.y - b.y || a.x - b.x);

  for (let pass = 0; pass < 24; pass += 1) {
    let moved = false;

    for (let i = 0; i < items.length; i += 1) {
      for (let j = 0; j < items.length; j += 1) {
        if (i === j) continue;
        if (!boxesOverlap(items[i], items[j], gap)) continue;

        moved = true;

        if (items[i].y <= items[j].y) {
          items[j].y = items[i].y + items[i].height + gap;
          applyItem(items[j]);
          continue;
        }

        items[i].y = items[j].y + items[j].height + gap;
        applyItem(items[i]);
      }
    }

    items = readItems();

    if (!moved) break;
  }

  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) {
      if (!boxesOverlap(items[i], items[j], gap)) continue;

      const rightX = items[i].x + items[i].width + gap;
      if (rightX + items[j].width <= canvasWidth) {
        items[j].x = rightX;
        applyItem(items[j]);
        continue;
      }

      const leftX = items[i].x - items[j].width - gap;
      if (leftX >= 0) {
        items[j].x = leftX;
        applyItem(items[j]);
      }
    }
  }

  items = readItems();

  for (let pass = 0; pass < 12; pass += 1) {
    let moved = false;

    for (let i = 0; i < items.length; i += 1) {
      for (let j = i + 1; j < items.length; j += 1) {
        if (!boxesOverlap(items[i], items[j], gap)) continue;

        moved = true;
        if (items[i].y <= items[j].y) {
          items[j].y = items[i].y + items[i].height + gap;
          applyItem(items[j]);
        } else {
          items[i].y = items[j].y + items[j].height + gap;
          applyItem(items[i]);
        }
      }
    }

    items = readItems();
    if (!moved) break;
  }

  grid.style.height = `${Math.max(...items.map((item) => item.y + item.height)) + 72}px`;

  if (window.MethodsProjections) {
    window.MethodsProjections.update(grid);
  }
}

function createCell(number, index, position, canvasWidth, canvasHeight, itemHeight) {
  const cell = document.createElement("article");
  cell.className = "methods__cell";
  cell.dataset.screen = String(position.screenIndex);
  cell.dataset.bandTop = String(position.bandTop);
  cell.dataset.bandHeight = String(position.bandHeight);
  cell.style.left = `${position.x}px`;
  cell.style.top = `${position.y}px`;
  cell.style.width = `${position.width}px`;
  cell.style.setProperty("--methods-item-h", `${itemHeight}px`);
  cell.style.transformOrigin = transformOriginForPosition(
    position.x,
    position.y,
    position.width,
    position.height,
    canvasWidth,
    canvasHeight
  );
  cell.tabIndex = 0;

  const label = document.createElement("p");
  label.className = "methods__index";
  label.textContent = String(index + 1);

  const figure = document.createElement("figure");
  figure.className = "methods__figure";

  const img = document.createElement("img");
  img.src = `assets/methods/${number}.png`;
  img.alt = "";
  img.loading = index < 8 ? "eager" : "lazy";
  img.draggable = false;

  figure.appendChild(img);

  const dot = document.createElement("span");
  dot.className = `methods__dot methods__dot--${getCategory(number)}`;
  dot.setAttribute("aria-hidden", "true");
  figure.appendChild(dot);

  cell.appendChild(label);
  cell.appendChild(figure);
  return cell;
}

function renderScatter() {
  const grid = document.getElementById("methods-grid");
  if (!grid) return;

  const canvasWidth = getCanvasWidth(grid);
  const { positions, canvasHeight, gap, itemHeight, itemWidth, maxWidth, targetHeight } = buildScatterLayout(
    imageNumbers.length,
    canvasWidth
  );

  grid.replaceChildren();
  grid.style.height = `${canvasHeight}px`;

  imageNumbers.forEach((number, index) => {
    grid.appendChild(createCell(number, index, positions[index], canvasWidth, canvasHeight, itemHeight));
  });

  const images = grid.querySelectorAll("img");
  let loaded = 0;

  function afterImagesReady() {
    normalizeCellSizes(grid, maxWidth, targetHeight);
    resolveAllOverlaps(grid, gap);
  }

  if (!images.length) {
    afterImagesReady();
    return;
  }

  images.forEach((img) => {
    if (img.complete) {
      loaded += 1;
      if (loaded === images.length) afterImagesReady();
      return;
    }

    img.addEventListener("load", () => {
      loaded += 1;
      if (loaded === images.length) afterImagesReady();
    }, { once: true });

    img.addEventListener("error", () => {
      loaded += 1;
      if (loaded === images.length) afterImagesReady();
    }, { once: true });
  });
}

renderScatter();
window.addEventListener("load", renderScatter);

let resizeTimer;
window.addEventListener("resize", () => {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(renderScatter, 180);
});

window.addEventListener("load", () => {
  const grid = document.getElementById("methods-grid");
  if (grid && window.MethodsProjections) window.MethodsProjections.update(grid);
});
