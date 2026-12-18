// The stack and Runs use the existing Cloud and Knowledge Pipeline controllers.
// Entrances use layout bounds, so translating a child never changes its trigger.
const desktop = SiteLayout.matchMedia('(min-width:1024px)');
const reduced = SiteLayout.matchMedia('(prefers-reduced-motion:reduce)');
const groups = [...document.querySelectorAll('.wf-page [data-reveal]')];
let observer;
const animations = new Map();

function reset(item, pending) {
  animations.get(item)?.cancel();
  animations.delete(item);
  item.classList.remove('is-card-entering');
  item.classList.toggle('is-card-pending', pending);
}

function enter(item, delay, fromRight) {
  if (!item.classList.contains('is-card-pending')) return;
  item.classList.remove('is-card-pending');
  item.classList.add('is-card-entering');
  item.style.setProperty('--card-entrance-delay', delay + 'ms');
  const animation = item.animate([
    {opacity:0, transform:fromRight ? 'translateX(128px)' : 'translateY(128px)'},
    {opacity:1, transform:'none'}
  ], {duration:750, delay, easing:'cubic-bezier(.22,1,.36,1)', fill:'both'});
  animations.set(item, animation);
  animation.onfinish = () => {
    if (animations.get(item) === animation) reset(item, false);
  };
}

function observeEntrances() {
  observer?.disconnect();
  const targets = new Map();
  for (const group of groups) {
    const right = group.dataset.reveal === 'right';
    const items = [...group.children];
    for (const item of items) reset(item, !reduced.matches);
    if (reduced.matches) continue;
    if (desktop.matches) {
      targets.set(right ? group : group.closest('section'), {items, right});
    } else {
      for (const item of items) targets.set(item, {items:[item], right});
    }
  }
  if (!targets.size) return;
  const threshold = desktop.matches ? .5 : .1;
  observer = new IntersectionObserver(entries => {
    const batches = new Map();
    for (const entry of entries) {
      const {items, right} = targets.get(entry.target);
      const bounds = entry.boundingClientRect;
      if (bounds.top >= innerHeight) {
        for (const item of items) reset(item, true);
      } else if (bounds.top < 0 && entry.intersectionRatio < threshold) {
        for (const item of items) reset(item, false);
      } else if (entry.intersectionRatio >= threshold) {
        // When several small-screen items cross together, retain their reading order.
        const group = items[0].parentElement;
        const offset = batches.get(group) || 0;
        const interval = group.children.length > 5 ? 75 : 180;
        items.forEach((item, i) => enter(item, (offset + i) * interval, right));
        batches.set(group, offset + items.length);
      }
    }
  }, {threshold:[0, threshold]});
  targets.forEach((_, target) => observer.observe(target));
}
desktop.addEventListener('change', observeEntrances);
reduced.addEventListener('change', observeEntrances);
observeEntrances();

const stackCards = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('is-card-ready');
    stackCards.unobserve(entry.target);
  }
});
document.querySelectorAll('[data-approach-copy]').forEach(card => stackCards.observe(card));
