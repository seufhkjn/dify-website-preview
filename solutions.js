// Change playback rate without restarting the dots' existing animation clocks.
(() => {
  const art = document.querySelector('.solutions-hero-art');
  const orbits = document.querySelector('object.solutions-hero-radiate');
  if (!art || !orbits) return;
  const motion = SiteLayout.matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = SiteLayout.matchMedia('(min-width:1024px) and (hover:hover)');
  let hovering = false;
  function update() {
    const active = hovering && desktop.matches && !motion.matches;
    art.classList.toggle('is-hovered', active);
    const animations = orbits.contentDocument?.getAnimations() ?? [];
    for (const animation of animations) animation.updatePlaybackRate(active ? 5 : 1);
  }
  art.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch') return;
    hovering = true;
    update();
  });
  art.addEventListener('pointerleave', () => { hovering = false; update(); });
  window.addEventListener('blur', () => { hovering = false; update(); });
  orbits.addEventListener('load', update);
  motion.addEventListener('change', update);
  desktop.addEventListener('change', () => { hovering = false; update(); });
  update();
})();
