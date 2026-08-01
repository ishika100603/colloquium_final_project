const imageNumbers = [
  31, 32, 33, 34, 35, 36, 38, 39, 40, 41, 42, 43, 45, 46, 47, 48, 49, 50, 51, 52, 53, 57, 58, 59, 60,
  61, 62, 63, 64, 65, 66, 67, 68, 69, 70,
];

const grid = document.getElementById("methods-grid");

imageNumbers.forEach((number, index) => {
  const cell = document.createElement("article");
  cell.className = "methods__cell";

  const label = document.createElement("p");
  label.className = "methods__index";
  label.textContent = String(index + 1);

  const figure = document.createElement("figure");
  figure.className = "methods__figure";

  const img = document.createElement("img");
  img.src = `assets/methods/${number}.png`;
  img.alt = "";
  img.loading = index < 14 ? "eager" : "lazy";
  img.draggable = false;

  figure.appendChild(img);
  cell.appendChild(label);
  cell.appendChild(figure);
  grid.appendChild(cell);
});
