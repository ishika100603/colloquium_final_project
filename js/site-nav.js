function getPageLinks() {
  return [...document.querySelectorAll(".topbar__nav a")].filter((link) => {
    const href = link.getAttribute("href");
    return href && href !== "#";
  });
}

function getActivePageIndex(links) {
  const activeIndex = links.findIndex((link) => link.classList.contains("topbar__link--active"));
  if (activeIndex >= 0) return activeIndex;

  const here = window.location.pathname.replace(/\/$/, "");
  return links.findIndex((link) => {
    const path = new URL(link.href, window.location.href).pathname.replace(/\/$/, "");
    return path === here || (path.endsWith("/index.html") && here.endsWith("/index.html"));
  });
}

function navigatePage(direction) {
  const links = getPageLinks();
  const index = getActivePageIndex(links);
  if (index < 0) return;

  const target = links[index + direction];
  if (target) window.location.assign(target.href);
}

document.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;

  const direction = event.key === "ArrowRight" ? 1 : -1;

  if (window.conceptsPager?.handleKey?.(event)) {
    event.preventDefault();
    return;
  }

  if (window.lineagePager?.handleKey?.(event)) {
    event.preventDefault();
    return;
  }

  if (window.outlinePager?.handleKey?.(event)) {
    event.preventDefault();
    return;
  }

  const links = getPageLinks();
  const index = getActivePageIndex(links);
  const target = index >= 0 ? links[index + direction] : null;
  if (!target) return;

  event.preventDefault();
  window.location.assign(target.href);
});
