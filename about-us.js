(() => {
  const metrics = document.querySelector('.about-achievement .metrics');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (metrics && 'IntersectionObserver' in window) {
    const counters = Array.from(metrics.querySelectorAll('[data-count]'), element => {
      const full = element.dataset.count;
      const [, prefix, value, suffix] = full.match(/^(\D*)(\d+(?:\.\d+)?)(.*)$/);
      element.setAttribute('aria-label', full);
      const decimals = value.includes('.') ? 1 : 0;
      return progress => {
        element.textContent = progress === 1 ? full : prefix + (Number(value) * progress).toFixed(decimals) + suffix;
      };
    });
    const stacked = SiteLayout.matchMedia('(max-width: 1023px)');
    let observer;
    let frame;
    function setupCounters() {
      observer?.disconnect();
      cancelAnimationFrame(frame);
      if (motion.matches) {
        counters.forEach(update => update(1));
        return;
      }
      // On two-row layouts wait for the lower numbers before starting the shared clock.
      const threshold = stacked.matches ? .75 : .15;
      let played = false;
      observer = new IntersectionObserver(entries => {
        const entry = entries[entries.length - 1];
        if (!entry.isIntersecting) {
          cancelAnimationFrame(frame);
          played = false;
          counters.forEach(update => update(0));
          return;
        }
        if (played) return;
        const visible = entry.intersectionRect.height;
        const available = entry.rootBounds?.height ?? window.innerHeight;
        if (visible < Math.min(entry.boundingClientRect.height, available) * threshold) return;
        played = true;
        if (!stacked.matches) observer.disconnect();
        const start = performance.now();
        function count(now) {
          const t = Math.min(1, Math.max(0, (now - start) / 1200));
          counters.forEach(update => update(1 - (1 - t) ** 3));
          if (t < 1) frame = requestAnimationFrame(count);
        }
        frame = requestAnimationFrame(count);
      }, { threshold: [0, threshold] });
      observer.observe(metrics);
    }
    stacked.addEventListener('change', setupCounters);
    motion.addEventListener('change', setupCounters);
    setupCounters();
  }

  const grid = document.querySelector('.benefit-grid');
  const cards = [...grid.querySelectorAll('.benefit-card')];
  const mobile = SiteLayout.matchMedia('(max-width: 767px)');
  let active;
  function show(card) {
    if (active === card) return;
    if (active) {
      active.setAttribute('aria-expanded', 'false');
      active.querySelector('.benefit-details').setAttribute('aria-hidden', 'true');
      active.removeAttribute('aria-describedby');
    }
    active = card;
    if (card) {
      card.setAttribute('aria-expanded', 'true');
      card.querySelector('.benefit-details').setAttribute('aria-hidden', 'false');
      card.setAttribute('aria-describedby', card.getAttribute('aria-controls'));
    }
  }
  // Use the visible viewport so a moving browser toolbar doesn't shift the trigger.
  let pendingFrame;
  function updateCenter() {
    pendingFrame = null;
    if (!mobile.matches) return;
    const viewport = window.visualViewport;
    const center = viewport ? viewport.offsetTop + viewport.height / 2 : window.innerHeight / 2;
    const bounds = grid.getBoundingClientRect();
    const centered = center >= bounds.top && center < bounds.bottom && cards.find(card => {
      const rect = card.getBoundingClientRect();
      return rect.top <= center && center < rect.bottom;
    });
    show(centered || null);
  }
  function scheduleCenter() {
    if (mobile.matches && pendingFrame == null) pendingFrame = requestAnimationFrame(updateCenter);
  }
  window.addEventListener('scroll', scheduleCenter, { passive:true });
  window.addEventListener('resize', scheduleCenter);
  window.addEventListener('pageshow', scheduleCenter);
  window.visualViewport?.addEventListener('resize', scheduleCenter);
  window.visualViewport?.addEventListener('scroll', scheduleCenter);
  document.fonts.ready.then(scheduleCenter);
  mobile.addEventListener('change', () => {
    show(null);
    scheduleCenter();
  });
  scheduleCenter();

  for (const card of cards) {
    card.addEventListener('pointerenter', event => {
      if (!mobile.matches && event.pointerType === 'mouse') show(card);
    });
    card.addEventListener('pointerleave', event => {
      if (!mobile.matches && event.pointerType === 'mouse' && active === card) show(null);
    });
    card.addEventListener('click', event => {
      if (mobile.matches) {
        // Keyboard and assistive activation can bring the card into the reading position.
        if (event.detail === 0) card.scrollIntoView({ block:'center', behavior:'instant' });
        return;
      }
      if (event.pointerType === 'mouse' && active === card) return;
      show(active === card ? null : card);
    });
    card.addEventListener('blur', () => { if (!mobile.matches && active === card) show(null); });
  }
  document.addEventListener('pointerdown', event => {
    if (!mobile.matches && active && !active.contains(event.target)) show(null);
  });
  document.addEventListener('keydown', event => { if (!mobile.matches && event.key === 'Escape') show(null); });
})();
