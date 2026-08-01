const track = document.querySelector(".lineage__track");
const slides = document.querySelectorAll(".lineage__slide");
const prevBtn = document.querySelector(".lineage__nav--prev");
const nextBtn = document.querySelector(".lineage__nav--next");

let page = 0;

const scheduleProjectionUpdate = window.PageProjections.init({
  slides,
  getPage: () => page,
  copySelector: ".lineage__copy",
  figureSelector: ".lineage__figure",
  projectionClass: "lineage__projection",
  layout: "horizontal",
  mode: document.body.classList.contains("lineage-page--historical") ? "simple" : "full",
});

function goTo(index) {
  page = Math.max(0, Math.min(slides.length - 1, index));
  track.style.transform = `translateX(-${page * 100}%)`;
  prevBtn.disabled = page === 0;
  nextBtn.disabled = page === slides.length - 1;
  scheduleProjectionUpdate();
}

prevBtn.addEventListener("click", () => goTo(page - 1));
nextBtn.addEventListener("click", () => goTo(page + 1));

window.lineagePager = {
  handleKey(event) {
    if (event.key === "ArrowRight" && page < slides.length - 1) {
      goTo(page + 1);
      return true;
    }
    if (event.key === "ArrowLeft" && page > 0) {
      goTo(page - 1);
      return true;
    }
    return false;
  },
};

track.addEventListener("transitionend", scheduleProjectionUpdate);

goTo(0);
