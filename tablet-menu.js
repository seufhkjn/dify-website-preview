// Tablet-specific drawer. Its content reuses the same menu data as Desktop.
const tabletDrawerMedia = SiteLayout.matchMedia('(max-width: 1023px)');
const tabletDrawer = document.createElement('section');
tabletDrawer.className = 'tablet-mega-menu';
tabletDrawer.id = 'tablet-mega-menu';
tabletDrawer.setAttribute('aria-label', 'Tablet navigation menu');
tabletDrawer.hidden = true;
tabletDrawer.inert = true;
tabletDrawer.innerHTML = '<div class="tablet-menu-layout"><div class="tablet-left-bar"><div class="tablet-menu-tabs" aria-label="Menu categories"></div><div class="tablet-menu-actions"></div></div><div class="tablet-right-region"><div class="tablet-right-bar"><ul class="tablet-menu-items"></ul></div></div></div>';
siteHeader.append(tabletDrawer);
const tabletTabs = tabletDrawer.querySelector('.tablet-menu-tabs');
const tabletItems = tabletDrawer.querySelector('.tablet-menu-items');
const tabletRightBar = tabletDrawer.querySelector('.tablet-right-bar');
const tabletFolderIcon = menuToggle.querySelector('.tablet-menu-icon');
const reducedTabletMenuMotion = SiteLayout.matchMedia('(prefers-reduced-motion: reduce)');
let tabletDrawerOpen = false;
let tabletDrawerAnimation;
let tabletDrawerGeneration = 0;
const tabletMenuButtons = new Map();
function retainTabletItemFeedback(button) {
  const group = button.classList.contains('tablet-product-item') ? tabletItems : tabletTabs;
  for (const previous of group.querySelectorAll('.is-flashing')) {
    if (previous !== button) previous.classList.remove('is-flashing');
  }
  button.classList.add('is-flashing');
}
function selectTabletCategory(label, reset = false) {
  if (!reset && tabletRightBar.dataset.category === label.toLowerCase()) return;
  tabletRightBar.dataset.category = label.toLowerCase();
  for (const [name, button] of tabletMenuButtons) {
    button.classList.remove('is-flashing');
    const selected = name === label && ['Products', 'Solutions', 'Company'].includes(label);
    button.classList.toggle('is-selected', selected);
    if (!button.href) button.setAttribute('aria-pressed', String(selected));
  }
  tabletItems.replaceChildren();
  const source = document.getElementById(`${label.toLowerCase()}-menu`);
  if (source) {
    for (const original of source.querySelectorAll('.product-item')) {
      const li = document.createElement('li');
      const destination = original.querySelector('.product-title a[href]');
      const button = document.createElement(destination ? 'a' : 'button');
      if (destination) button.href = destination.getAttribute('href');
      else button.type = 'button';
      button.className = 'tablet-product-item';
      const heading = document.createElement('span');
      heading.className = 'tablet-item-heading';
      heading.append(original.querySelector('.product-title img').cloneNode(true));
      const title = document.createElement('span');
      title.textContent = original.querySelector('.product-title span').textContent;
      heading.append(title);
      const description = document.createElement('span');
      description.className = 'tablet-item-description';
      description.textContent = original.querySelector('.product-description')?.textContent ?? '';
      button.append(heading, description);
      button.addEventListener('pointerdown', event => {
        if (event.button === 0) button.classList.add('is-pressing');
      });
      button.addEventListener('pointercancel', () => button.classList.remove('is-pressing'));
      button.addEventListener('pointerleave', () => button.classList.remove('is-pressing'));
      button.addEventListener('click', () => {
        retainTabletItemFeedback(button);
        button.classList.remove('is-pressing');
      });
      li.append(button);
      tabletItems.append(li);
    }
  }
  tabletRightBar.scrollTop = 0;
}
for (const label of ['Products', 'Solutions', 'Docs', 'Pricing', 'Company']) {
  const href = label === 'Pricing' && siteHeader.querySelector('.nav-link[href="pricing.html"]')?.href;
  const button = document.createElement(href ? 'a' : 'button');
  if (href) button.href = href;
  else button.type = 'button';
  button.className = 'tablet-menu-tab';
  button.textContent = label;
  if (!href) button.addEventListener('click', () => {
    selectTabletCategory(label);
    if (label === 'Docs') retainTabletItemFeedback(button);
  });
  tabletMenuButtons.set(label, button);
  tabletTabs.append(button);
}
const tabletActions = tabletDrawer.querySelector('.tablet-menu-actions');
for (const [label, zinc] of [['Contact Sales', true], ['Log in', true], ['Get Started', false]]) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `site-button${zinc ? ' site-button--zinc' : ''}`;
  button.textContent = label;
  tabletActions.append(button);
}
function setTabletDrawerOpen(open, immediate = false) {
  if (!tabletDrawerMedia.matches) open = false;
  if (tabletDrawerOpen === open && !immediate) return;
  const generation = ++tabletDrawerGeneration;
  const from = getComputedStyle(tabletDrawer).clipPath;
  tabletDrawerAnimation?.cancel();
  tabletDrawerOpen = open;
  if (open) {
    selectTabletCategory('Products', true);
    closeLanguage();
    tabletDrawer.hidden = false;
  }
  tabletDrawer.inert = !open;
  tabletDrawer.style.pointerEvents = open ? '' : 'none';
  siteHeader.classList.toggle('tablet-menu-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  const mobileFolder = SiteLayout.matchMedia('(max-width: 767px)').matches;
  tabletFolderIcon.src = `assets/navigation/${mobileFolder ? 'mobile-folder' : 'menu-folder'}-${open ? 'open' : 'default'}.svg?v=mobile-nav-20261130-b`;
  const to = open ? 'inset(0% 0px 0% 0px)' : 'inset(0% 0px 100% 0px)';
  tabletDrawer.style.clipPath = to;
  const finish = () => {
    if (generation === tabletDrawerGeneration && !tabletDrawerOpen) tabletDrawer.hidden = true;
  };
  if (immediate || reducedTabletMenuMotion.matches) { finish(); return; }
  tabletDrawerAnimation = tabletDrawer.animate([
    { clipPath: from === 'none' ? 'inset(0% 0px 100% 0px)' : from }, { clipPath: to },
  ], { duration: 280, easing: 'cubic-bezier(.2,.7,.3,1)' });
  tabletDrawerAnimation.finished.then(finish).catch(() => {});
}
window.tabletMenuController = {
  enabled: () => tabletDrawerMedia.matches,
  toggle: () => setTabletDrawerOpen(!tabletDrawerOpen),
  close: () => setTabletDrawerOpen(false),
};
function syncTabletDrawer() {
  setTabletDrawerOpen(false, true);
  menuToggle.setAttribute('aria-controls', tabletDrawerMedia.matches ? tabletDrawer.id : 'navigation-content');
  if (!tabletDrawerMedia.matches) tabletFolderIcon.src = 'assets/navigation/tablet-menu.svg';
}
tabletDrawerMedia.addEventListener('change', syncTabletDrawer);
syncTabletDrawer();

SiteLayout.matchMedia('(max-width: 767px)').addEventListener('change', syncTabletDrawer);
