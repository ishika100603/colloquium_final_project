const track = document.querySelector(".outline__track");
const slides = document.querySelectorAll(".outline__slide");
const prevBtn = document.querySelector(".outline__nav--prev");
const nextBtn = document.querySelector(".outline__nav--next");

if (track && slides.length && prevBtn && nextBtn) {
  let page = 0;

  function goTo(index) {
    page = Math.max(0, Math.min(slides.length - 1, index));
    track.style.transform = `translateX(-${page * 100}%)`;
    prevBtn.disabled = page === 0;
    nextBtn.disabled = page === slides.length - 1;
  }

  prevBtn.addEventListener("click", () => goTo(page - 1));
  nextBtn.addEventListener("click", () => goTo(page + 1));

  window.outlinePager = {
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

  goTo(0);
}
