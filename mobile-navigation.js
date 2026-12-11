// Mobile scroll direction controls visibility; menu interactions keep it visible.
const mobileNavigationMedia = SiteLayout.matchMedia('(max-width: 767px)');
let mobileNavigationScroll = window.scrollY;
let mobileNavigationTravel = 0;
let mobileNavigationFrame = 0;

function resetMobileNavigationVisibility() {
  siteHeader.classList.remove('mobile-navigation-hidden');
  mobileNavigationScroll = window.scrollY;
  mobileNavigationTravel = 0;
}

function updateMobileNavigationVisibility() {
  mobileNavigationFrame = 0;
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const scroll = Math.max(0, Math.min(window.scrollY, maxScroll));
  const delta = scroll - mobileNavigationScroll;
  mobileNavigationScroll = scroll;
  if (!mobileNavigationMedia.matches || menuToggle.getAttribute('aria-expanded') === 'true' || languageToggle.getAttribute('aria-expanded') === 'true' || scroll <= 0) {
    resetMobileNavigationVisibility();
    return;
  }
  if (!delta) return;
  mobileNavigationTravel = Math.sign(delta) === Math.sign(mobileNavigationTravel) ? mobileNavigationTravel + delta : delta;
  // Ignore small touch jitter, but respond promptly to a change of direction.
  if (Math.abs(mobileNavigationTravel) >= 6) {
    siteHeader.classList.toggle('mobile-navigation-hidden', mobileNavigationTravel > 0 && scroll > siteHeader.getBoundingClientRect().height);
    mobileNavigationTravel = 0;
  }
}

window.addEventListener('scroll', () => {
  if (!mobileNavigationFrame) mobileNavigationFrame = requestAnimationFrame(updateMobileNavigationVisibility);
}, { passive: true });
mobileNavigationMedia.addEventListener('change', resetMobileNavigationVisibility);
siteHeader.addEventListener('focusin', resetMobileNavigationVisibility);
const mobileNavigationMenuObserver = new MutationObserver(records => {
  // Outside clicks may write aria-expanded=false even when already closed.
  // Only an actual menu state change should reveal a hidden navigation bar.
  if (records.some(record => record.oldValue !== record.target.getAttribute('aria-expanded'))) {
    resetMobileNavigationVisibility();
  }
});
mobileNavigationMenuObserver.observe(menuToggle, { attributes: true, attributeFilter: ['aria-expanded'], attributeOldValue: true });
mobileNavigationMenuObserver.observe(languageToggle, { attributes: true, attributeFilter: ['aria-expanded'], attributeOldValue: true });
