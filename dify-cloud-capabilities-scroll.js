/* Cloud capability descriptions follow desktop scroll progress across every category. */
(() => {
  const section = document.querySelector('.cloud-capabilities');
  if (!section) return;
  const desktop = SiteLayout.matchMedia('(min-width: 1024px)');
  const reduced = SiteLayout.matchMedia('(prefers-reduced-motion: reduce)');
  let scheduled = false;

  function update() {
    scheduled = false;
    if (!desktop.matches || reduced.matches) {
      section.style.removeProperty('--capabilities-scroll-y');
      return;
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
    section.style.setProperty('--capabilities-scroll-y', `${offset}px`);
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
  new ResizeObserver(schedule).observe(section);
})();
