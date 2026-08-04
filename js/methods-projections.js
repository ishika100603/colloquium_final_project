window.MethodsProjections = {
  update(grid) {
    if (!grid || window.matchMedia("(max-width: 640px)").matches) return;

    let svg = grid.querySelector(".methods__projection");
    if (!svg) {
      svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.classList.add("methods__projection");
      svg.setAttribute("aria-hidden", "true");
      grid.prepend(svg);
    }

    const width = grid.offsetWidth;
    const height = grid.offsetHeight;
    if (!width || !height) return;

    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("width", String(width));
    svg.setAttribute("height", String(height));

    const cells = grid.querySelectorAll(".methods__cell");
    const nodes = [];

    function boxRelativeTo(target) {
      const gridRect = grid.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();

      return {
        left: targetRect.left - gridRect.left,
        right: targetRect.right - gridRect.left,
        top: targetRect.top - gridRect.top,
        bottom: targetRect.bottom - gridRect.top,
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

    const corners = ["tl", "tr", "bl", "br"];

    cells.forEach((cell, index) => {
      const box = boxRelativeTo(cell);
      const corner = corners[index % corners.length];
      let x;
      let y;

      if (corner === "tl") {
        x = box.left;
        y = box.top;
        nodes.push(createLine(0, y, x, y));
        nodes.push(createLine(x, 0, x, y));
        nodes.push(createSquare(0, y, 11.7));
        nodes.push(createSquare(x * 0.5, y, 10.5));
        nodes.push(createSquare(x, 0, 11.7));
        nodes.push(createSquare(x, y * 0.5, 10.5));
      } else if (corner === "tr") {
        x = box.right;
        y = box.top;
        nodes.push(createLine(x, y, width, y));
        nodes.push(createLine(x, 0, x, y));
        nodes.push(createSquare(width, y, 11.7));
        nodes.push(createSquare(x + (width - x) * 0.5, y, 10.5));
        nodes.push(createSquare(x, 0, 11.7));
        nodes.push(createSquare(x, y * 0.5, 10.5));
      } else if (corner === "bl") {
        x = box.left;
        y = box.bottom;
        nodes.push(createLine(0, y, x, y));
        nodes.push(createLine(x, y, x, height));
        nodes.push(createSquare(0, y, 11.7));
        nodes.push(createSquare(x * 0.5, y, 10.5));
        nodes.push(createSquare(x, height, 11.7));
        nodes.push(createSquare(x, y + (height - y) * 0.5, 10.5));
      } else {
        x = box.right;
        y = box.bottom;
        nodes.push(createLine(x, y, width, y));
        nodes.push(createLine(x, y, x, height));
        nodes.push(createSquare(width, y, 11.7));
        nodes.push(createSquare(x + (width - x) * 0.5, y, 10.5));
        nodes.push(createSquare(x, height, 11.7));
        nodes.push(createSquare(x, y + (height - y) * 0.5, 10.5));
      }

      nodes.push(createSquare(x, y, 12.75));
    });

    svg.replaceChildren(...nodes);
  },
};
