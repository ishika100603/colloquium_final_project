const imageNumbers = [
  31, 32, 33, 34, 35, 36, 38, 39, 40, 41, 42, 43, 45, 46, 47, 48, 49, 50, 51, 52, 53, 57, 58, 59, 60,
  63, 64, 65, 66, 67, 68, 69, 70,
];

const categoryByNumber = {
  31: "sculptural",
  32: "sculptural",
  33: "realistic",
  34: "sculptural",
  35: "sculptural",
  36: "sculptural",
  38: "realistic",
  39: "realistic",
  40: "realistic",
  41: "realistic",
  42: "realistic",
  43: "abstracts",
  45: "sculptural",
  46: "sculptural",
  47: "sculptural",
  48: "sculptural",
  49: "abstracts",
  50: "realistic",
  51: "sculptural",
  52: "realistic",
  53: "realistic",
  57: "sculptural",
  58: "sculptural",
  59: "realistic",
  60: "realistic",
  63: "realistic",
  64: "abstracts",
  65: "realistic",
  66: "realistic",
  67: "abstracts",
  68: "abstracts",
  69: "abstracts",
  70: "realistic",
};

const grid = document.getElementById("methods-grid");

function getCategory(number) {
  return categoryByNumber[number] || "abstracts";
}

function scheduleProjectionUpdate() {
  if (!window.MethodsProjections) return;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      window.MethodsProjections.update(grid);
    });
  });
}

imageNumbers.forEach((number, index) => {
  const cell = document.createElement("article");
  cell.className = "methods__cell";
  cell.dataset.category = getCategory(number);

  const label = document.createElement("p");
  label.className = "methods__index";
  label.textContent = String(index + 1);

  const figureWrap = document.createElement("div");
  figureWrap.className = "methods__figure-wrap";

  const figure = document.createElement("figure");
  figure.className = "methods__figure";

  const img = document.createElement("img");
  img.src = `assets/methods/${number}.png`;
  img.alt = "";
  img.loading = index < 14 ? "eager" : "lazy";
  img.draggable = false;

  figure.appendChild(img);
  figureWrap.appendChild(figure);
  cell.appendChild(label);
  cell.appendChild(figureWrap);
  grid.appendChild(cell);

  if (!img.complete) {
    img.addEventListener("load", scheduleProjectionUpdate, { once: true });
  }
});

scheduleProjectionUpdate();
window.addEventListener("resize", scheduleProjectionUpdate);
window.addEventListener("load", scheduleProjectionUpdate);
