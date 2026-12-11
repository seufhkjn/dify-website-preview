// Desktop and Tablet interaction preview only: no routing, document locale or persistence.
const interactiveLanguagePicker = document.querySelector('.language-picker--interactive');
const languagePreviewEnabled = SiteLayout.matchMedia('(min-width: 0px)');
const languageCodeLabel = interactiveLanguagePicker.querySelector('.language-code');
const languageChoices = [...interactiveLanguagePicker.querySelectorAll('[data-code]')];
let previewLanguageCode = 'EN';
let previewLanguageLabel = 'English';
function syncPreviewLanguage() {
  languageCodeLabel.textContent = languagePreviewEnabled.matches ? previewLanguageCode : 'EN';
  languageToggle.setAttribute('aria-label', `Choose language, ${languagePreviewEnabled.matches ? previewLanguageLabel : 'English'}`);
}
function choosePreviewLanguage(choice) {
  if (!languagePreviewEnabled.matches) return;
  previewLanguageCode = choice.dataset.code;
  previewLanguageLabel = choice.dataset.label;
  for (const option of languageChoices) option.setAttribute('aria-pressed', String(option === choice));
  syncPreviewLanguage();
  closeLanguage();
  languageToggle.focus();
}
for (const choice of languageChoices) {
  choice.addEventListener('click', () => choosePreviewLanguage(choice));
  choice.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      choosePreviewLanguage(choice);
    }
  });
}
interactiveLanguagePicker.addEventListener('focusout', event => {
  if (!interactiveLanguagePicker.contains(event.relatedTarget)) closeLanguage();
});
languagePreviewEnabled.addEventListener('change', syncPreviewLanguage);

// Tablet places the language control beside the menu icon, outside the drawer.
const tabletNavigation = SiteLayout.matchMedia('(max-width: 1023px)');
const navigationRoot = document.querySelector('.navigation');
const tabletNavigationTools = document.createElement('div');
tabletNavigationTools.className = 'tablet-navigation-tools';
const navigationBrand = navigationRoot.querySelector('.brand');
const originalBrandHref = navigationBrand.getAttribute('href');
const mobileNavigationBrand = document.createElement('div');
mobileNavigationBrand.className = 'navigation-brand-controls';
const languageGlobe = languageToggle.querySelector('img:not(.language-chevron)');
const originalGlobe = languageGlobe.getAttribute('src');
function syncTabletNavigation() {
  closeLanguage();
  if (tabletNavigation.matches) {
    navigationRoot.append(tabletNavigationTools);
    tabletNavigationTools.append(menuToggle, interactiveLanguagePicker);
    const mobile = SiteLayout.matchMedia('(max-width: 767px)').matches;
    navigationRoot.prepend(mobileNavigationBrand);
    mobileNavigationBrand.append(navigationBrand, interactiveLanguagePicker);
    languageGlobe.src = `assets/navigation/${mobile ? 'mobile' : 'tablet'}-globe.svg`;
    languageGlobe.width = mobile ? 12 : 18;
    languageGlobe.height = mobile ? 12 : 18;
  } else {
    navigationRoot.prepend(navigationBrand);
    mobileNavigationBrand.remove();
    navigationRoot.insertBefore(menuToggle, navigationContent);
    navigationContent.querySelector('.utilities').append(interactiveLanguagePicker);
    tabletNavigationTools.remove();
    languageGlobe.src = originalGlobe;
    languageGlobe.width = 14.741;
    languageGlobe.height = 14.741;
  }
}
tabletNavigation.addEventListener('change', syncTabletNavigation);
syncTabletNavigation();
for (const choice of languageChoices) {
  choice.addEventListener('pointerdown', () => choice.classList.add('is-pressed'));
  choice.addEventListener('pointerup', () => choice.classList.remove('is-pressed'));
  choice.addEventListener('pointercancel', () => choice.classList.remove('is-pressed'));
  choice.addEventListener('pointerleave', () => choice.classList.remove('is-pressed'));
}

SiteLayout.matchMedia('(max-width: 767px)').addEventListener('change', syncTabletNavigation);

// The language menu takes priority over the Tablet/Mobile secondary menu.
function syncMobileLanguageBackdrop() {
  const active = tabletNavigation.matches && languageToggle.getAttribute('aria-expanded') === 'true';
  siteHeader.classList.toggle('navigation-language-open', active);
  const layout = siteHeader.querySelector('.tablet-menu-layout');
  if (layout) layout.inert = active;
}
new MutationObserver(syncMobileLanguageBackdrop).observe(languageToggle, { attributes: true, attributeFilter: ['aria-expanded'] });
SiteLayout.matchMedia('(max-width: 767px)').addEventListener('change', syncMobileLanguageBackdrop);
tabletNavigation.addEventListener('change', syncMobileLanguageBackdrop);

function syncDrawerHeaderControls() {
  const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
  interactiveLanguagePicker.inert = tabletNavigation.matches && !expanded;
  navigationBrand.inert = false;
  if (originalBrandHref !== null) {
    navigationBrand.setAttribute('href', originalBrandHref);
  } else {
    navigationBrand.removeAttribute('href');
  }
  if (tabletNavigation.matches && !expanded) closeLanguage();
}
new MutationObserver(syncDrawerHeaderControls).observe(menuToggle, { attributes: true, attributeFilter: ['aria-expanded'] });
SiteLayout.matchMedia('(max-width: 767px)').addEventListener('change', syncDrawerHeaderControls);
tabletNavigation.addEventListener('change', syncDrawerHeaderControls);
syncDrawerHeaderControls();
