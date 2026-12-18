import { WheelGestures } from './assets/vendor/wheel-gestures/wheel-gestures-2.3.0.esm.js';

const section = document.querySelector('.rag-retrieval');
const frame = section.querySelector('.rag-retrieval-sticky');
const panels = [...section.querySelectorAll('.rag-panel')];
const desktop = SiteLayout.matchMedia('(min-width:1024px)');
const reduced = SiteLayout.matchMedia('(prefers-reduced-motion:reduce)');
const enabled = () => desktop.matches && !reduced.matches;
const last = panels.length - 1;
let active = -1, pending = false, start = 0, step = 0;
let wheel, direction = 0;

function select(index, animate = false) {
  if (index === active) return;
  active = index;
  panels.forEach((panel, i) => {
    const shown = !enabled() || i === index;
    panel.classList.toggle('is-active', i === index);
    panel.querySelector('button').setAttribute('aria-expanded', String(shown));
    const body = panel.querySelector('.rag-expanded');
    body.hidden = !shown;
    if (shown && animate && !reduced.matches) {
      body.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
        { duration: 180, easing: 'cubic-bezier(.22,1,.36,1)' });
    }
  });
  section.dataset.active = String(index);
}

function measure() {
  section.classList.toggle('is-scroll-enabled', enabled());
  direction = 0;
  active = -1;
  select(0);
  if (!enabled()) return;
  const frameHeight = frame.getBoundingClientRect().height;
  const top = Math.min(64, window.innerHeight - frameHeight - 24);
  section.style.setProperty('--retrieval-sticky-top', `${top}px`);
  const style = getComputedStyle(section);
  const paddingTop = parseFloat(style.paddingTop);
  // Extra height belongs to the sticky travel, not to the gap after the image.
  // Keep the next section just offscreen at the final stop, allowing for rounding.
  const restingHeight = paddingTop + Math.max(
    frameHeight + parseFloat(style.paddingBottom),
    window.innerHeight - top + 1
  );
  section.style.setProperty('--retrieval-frame-height', `${restingHeight}px`);
  const bounds = section.getBoundingClientRect();
  start = window.scrollY + bounds.top - top + paddingTop;
  step = (bounds.height - restingHeight) / last;
  update();
}

function update() {
  pending = false;
  if (!enabled()) return;
  select(Math.max(0, Math.min(last, Math.round((window.scrollY - start) / step))), true);
}

function goTo(index) {
  window.scrollTo({ top: start + index * step, behavior: 'instant' });
  select(index, true);
}

function onGesture({ event, previous, isStart, isEnding, isMomentum }) {
  if (isEnding) return;
  // A trackpad swipe emits many events. Accept its first delta immediately,
  // plus separate wheel notches even when the previous fade is still running.
  const gap = previous ? event.timeStamp - previous.event.timeStamp : Infinity;
  const notch = event.deltaMode !== 0 ||
    (gap >= 40 && Math.abs(event.deltaY) >= 40 && event.deltaY === previous?.event.deltaY);
  if (isMomentum || (!isStart && !notch && gap < 80)) {
    event.preventDefault();
    return;
  }
  // Stop at the entry panel when a single long wheel event crosses the pin.
  if (window.scrollY < start - 1 || window.scrollY > start + last * step + 1) {
    event.preventDefault();
    goTo(direction > 0 ? 0 : last);
    return;
  }
  const next = active + direction;
  if (next < 0 || next > last) {
    // A scrollbar drag can leave the first or last panel between stops.
    if (Math.abs(window.scrollY - (start + active * step)) > 1) goTo(active);
    return;
  }
  event.preventDefault();
  goTo(next);
}

function onWheel(event) {
  if (!enabled() || event.defaultPrevented || !event.cancelable || event.ctrlKey || event.shiftKey ||
      !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
  const end = start + last * step;
  const distance = event.deltaY * (event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? innerHeight : 1);
  if ((window.scrollY < start - 1 && window.scrollY + distance < start - 1) ||
      (window.scrollY > end + 1 && window.scrollY + distance > end + 1)) {
    direction = 0;
    return;
  }
  const sign = Math.sign(event.deltaY);
  if (direction !== sign) {
    direction = sign;
    wheel = WheelGestures({ preventWheelAction: false, reverseSign: false });
    wheel.on('wheel', onGesture);
  }
  wheel.feedWheel(event);
}

window.addEventListener('wheel', onWheel, { passive: false });
window.addEventListener('scroll', () => {
  if (!pending) {
    pending = true;
    requestAnimationFrame(update);
  }
}, { passive: true });
panels.forEach((panel, i) => panel.querySelector('button').addEventListener('click', () => {
  if (!enabled()) return;
  direction = 0;
  goTo(i);
}));

// The first panel is open on load. Wait until it is visible to start its sweep.
const entrance = new IntersectionObserver(entries => {
  if (!entries.some(entry => entry.intersectionRatio >= 0.12)) return;
  section.classList.add('has-entered');
  entrance.disconnect();
}, { threshold: 0.12 });
entrance.observe(section.querySelector('.rag-controls'));

// Load hidden screenshots as the section approaches, before the first gesture.
const preload = new IntersectionObserver(entries => {
  if (!entries.some(entry => entry.isIntersecting)) return;
  section.querySelectorAll('img').forEach(image => { image.loading = 'eager'; });
  preload.disconnect();
}, { rootMargin: '75% 0px' });
preload.observe(section);
window.addEventListener('resize', measure);
// A preceding sticky stack can change its scroll distance after the resize event.
// Watch that section only, so our own pinning height never retriggers measurement.
const precedingStack = document.querySelector('.cloud-approaches');
if (precedingStack) new ResizeObserver(measure).observe(precedingStack);
desktop.addEventListener('change', measure);
reduced.addEventListener('change', measure);
document.fonts.ready.then(measure);
measure();
