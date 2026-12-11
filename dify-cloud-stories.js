/* Quotes grow in normal flow; customer rows remain visible with fixed insets. */
(() => {
  const section = document.querySelector('.cloud-stories');
  if (!section) return;
  const desktop = SiteLayout.matchMedia('(min-width:1024px)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const cards = [...section.querySelectorAll('.cloud-story-card')].map(card => {
    const quote = card.querySelector('.cloud-story-quote span');
    return { card, quote, text:Array.from(quote.textContent), state:'pending', start:0 };
  });
  const duration = 1500;
  let frame = 0;
  function render(item, progress) {
    item.quote.textContent = item.text.slice(0, Math.floor(item.text.length * progress)).join('');
  }
  function reset(item) {
    item.state = 'pending';
    render(item, 0);
  }
  function tick(now) {
    frame = 0;
    cards.forEach(item => {
      if (item.state !== 'typing') return;
      const progress = Math.min(1, (now - item.start) / duration);
      render(item, progress);
      if (progress === 1) item.state = 'complete';
    });
    if (!frame && cards.some(item => item.state === 'typing')) frame = requestAnimationFrame(tick);
  }
  function begin(items) {
    const now = performance.now();
    items.forEach(item => { item.state = 'typing'; item.start = now; });
    if (!frame) frame = requestAnimationFrame(tick);
  }
  function check() {
    if (reduced.matches) return;
    if (section.getBoundingClientRect().top >= innerHeight) {
      cards.forEach(reset);
      return;
    }
    const rect = section.querySelector('.cloud-story-cards').getBoundingClientRect();
    const entryLine = innerHeight * (desktop.matches ? .85 : 1);
    // One shared start time and progress for all three quotes on every device.
    if (cards[0].state === 'pending' && rect.top < entryLine && rect.bottom > 0) begin(cards);
  }
  function configure() {
    cancelAnimationFrame(frame);
    frame = 0;
    cards.forEach(item => {
      reset(item);
      if (reduced.matches) { render(item, 1); item.state = 'complete'; }
    });
    check();
  }
  configure();
  document.fonts.ready.then(check);
  addEventListener('scroll', check, { passive:true });
  addEventListener('resize', check, { passive:true });
  desktop.addEventListener('change', configure);
  reduced.addEventListener('change', configure);
})();
