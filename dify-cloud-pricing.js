(() => {
  const toggle = document.querySelector('.cloud-billing-toggle');
  if (!toggle) return;
  const buttons = [...toggle.querySelectorAll('[data-billing]')];
  const reducedMotion = SiteLayout.matchMedia('(prefers-reduced-motion: reduce)');
  const prices = [...document.querySelectorAll('[data-annual-price]')].map(node => ({
    node, annual: Number(node.dataset.annualPrice), current: Number(node.dataset.annualPrice), frame: 0,
  }));
  let period = 'annual';
  function roll(state, target) {
    cancelAnimationFrame(state.frame);
    const node = state.node;
    node.setAttribute('aria-label', `$${target}`);
    if (reducedMotion.matches || target === state.current) {
      node.textContent = `$${target}`;
      state.current = target;
      return;
    }
    const from = state.current;
    const started = performance.now();
    const digits = String(Math.ceil(Math.max(from, target))).length;
    const visual = document.createElement('span');
    visual.className = 'cloud-price-reels';
    visual.setAttribute('aria-hidden', 'true');
    visual.append('$');
    const reels = Array.from({ length: digits }, () => {
      const reel = document.createElement('span');
      reel.className = 'cloud-price-reel';
      const track = document.createElement('span');
      track.className = 'cloud-price-track';
      track.append(document.createElement('span'), document.createElement('span'));
      reel.append(track);
      visual.append(reel);
      return { reel, track };
    });
    node.replaceChildren(visual);
    function draw(now) {
      const progress = Math.min(1, (now - started) / 440);
      const eased = 1 - (1 - progress) ** 3;
      const value = from + (target - from) * eased;
      state.current = value;
      reels.forEach(({ reel, track }, index) => {
        const place = 10 ** (digits - index - 1);
        const position = value / place;
        const whole = Math.floor(position + 1e-7);
        const digit = whole % 10;
        const fraction = position - Math.floor(position);
        const leading = index < digits - 1 && value < place;
        reel.style.width = leading ? '0px' : '';
        track.children[0].textContent = digit;
        track.children[1].textContent = (digit + 1) % 10;
        track.style.transform = `translateY(${-fraction * 50}%)`;
      });
      if (progress < 1) state.frame = requestAnimationFrame(draw);
      else {
        state.current = target;
        node.textContent = `$${target}`;
      }
    }
    state.frame = requestAnimationFrame(draw);
  }
  function select(next, focus = false) {
    if (next === period) return;
    period = next;
    toggle.dataset.period = next;
    buttons.forEach(button => {
      const checked = button.dataset.billing === next;
      button.setAttribute('aria-checked', String(checked));
      button.tabIndex = checked ? 0 : -1;
      if (checked && focus) button.focus();
    });
    document.querySelectorAll('[data-billing-unit]').forEach(node => {
      node.textContent = `Per Workspace / ${next === 'annual' ? 'Year' : 'Month'}`;
    });
    prices.forEach(state => roll(state, next === 'annual' ? state.annual : state.annual / 10));
  }
  buttons.forEach(button => {
    button.addEventListener('click', () => select(button.dataset.billing));
    button.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 'monthly' : event.key === 'End' ? 'annual' : period === 'annual' ? 'monthly' : 'annual';
      select(next, true);
    });
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) prices.forEach(state => roll(state, period === 'annual' ? state.annual : state.annual / 10));
  });
})();
