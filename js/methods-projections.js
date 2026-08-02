const DOT = 5;

const CATEGORY_COLORS = {
  sketches: "#e63b3b",
  plans: "#ffffff",
  abstracts: "#45d06a",
  realistic: "#e8b840",
  sculptural: "#4d8dff",
};

const corners = ["tl", "tr", "bl", "br"];

function createSquare(x, y, size, fill) {
  const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  rect.setAttribute("x", String(x - size / 2));
  rect.setAttribute("y", String(y - size / 2));
  rect.setAttribute("width", String(size));
  rect.setAttribute("height", String(size));
  rect.setAttribute("fill", fill);
  return rect;
}

function createLine(x1, y1, x2, y2) {
  const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
  line.setAttribute("x1", String(x1));
  line.setAttribute("y1", String(y1));
  line.setAttribute("x2", String(x2));
  line.setAttribute("y2", String(y2));
  return line;
}

window.MethodsProjections = {
  DOT,

  update(grid) {
    const host = grid.closest(".methods");
    if (!host) return;

    let svg = host.querySelector(".methods__projection");
    if (!svg) {
      svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.classList.add("methods__projection");
      svg.setAttribute("aria-hidden", "true");
      host.insertBefore(svg, grid);
    }

    const hostRect = host.getBoundingClientRect();
    const width = hostRect.width;
    const height = Math.max(host.scrollHeight, hostRect.height);
    if (!width || !height) return;

    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("width", String(width));
    svg.setAttribute("height", String(height));

    const frag = document.createDocumentFragment();
    const cells = grid.querySelectorAll(".methods__cell");

    cells.forEach((cell, index) => {
      const wrap = cell.querySelector(".methods__figure-wrap");
      if (!wrap) return;

      const rect = wrap.getBoundingClientRect();
      const left = rect.left - hostRect.left;
      const right = rect.right - hostRect.left;
      const top = rect.top - hostRect.top;
      const bottom = rect.bottom - hostRect.top;

      const corner = corners[index % corners.length];
      let cx = right;
      let cy = bottom;

      if (corner === "tl") {
        cx = left;
        cy = top;
      } else if (corner === "tr") {
        cx = right;
        cy = top;
      } else if (corner === "bl") {
        cx = left;
        cy = bottom;
      }

      const edgeY = corner.startsWith("t") ? 0 : height;
      const edgeX = corner.endsWith("l") ? 0 : width;

      frag.appendChild(createLine(cx, cy, cx, edgeY));
      frag.appendChild(createLine(cx, cy, edgeX, cy));
      frag.appendChild(createSquare(cx, cy, DOT, "#ffffff"));
      frag.appendChild(createSquare((cx + edgeX) / 2, cy, DOT, "#ffffff"));
      frag.appendChild(createSquare(cx, (cy + edgeY) / 2, DOT, "#ffffff"));
      frag.appendChild(createSquare(edgeX, cy, DOT, "#ffffff"));
      frag.appendChild(createSquare(cx, edgeY, DOT, "#ffffff"));

      const category = cell.dataset.category || "abstracts";
      const color = CATEGORY_COLORS[category] || CATEGORY_COLORS.abstracts;
      frag.appendChild(createSquare(right, bottom, DOT, color));
    });

    svg.replaceChildren(frag);
  },
};
