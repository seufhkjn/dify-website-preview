/* Keep device layout policy shared by CSS, pictures and interaction controllers. */
(() => {
  const ua = navigator.userAgent;
  const touch = navigator.maxTouchPoints > 1;
  const shortSide = Math.min(screen.width, screen.height);
  const phone = /iPhone|iPod|Windows Phone|Android.*Mobile/i.test(ua);
  const ipad = !phone && (/iPad/i.test(ua) || (/Macintosh|MacIntel/i.test(`${ua} ${navigator.platform}`) && touch));
  const androidTablet = /Android/i.test(ua) && !phone && touch && shortSide >= 600;
  const touchTablet = !phone && touch && shortSide >= 600 && matchMedia('(pointer: coarse)').matches;
  const tablet = ipad || androidTablet || touchTablet;
  document.documentElement.dataset.deviceLayout = tablet ? 'tablet' : 'viewport';

  // Width gates choose the Tablet rules; actual element widths remain fluid.
  // Native media-query listeners still handle preferences such as reduced motion.
  function media(query) {
    if (!tablet) return query;
    return query.split(',').map(part => {
      let rejected = false;
      let changed = false;
      const rest = part.replace(/\(\s*(min|max)-width\s*:\s*([\d.]+)px\s*\)/gi, (_, kind, number) => {
        changed = true;
        if (kind.toLowerCase() === 'min' ? 768 < Number(number) : 768 > Number(number)) rejected = true;
        return '';
      });
      if (/\(\s*(?:any-)?hover\s*:\s*hover\s*\)/i.test(rest)) return 'not all';
      if (rejected) return 'not all';
      if (!changed) return part;
      return rest.replace(/^\s*and\s*|\s*and\s*$/gi, '').replace(/\band\s+and\b/gi, 'and').trim() || 'all';
    }).join(', ');
  }
  window.SiteLayout = {
    isTabletDevice: tablet,
    matchMedia: query => window.matchMedia(media(query)),
    isDesktop: () => !tablet && window.matchMedia('(min-width: 1024px)').matches,
  };
  if (!tablet) return;

  const processed = new WeakSet();
  function updateRules(rules) {
    for (const rule of rules) {
      if (rule.type === CSSRule.MEDIA_RULE && !processed.has(rule)) {
        rule.media.mediaText = media(rule.media.mediaText);
        processed.add(rule);
      }
      if (rule.cssRules) updateRules(rule.cssRules);
    }
  }
  function applyStyles() {
    for (const sheet of document.styleSheets) {
      // Only project-owned stylesheets are accessible; leave remote libraries alone.
      if (sheet.href && new URL(sheet.href).origin !== location.origin) continue;
      updateRules(sheet.cssRules);
    }
  }
  function applyPictures() {
    for (const source of document.querySelectorAll('picture source[media]')) {
      source.media = media(source.media);
    }
  }
  applyStyles();
  document.addEventListener('DOMContentLoaded', () => { applyStyles(); applyPictures(); });
  document.addEventListener('load', event => {
    if (event.target instanceof HTMLLinkElement && event.target.rel === 'stylesheet') applyStyles();
  }, true);
})();
