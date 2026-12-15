(() => {
  const hero = document.querySelector('.cloud-hero-art');
  const page = document.querySelector('.cloud-page');
  const reflection = page?.querySelector('.cloud-hero-reflection');
  const image = reflection?.querySelector('img');
  if (!hero || !reflection || !image) return;
  let pending = false;
  function update() {
    pending = false;
    if (!SiteLayout.isDesktop()) { reflection.hidden = true; return; }
    const art = hero.getBoundingClientRect();
    const bounds = page.getBoundingClientRect();
    // Keep the supplied aspect ratio, with a slightly larger reflected pedestal.
    // The sculpture's pedestal is centered at x=558.5 in its 1057px source canvas.
    const height = art.height * 1.2;
    const width = height * 1964 / 4436;
    image.sizes = `${Math.ceil(width)}px`;
    if (!image.hasAttribute('src')) {
      image.srcset = image.dataset.srcset;
      image.src = image.dataset.src;
    }
    const heroSection = hero.closest('.cloud-hero');
    const visibleBottom = Math.min(art.bottom - art.height * 14 / 1488,
      heroSection ? heroSection.getBoundingClientRect().bottom : Infinity);
    const pedestalCenter = art.left + art.width * 558.5 / 1057;
    const top = visibleBottom - bounds.top - 22;
    // The reflection is below the ground plane, even when its artwork is shifted up.
    const ground = heroSection ? heroSection.getBoundingClientRect().bottom : visibleBottom;
    const occludedHeight = Math.max(0, ground - bounds.top - top);
    Object.assign(reflection.style, {
      width: `${width}px`, height: `${height}px`,
      left: `${pedestalCenter - bounds.left - width / 2}px`,
      top: `${top}px`,
      clipPath: `inset(${occludedHeight}px 0 0 0)`,
    });
    reflection.hidden = false;
  }
  function schedule() { if (!pending) { pending = true; requestAnimationFrame(update); } }
  const observer = new ResizeObserver(schedule);
  observer.observe(hero);
  observer.observe(page);
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  hero.addEventListener('load', schedule);
  document.fonts.ready.then(schedule);
  schedule();
})();
