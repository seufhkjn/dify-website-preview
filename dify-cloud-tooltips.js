(() => {
  const triggers = [...document.querySelectorAll('.cloud-feature-info')];
  if (!triggers.length) return;
  const tooltip = document.createElement('div');
  tooltip.className = 'cloud-pricing-tooltip';
  tooltip.id = 'cloud-pricing-tooltip';
  tooltip.setAttribute('role', 'tooltip');
  tooltip.hidden = true;
  document.body.append(tooltip);
  const desktop = SiteLayout.matchMedia('(min-width:1024px) and (hover:hover)');
  let active = null;
  let closeTimer;
  function position() {
    if (!active) return;
    const box = (active.querySelector("img") || active).getBoundingClientRect();
    const bounds = tooltip.getBoundingClientRect();
    const left = Math.max(16, Math.min(box.right - bounds.width, window.innerWidth - bounds.width - 16));
    const top = box.bottom + 12;
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
  }
  function hide() {
    clearTimeout(closeTimer);
    if (active) {
      active.setAttribute('aria-expanded', 'false');
      active.removeAttribute('aria-describedby');
    }
    active = null;
    tooltip.hidden = true;
  }
  function show(button) {
    hide();
    active = button;
    tooltip.textContent = button.dataset.tooltip;
    tooltip.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    button.setAttribute('aria-describedby', tooltip.id);
    position();
  }
  function deferHide() { closeTimer = setTimeout(hide, 120); }
  triggers.forEach(button => {
    button.addEventListener('pointerenter', event => {
      if (desktop.matches && event.pointerType !== 'touch') show(button);
    });
    button.addEventListener('pointerleave', () => { if (desktop.matches) deferHide(); });
    button.addEventListener('focus', () => { if (button.matches(':focus-visible')) show(button); });
    button.addEventListener('blur', hide);
    button.addEventListener('click', () => {
      if (active === button && !desktop.matches) hide();
      else show(button);
    });
  });
  tooltip.addEventListener('pointerenter', () => clearTimeout(closeTimer));
  tooltip.addEventListener('pointerleave', () => { if (desktop.matches) deferHide(); });
  document.addEventListener('pointerdown', event => {
    if (active && !active.contains(event.target) && !tooltip.contains(event.target)) hide();
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') hide(); });
  window.addEventListener('scroll', position, { passive:true, capture:true });
  window.addEventListener('resize', position);
  desktop.addEventListener('change', hide);
})();
