/* Benefits and Marketplace copy columns share the same desktop scroll motion. */
(() => {
  const columns = [...document.querySelectorAll('.cloud-benefits, .cloud-marketplace-copy')];
  if (!columns.length) return;
  const desktop = SiteLayout.matchMedia('(min-width: 1024px)');
  const reduced = SiteLayout.matchMedia('(prefers-reduced-motion: reduce)');
  let scheduled = false;

  function update() {
    scheduled = false;
    for (const list of columns) {
      const section = list.closest('.cloud-intro, .cloud-marketplace');
      if (!desktop.matches || reduced.matches) {
        list.style.removeProperty('--benefits-scroll-y');
        continue;
      }
      // Measure the stationary section so translation cannot feed back into progress.
      const bounds = section.getBoundingClientRect();
      const halfViewport = window.innerHeight / 2;
      const distance = bounds.top + bounds.height / 2 - halfViewport;
      // At 50% section entry the column starts 128px below its resting position.
      // It climbs as one unit to the center crossing, then continues the existing parallax.
      const offset = distance >= 0
        ? 128 * Math.min(1, distance / Math.max(1, halfViewport))
        : distance * .3;
      list.style.setProperty('--benefits-scroll-y', `${offset}px`);
    }
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(update);
  }
  update();
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  desktop.addEventListener('change', schedule);
  reduced.addEventListener('change', schedule);
})();
