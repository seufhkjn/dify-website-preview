/* Marketplace retains its desktop scroll motion. */
(() => {
  const columns = [...document.querySelectorAll('.cloud-marketplace-copy')];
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


/* Benefits cards enter in document order; the note is the fourth item. */
(() => {
  const section = document.querySelector('.cloud-intro');
  const items = [...(section?.querySelectorAll('[data-benefit-entrance]') || [])];
  if (!section || !items.length) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let played = false, scheduled = false;
  const animations = new Set();
  function arm() {
    animations.forEach(a => a.cancel());
    animations.clear();
    played = false;
    items.forEach(item => item.classList.toggle('is-benefit-pending', !reduced.matches));
  }
  function update() {
    scheduled = false;
    if (reduced.matches) {
      animations.forEach(a => a.cancel()); animations.clear();
      items.forEach(item => item.classList.remove('is-benefit-pending'));
      return;
    }
    const bounds = section.getBoundingClientRect();
    if (bounds.top >= innerHeight) { if (played) arm(); return; }
    const visible = Math.max(0, Math.min(innerHeight, bounds.bottom) - Math.max(0, bounds.top));
    if (played || visible < Math.min(bounds.height / 2, innerHeight / 2)) return;
    played = true;
    const start = document.timeline.currentTime;
    items.forEach((item, index) => {
      const animation = item.animate([
        { opacity:0, transform:'translateY(128px)' },
        { opacity:1, transform:'translateY(0)' }
      ], { duration:750, delay:index * 180, easing:'cubic-bezier(.22,1,.36,1)', fill:'both' });
      animation.startTime = start;
      animations.add(animation);
      animation.onfinish = () => {
        item.classList.remove('is-benefit-pending');
        animations.delete(animation); animation.cancel();
      };
    });
  }
  function schedule() { if (!scheduled) { scheduled = true; requestAnimationFrame(update); } }
  arm(); update();
  const observer = new IntersectionObserver(schedule, { threshold:[0,.25,.5,.75,1] });
  observer.observe(section);
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  addEventListener('pageshow', schedule);
  reduced.addEventListener('change', () => { arm(); schedule(); });
})();
