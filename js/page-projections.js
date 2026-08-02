window.PageProjections = {
  init(config) {
    const {
      slides,
      getPage,
      copySelector,
      figureSelector,
      projectionClass,
    } = config;

    function ensureSvgs() {
      slides.forEach((slide) => {
        if (slide.querySelector(`.${projectionClass}`)) return;

        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.classList.add(projectionClass);
        svg.setAttribute("aria-hidden", "true");
        slide.appendChild(svg);
      });
    }

    function boxRelativeTo(container, target) {
      const containerRect = container.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();

      return {
        left: targetRect.left - containerRect.left,
        right: targetRect.right - containerRect.left,
        top: targetRect.top - containerRect.top,
        bottom: targetRect.bottom - containerRect.top,
        cx: (targetRect.left + targetRect.right) / 2 - containerRect.left,
        cy: (targetRect.top + targetRect.bottom) / 2 - containerRect.top,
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

    function seededRandom(seed) {
      let state = seed >>> 0;
      return () => {
        state = (state * 1664525 + 1013904223) >>> 0;
        return state / 4294967296;
      };
    }

    function pointOnBox(box, edge, t) {
      const yRange = box.bottom - box.top;
      const xRange = box.right - box.left;

      if (edge === "left") return [box.left, box.top + t * yRange];
      if (edge === "right") return [box.right, box.top + t * yRange];
      if (edge === "top") return [box.left + t * xRange, box.top];
      return [box.left + t * xRange, box.bottom];
    }

    function randomTargetPoint(box, rng) {
      const edge = ["left", "right", "top", "bottom"][Math.floor(rng() * 4)];
      const t = 0.12 + rng() * 0.76;
      return pointOnBox(box, edge, t);
    }

    function buildSimpleSegments(slide) {
      const copy = slide.querySelector(copySelector);
      if (!copy) return [];

      const slideRect = slide.getBoundingClientRect();
      const width = slideRect.width;
      if (!width) return [];

      const text = boxRelativeTo(slide, copy);

      return [
        [0, text.top, width, text.top],
        [0, text.bottom, width, text.bottom],
      ];
    }

    function buildTextBoxSegments(slide) {
      const copy = slide.querySelector(copySelector);
      if (!copy) return [];

      const text = boxRelativeTo(slide, copy);
      const figure = slide.querySelector(figureSelector);
      const imageTarget = figure?.querySelector("img") || figure;
      const image = imageTarget ? boxRelativeTo(slide, imageTarget) : text;
      const top = image.top;
      const bottom = image.bottom;

      return [
        [text.left, top, text.right, top],
        [text.right, top, text.right, bottom],
        [text.left, bottom, text.right, bottom],
        [text.left, top, text.left, bottom],
      ];
    }

    function buildSegments(slide, slideIndex, layout) {
      const copy = slide.querySelector(copySelector);
      const figure = slide.querySelector(figureSelector);
      if (!copy || !figure) return [];

      const slideRect = slide.getBoundingClientRect();
      const width = slideRect.width;
      const height = slideRect.height;
      if (!width || !height) return [];

      const text = boxRelativeTo(slide, copy);
      const image = boxRelativeTo(slide, figure);
      const rng = seededRandom(slideIndex * 7919 + 104729);
      const segments = [];

      if (layout === "horizontal") {
        segments.push(
          [image.right, image.top, text.left, text.top],
          [image.right, image.cy, text.left, text.cy],
          [image.right, image.bottom, text.left, text.bottom],
          [image.left, image.top, text.left, text.bottom],
          [image.right, image.bottom, text.left, text.top]
        );
      } else {
        segments.push(
          [image.left, image.bottom, text.left, text.top],
          [image.cx, image.bottom, text.cx, text.top],
          [image.right, image.bottom, text.right, text.top],
          [image.left, image.bottom, text.right, text.top],
          [image.right, image.bottom, text.left, text.top]
        );
      }

      const edgeCount = 10;
      const viewportEdges = ["left", "right", "top", "bottom"];
      const anchors = [image, text];

      for (let i = 0; i < edgeCount; i += 1) {
        const edge = viewportEdges[Math.floor(rng() * viewportEdges.length)];
        const t = 0.08 + rng() * 0.84;
        let x1;
        let y1;

        if (edge === "left") {
          x1 = 0;
          y1 = height * t;
        } else if (edge === "right") {
          x1 = width;
          y1 = height * t;
        } else if (edge === "top") {
          x1 = width * t;
          y1 = 0;
        } else {
          x1 = width * t;
          y1 = height;
        }

        const anchor = anchors[Math.floor(rng() * anchors.length)];
        const [x2, y2] = randomTargetPoint(anchor, rng);
        segments.push([x1, y1, x2, y2]);
      }

      for (let i = 0; i < 6; i += 1) {
        const from = anchors[Math.floor(rng() * anchors.length)];
        const [x1, y1] = randomTargetPoint(from, rng);
        const edge = viewportEdges[Math.floor(rng() * viewportEdges.length)];
        const t = 0.1 + rng() * 0.8;
        let x2;
        let y2;

        if (edge === "left") {
          x2 = 0;
          y2 = height * t;
        } else if (edge === "right") {
          x2 = width;
          y2 = height * t;
        } else if (edge === "top") {
          x2 = width * t;
          y2 = 0;
        } else {
          x2 = width * t;
          y2 = height;
        }

        segments.push([x1, y1, x2, y2]);
      }

      return segments;
    }

    function update() {
      if (window.matchMedia("(max-width: 640px)").matches) return;

      const page = getPage();
      const layout = config.layout || "horizontal";
      const mode = config.mode || "full";

      slides.forEach((slide, index) => {
        const svg = slide.querySelector(`.${projectionClass}`);
        if (!svg) return;

        if (index !== page) {
          svg.replaceChildren();
          return;
        }

        const slideRect = slide.getBoundingClientRect();
        const width = slideRect.width;
        const height = slideRect.height;
        if (!width || !height) return;

        svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
        svg.setAttribute("width", String(width));
        svg.setAttribute("height", String(height));

        const segments =
          mode === "simple"
            ? buildSimpleSegments(slide)
            : mode === "box"
              ? buildTextBoxSegments(slide)
              : buildSegments(slide, index, layout);
        svg.replaceChildren(...segments.map(([x1, y1, x2, y2]) => createLine(x1, y1, x2, y2)));
      });
    }

    function scheduleUpdate() {
      requestAnimationFrame(() => {
        requestAnimationFrame(update);
      });
    }

    ensureSvgs();
    scheduleUpdate();

    window.addEventListener("resize", scheduleUpdate);
    window.addEventListener("load", scheduleUpdate);

    document.querySelectorAll(`${figureSelector} img`).forEach((img) => {
      if (img.complete) return;
      img.addEventListener("load", scheduleUpdate, { once: true });
    });

    return scheduleUpdate;
  },
};
