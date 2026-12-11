const menuToggle = document.querySelector('.menu-toggle');
const navigationContent = document.querySelector('.navigation-content');
const languageToggle = document.querySelector('.language-toggle');
const languageOptions = document.querySelector('.language-options');
const siteHeader = document.querySelector('.site-header');
// Reserve the real header height on Tablet/Mobile; desktop remains overlaid.
const navigationSpacer = document.createElement('div');
navigationSpacer.className = 'navigation-spacer';
navigationSpacer.setAttribute('aria-hidden', 'true');
siteHeader.before(navigationSpacer);
function syncNavigationScrollOffset() {
  navigationSpacer.style.height = `${siteHeader.offsetHeight}px`;
  document.documentElement.style.scrollPaddingTop = `${siteHeader.getBoundingClientRect().height}px`;
}
syncNavigationScrollOffset();
new ResizeObserver(syncNavigationScrollOffset).observe(siteHeader);

function closeLanguage() {
  languageToggle.setAttribute('aria-expanded', 'false');
  languageOptions.hidden = true;
}
function closeNavigation() {
  if (SiteLayout.matchMedia('(max-width: 1023px)').matches && menuToggle.getAttribute('aria-expanded') === 'true') return;
  window.tabletMenuController?.close();
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Open navigation');
  navigationContent.classList.remove('is-open');
  closeLanguage();
}
const homeLogo = siteHeader.querySelector('.brand');
homeLogo.addEventListener('click', event => {
  // Preserve normal link behavior for new tabs and navigation from other pages.
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const destination = new URL(homeLogo.href, location.href);
  if (destination.origin !== location.origin || destination.pathname !== location.pathname) return;
  event.preventDefault();
  if (menuToggle.getAttribute('aria-expanded') === 'true') menuToggle.click();
  closeLanguage();
  const current = new URL(location.href);
  current.hash = '';
  history.replaceState(history.state, '', current);
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
});
menuToggle.addEventListener('click', () => {
  if (window.tabletMenuController?.enabled()) {
    window.tabletMenuController.toggle();
    return;
  }
  const open = menuToggle.getAttribute('aria-expanded') !== 'true';
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  navigationContent.classList.toggle('is-open', open);
  if (!open) closeLanguage();
});
languageToggle.addEventListener('click', () => {
  const open = languageToggle.getAttribute('aria-expanded') !== 'true';
  languageToggle.setAttribute('aria-expanded', String(open));
  languageOptions.hidden = !open;
});
document.addEventListener('click', (event) => {
  if (!event.target.closest('.language-picker')) closeLanguage();
  if (!event.target.closest('.site-header')) closeNavigation();
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!languageOptions.hidden) {
    closeLanguage();
    languageToggle.focus();
  } else if (menuToggle.getAttribute('aria-expanded') === 'true') {
    if (SiteLayout.matchMedia('(max-width: 1023px)').matches) return;
    closeNavigation();
    menuToggle.focus();
  }
});
document.querySelector('.site-header').addEventListener('focusout', (event) => {
  if (!event.currentTarget.contains(event.relatedTarget)) closeNavigation();
});
SiteLayout.matchMedia('(min-width: 1024px)').addEventListener('change', closeNavigation);
