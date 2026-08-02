(function () {
  function getRows() {
    return [...document.querySelectorAll(".process-archive__row")];
  }

  function ensureSvg(row) {
    let svg = row.querySelector(".process-archive__projection");
    if (svg) return svg;

    svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.classList.add("process-archive__projection");
    svg.setAttribute("aria-hidden", "true");
    row.prepend(svg);
    return svg;
  }

  function boxRelativeTo(container, target) {
    const containerRect = container.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();

    return {
      top: targetRect.top - containerRect.top,
      bottom: targetRect.bottom - containerRect.top,
      cy: (targetRect.top + targetRect.bottom) / 2 - containerRect.top,
    };
  }

  function seededRandom(seed) {
    let state = seed >>> 0;
    return () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function createLine(x1, y1, x2, y2) {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", String(x1));
    line.setAttribute("y1", String(y1));
    line.setAttribute("x2", String(x2));
    line.setAttribute("y2", String(y2));
    return line;
  }

  function createSquare(x, y, size) {
    const half = size / 2;
    const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    rect.setAttribute("x", String(x - half));
    rect.setAttribute("y", String(y - half));
    rect.setAttribute("width", String(size));
    rect.setAttribute("height", String(size));
    return rect;
  }

  function addRandomDots(nodes, segments, rng) {
    if (!segments.length) return;

    const dotCount = 6 + Math.floor(rng() * 6);

    for (let i = 0; i < dotCount; i += 1) {
      const segment = segments[Math.floor(rng() * segments.length)];
      const t = 0.05 + rng() * 0.9;
      const x = segment.x1 + (segment.x2 - segment.x1) * t;
      const y = segment.y1 + (segment.y2 - segment.y1) * t;
      const size = 1.8 + rng() * 1.4;
      nodes.push(createSquare(x, y, size));
    }
  }

  function update() {
    const rows = getRows();
    if (!rows.length) return;

    rows.forEach((row, rowIndex) => {
      const track = row.querySelector(".process-archive__track");
      const svg = ensureSvg(row);
      if (!track) return;

      const rowRect = row.getBoundingClientRect();
      const width = rowRect.width;
      const height = rowRect.height;
      if (!width || !height) return;

      svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
      svg.setAttribute("width", String(width));
      svg.setAttribute("height", String(height));

      const trackBox = boxRelativeTo(row, track);
      const segments = [
        { x1: 0, y1: trackBox.top, x2: width, y2: trackBox.top },
        { x1: 0, y1: trackBox.cy, x2: width, y2: trackBox.cy },
        { x1: 0, y1: trackBox.bottom, x2: width, y2: trackBox.bottom },
      ];

      const nodes = segments.map((segment) =>
        createLine(segment.x1, segment.y1, segment.x2, segment.y2)
      );

      const rng = seededRandom(rowIndex * 7919 + Math.round(width) * 13 + 104729);
      addRandomDots(nodes, segments, rng);

      svg.replaceChildren(...nodes);
    });
  }

  function scheduleUpdate() {
    requestAnimationFrame(() => {
      requestAnimationFrame(update);
    });
  }

  function bindImages() {
    getRows().forEach((row) => {
      row.querySelectorAll(".process-archive__cell img").forEach((img) => {
        if (img.complete) return;
        img.addEventListener("load", scheduleUpdate, { once: true });
      });
    });
  }

  window.addEventListener("process-archive:ready", () => {
    bindImages();
    scheduleUpdate();
  });

  window.addEventListener("resize", scheduleUpdate);
  window.addEventListener("load", scheduleUpdate);

  if (getRows().length) {
    bindImages();
    scheduleUpdate();
  }
})();
