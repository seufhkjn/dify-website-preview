// One shared controller keeps Products, Solutions and Company mutually exclusive.
const submenuEntries = [...document.querySelectorAll('.submenu-trigger')].map(trigger => ({
  trigger,
  panel: document.getElementById(trigger.getAttribute('aria-controls')),
}));
const submenuDesktop = SiteLayout.matchMedia('(min-width: 1024px)');
let activeSubmenu = null;
let submenuCloseTimer;
let restoringSubmenuFocus = false;
function closeSubmenu(restoreFocus = false) {
  clearTimeout(submenuCloseTimer);
  const previous = activeSubmenu;
  activeSubmenu = null;
  siteHeader.classList.remove('has-submenu-open');
  for (const { trigger, panel } of submenuEntries) {
    trigger.setAttribute('aria-expanded', 'false');
    panel.hidden = true;
  }
  if (restoreFocus && previous) {
    restoringSubmenuFocus = true;
    previous.trigger.focus();
    restoringSubmenuFocus = false;
  }
}
function openSubmenu(entry) {
  clearTimeout(submenuCloseTimer);
  if (!submenuDesktop.matches) return;
  closeSubmenu();
  activeSubmenu = entry;
  entry.trigger.setAttribute('aria-expanded', 'true');
  entry.panel.hidden = false;
  siteHeader.classList.add('has-submenu-open');
  closeLanguage();
}
function scheduleSubmenuClose(entry) {
  clearTimeout(submenuCloseTimer);
  submenuCloseTimer = setTimeout(() => {
    if (activeSubmenu === entry) closeSubmenu();
  }, 160);
}
for (const entry of submenuEntries) {
  const { trigger, panel } = entry;
  trigger.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'touch') openSubmenu(entry);
  });
  trigger.addEventListener('pointerleave', () => scheduleSubmenuClose(entry));
  panel.addEventListener('pointerenter', () => clearTimeout(submenuCloseTimer));
  panel.addEventListener('pointerleave', () => scheduleSubmenuClose(entry));
  trigger.addEventListener('focus', () => {
    if (!restoringSubmenuFocus && trigger.matches(':focus-visible')) openSubmenu(entry);
  });
  trigger.addEventListener('click', () => openSubmenu(entry));
  trigger.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      openSubmenu(entry);
      if (submenuDesktop.matches) panel.focus();
    }
  });
  panel.addEventListener('click', event => {
    if (!event.target.closest('.product-title span, .product-description:not(:empty)')) closeSubmenu();
  });
}
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && activeSubmenu) {
    event.preventDefault();
    closeSubmenu(true);
  }
});
for (const control of document.querySelectorAll('.main-menu > :not(.submenu-trigger), .brand, .utilities')) {
  control.addEventListener('pointerenter', () => closeSubmenu());
  control.addEventListener('focusin', () => closeSubmenu());
}
document.addEventListener('focusin', event => {
  if (activeSubmenu && !activeSubmenu.panel.contains(event.target) && event.target !== activeSubmenu.trigger) closeSubmenu();
});
submenuDesktop.addEventListener('change', () => closeSubmenu());
