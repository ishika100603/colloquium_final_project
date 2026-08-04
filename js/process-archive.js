(function () {
  const root = document.getElementById("process-archive");
  const artworks = window.PROCESS_ARTWORKS || [];
  if (!root || !artworks.length) return;

  const base = new URL("./", document.baseURI);

  artworks.forEach((artwork, rowIndex) => {
    const row = document.createElement("section");
    row.className = "process-archive__row";
    row.setAttribute("aria-label", `Artwork ${rowIndex + 1}`);

    const track = document.createElement("div");
    track.className = "process-archive__track";

    artwork.images.forEach((src) => {
      const figure = document.createElement("figure");
      figure.className = "process-archive__cell";

      const img = document.createElement("img");
      img.src = new URL(src, base).href;
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      img.width = 336;
      img.height = 336;

      figure.appendChild(img);
      track.appendChild(figure);
    });

    row.appendChild(track);
    root.appendChild(row);
  });

  window.dispatchEvent(new CustomEvent("process-archive:ready"));
})();
