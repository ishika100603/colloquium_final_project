const track = document.querySelector(".concepts__track");
const slides = document.querySelectorAll(".concepts__slide");
const prevBtn = document.querySelector(".concepts__nav--prev");
const nextBtn = document.querySelector(".concepts__nav--next");

let page = 0;

const scheduleProjectionUpdate = window.PageProjections.init({
  slides,
  getPage: () => page,
  copySelector: ".concepts__copy",
  figureSelector: ".concepts__figure",
  projectionClass: "concepts__projection",
  layout: "horizontal",
  mode: "box",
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

window.conceptsPager = {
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
