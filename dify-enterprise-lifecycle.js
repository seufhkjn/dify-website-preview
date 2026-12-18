// Move a fixed-length color ramp along the rounded rectangle's arc length.
(function startLifecycleRing() {
  const ring = document.querySelector('.enterprise-lifecycle-ring');
  if (!ring) return;
  const desktop = SiteLayout.matchMedia('(min-width:1024px)');
  if (!desktop.matches) {
    desktop.addEventListener('change', startLifecycleRing, { once: true });
    return;
  }
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  ring.replaceChildren(svg);
  const createPath = () => {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke-width', '4');
    svg.append(path);
    return path;
  };
  const base = createPath();
  base.style.stroke = 'var(--color-fill-default)';
  // Nested colored dashes produce a smooth ramp measured in path distance,
  // rather than in angles from the center of the wide rectangle.
  const ramps = Array.from({ length: 80 }, (_, index) => {
    const path = createPath();
    path.classList.add('enterprise-lifecycle-highlight');
    path.style.stroke = `color-mix(in srgb, var(--color-fill-light) ${(index + 1) / 80 * 100}%, var(--color-fill-default))`;
    return path;
  });
  let lastSize = '';
  function resize() {
    const width = ring.clientWidth;
    const height = ring.clientHeight;
    const outerRadius = parseFloat(getComputedStyle(ring).borderTopLeftRadius);
    const radius = Math.min(outerRadius - 2, (width - 4) / 2, (height - 4) / 2);
    const sizeKey = `${width}:${height}:${radius}`;
    if (!width || !height || lastSize === sizeKey) return;
    lastSize = sizeKey;
    const left = 2, top = 2, right = width - 2, bottom = height - 2;
    // Top edge -> right -> bottom -> left, so decreasing dash offset is clockwise.
    const d = `M ${left + radius} ${top} H ${right - radius} A ${radius} ${radius} 0 0 1 ${right} ${top + radius} V ${bottom - radius} A ${radius} ${radius} 0 0 1 ${right - radius} ${bottom} H ${left + radius} A ${radius} ${radius} 0 0 1 ${left} ${bottom - radius} V ${top + radius} A ${radius} ${radius} 0 0 1 ${left + radius} ${top} Z`;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    base.setAttribute('d', d);
    const perimeter = base.getTotalLength();
    svg.style.setProperty('--lifecycle-perimeter', `${perimeter}px`);
    const spread = Math.min(570, perimeter * .24);
    const center = perimeter * .36;
    ramps.forEach((path, index) => {
      const length = spread * (1 - index / ramps.length);
      path.setAttribute('d', d);
      path.setAttribute('stroke-dasharray', `${length} ${perimeter - length}`);
      path.style.setProperty('--lifecycle-offset', `${length / 2 - center}px`);
    });
  }
  new ResizeObserver(resize).observe(ring);
  window.addEventListener('resize', resize);
  resize();
})();
