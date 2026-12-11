// Align the illustration with the complete Container bounds, including its padding.
(() => {
  const hero = document.querySelector('.enterprise-hero');
  const container = hero?.querySelector('.container');
  if (!hero || !container) return;
  function alignIllustration() {
    const heroBounds = hero.getBoundingClientRect();
    const bounds = container.getBoundingClientRect();
    const scale = heroBounds.width / hero.offsetWidth || 1;
    hero.style.setProperty('--enterprise-art-right', `${(heroBounds.right - bounds.right) / scale}px`);
    hero.style.setProperty('--enterprise-art-center', `${(bounds.top + bounds.height / 2 - heroBounds.top) / scale}px`);
  }
  const observer = new ResizeObserver(alignIllustration);
  observer.observe(hero);
  observer.observe(container);
  window.addEventListener('resize', alignIllustration);
  document.fonts.ready.then(alignIllustration);
  alignIllustration();
})();
