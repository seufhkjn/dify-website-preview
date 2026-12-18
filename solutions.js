// Change playback rate without restarting the dots' existing animation clocks.
(() => {
  const art = document.querySelector('.solutions-hero-art');
  const orbits = document.querySelector('object.solutions-hero-radiate');
  if (!art || !orbits) return;
  const motion = SiteLayout.matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = SiteLayout.matchMedia('(min-width:1024px) and (hover:hover)');
  let hovering = false;
  function update() {
    const active = hovering && desktop.matches && !motion.matches;
    art.classList.toggle('is-hovered', active);
    const animations = orbits.contentDocument?.getAnimations() ?? [];
    for (const animation of animations) animation.updatePlaybackRate(active ? 5 : 1);
  }
  art.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch') return;
    hovering = true;
    update();
  });
  art.addEventListener('pointerleave', () => { hovering = false; update(); });
  window.addEventListener('blur', () => { hovering = false; update(); });
  orbits.addEventListener('load', update);
  motion.addEventListener('change', update);
  desktop.addEventListener('change', () => { hovering = false; update(); });
  update();
})();

// Roll each case-study figure when its own row enters the viewport.
(() => {
  if (!('IntersectionObserver' in window)) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const figures = new Map();

  function figure(node) {
    const original = node.textContent;
    const visual = document.createElement('span');
    visual.setAttribute('aria-hidden', 'true');
    const draws = [];
    let frame;

    // Keep literal units and operators in place, including the + in 23+39.
    for (const part of original.split(/(\d+(?:,\d{3})*)/)) {
      if (!/^\d/.test(part)) {
        visual.append(part);
        continue;
      }
      const target = Number(part.replaceAll(',', ''));
      let place = 1;
      const cells = Array.from(part, char => {
        const cell = document.createElement('span');
        cell.textContent = char;
        visual.append(cell);
        return cell;
      });
      for (const cell of cells.reverse()) {
        const scale = place;
        if (cell.textContent === ',') {
          draws.push(progress => { cell.style.visibility = target * progress >= scale ? '' : 'hidden'; });
          continue;
        }
        place *= 10;
        cell.className = 'case-digit';
        draws.push(progress => {
          const value = target * progress;
          // Stop each reel at its final digit even when lower places are nonzero.
          const position = Math.min(value / scale, Math.floor(target / scale));
          const whole = Math.floor(position);
          const digit = whole % 10;
          cell.style.visibility = scale > 1 && value < scale ? 'hidden' : '';
          cell.dataset.roll = digit + '\n' + ((digit + 1) % 10);
          cell.style.setProperty('--roll', (whole - position) * 50 + '%');
        });
      }
    }

    function reset() {
      cancelAnimationFrame(frame);
      frame = null;
      draws.forEach(draw => draw(0));
      node.setAttribute('aria-label', original);
      node.replaceChildren(visual);
    }
    function finish() {
      cancelAnimationFrame(frame);
      // Keep the same glyph boxes at rest: merging text would reapply pair
      // kerning and move the suffix after the last frame.
      if (motion.matches) {
        node.textContent = original;
        node.removeAttribute('aria-label');
        return;
      }
      draws.forEach(draw => draw(1));
      visual.querySelectorAll('.case-digit').forEach(cell => {
        delete cell.dataset.roll;
        cell.style.removeProperty('--roll');
      });
    }
    function play() {
      if (frame != null) return;
      const start = performance.now();
      function tick(now) {
        const t = Math.max(0, (now - start) / 440);
        if (t >= 1) return finish();
        draws.forEach(draw => draw(1 - (1 - t) ** 3));
        frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }
    return { reset, finish, play };
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const item = figures.get(entry.target);
      if (motion.matches) continue;
      if (!entry.isIntersecting) item.reset();
      else if (entry.intersectionRatio >= .5) item.play();
    }
  }, { threshold: [0, .5] });
  document.querySelectorAll('.case-metric dd').forEach(node => figures.set(node, figure(node)));
  function setup() {
    observer.disconnect();
    for (const [node, item] of figures) {
      if (motion.matches) item.finish();
      else {
        item.reset();
        observer.observe(node);
      }
    }
  }
  motion.addEventListener('change', setup);
  setup();
})();
