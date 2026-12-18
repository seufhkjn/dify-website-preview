document.querySelectorAll('.cloud-intro, .cloud-marketplace').forEach(section => {
  const items = [...section.querySelectorAll('[data-card-entrance]')];
  if (!items.length) return;
  if (section.matches('.cloud-intro')) {
    const desktop = window.SiteLayout.matchMedia('(min-width: 1024px)');
    function syncCardHover() {
      for (const item of items) {
        if (item.matches('.feature-card, .text-card')) item.classList.toggle('text-card--animated', !desktop.matches);
      }
    }
    syncCardHover();
    desktop.addEventListener('change', syncCardHover);
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let played = false, scheduled = false;
  const animations = new Set();
  function arm() {
    animations.forEach(a => a.cancel());
    animations.clear();
    played = false;
    items.forEach(item => {
      item.classList.remove('is-card-entering');
      item.classList.toggle('is-card-pending', !reduced.matches);
    });
  }
  function update() {
    scheduled = false;
    if (reduced.matches) {
      animations.forEach(a => a.cancel()); animations.clear();
      items.forEach(item => item.classList.remove('is-card-pending'));
      return;
    }
    const bounds = section.getBoundingClientRect();
    if (bounds.top >= innerHeight) { if (played) arm(); return; }
    const visible = Math.max(0, Math.min(innerHeight, bounds.bottom) - Math.max(0, bounds.top));
    if (played || visible < Math.min(bounds.height / 2, innerHeight / 2)) return;
    played = true;
    const start = document.timeline.currentTime;
    items.forEach((item, index) => {
      const delay = index * 180;
      if (item.classList.contains('text-card--animated')) {
        item.style.setProperty('--card-entrance-delay', `${delay}ms`);
        item.classList.add('is-card-entering');
      }
      const animation = item.animate([
        { opacity:0, transform:'translateY(128px)' },
        { opacity:1, transform:'translateY(0)' }
      ], { duration:750, delay, easing:'cubic-bezier(.22,1,.36,1)', fill:'both' });
      animation.startTime = start;
      animations.add(animation);
      animation.onfinish = () => {
        item.classList.remove('is-card-pending', 'is-card-entering');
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
});

// The stack and carousel select their first item at load, before it is visible.
const cardEntrance = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('is-card-ready');
    cardEntrance.unobserve(entry.target);
  }
});
document.querySelectorAll('.cloud-approaches-stage .text-card--animated, .cloud-capabilities .text-card--animated')
  .forEach(card => cardEntrance.observe(card));
