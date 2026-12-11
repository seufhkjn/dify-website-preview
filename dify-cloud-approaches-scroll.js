import { WheelGestures } from './assets/vendor/wheel-gestures/wheel-gestures-2.3.0.esm.js';

/* Each wheel commits a complete compositor animation; reverse input retargets immediately. */
(() => {
  const section = document.querySelector('.cloud-approaches');
  const container = section?.querySelector('.cloud-approaches-container');
  const boxes = [...(section?.querySelectorAll('[data-approach-box]') || [])];
  const copies = [...(section?.querySelectorAll('[data-approach-copy]') || [])];
  if (!container || boxes.length !== 3 || copies.length !== 3) return;
  const desktop = SiteLayout.matchMedia('(min-width:1024px)');
  const reduced = SiteLayout.matchMedia('(prefers-reduced-motion:reduce)');
  const elements = [...boxes, ...copies];
  const images = boxes.map(box => box.querySelector('img'));
  const masks = boxes.map(box => box.querySelector('.cloud-approaches-mask')); 
  const running = new Set();
  let pending = false;
  let dirty = true;
  let stackDirty = true;
  let initialized = false;
  let target = 0;
  let generation = 0;
  let startScroll = 0;
  let scrollStep = 500;
  let animationDirection = 0;
  let inputDirection = 0;
  let wheelGestures;

  function createWheelInput() {
    wheelGestures?.disconnect();
    wheelGestures = WheelGestures({preventWheelAction:false, reverseSign:false});
    wheelGestures.on('wheel', onGesture);
  }
  function onGesture(state) {
    if (state.isEnding) return;
    const event = state.event;
    const direction = Math.sign(state.axisDelta[1]);
    if (!direction) return;
    if (state.isMomentum || (running.size && direction === animationDirection)) {
      event.preventDefault();
      return;
    }
    const next = target + direction;
    if (next < 0 || next > 2) return;
    event.preventDefault();
    goTo(next);
    window.scrollTo({top:startScroll + target * scrollStep, behavior:'instant'});
  }
  const phase = (stage, index) => index === 0 ? 1 : stage >= index ? 1 : 0;
  const transform = (value, index) => `translateY(${(1 - value) * (index < 3 ? 520 : 96)}px)`;

  function goTo(next, immediate = false) {
    next = Math.max(0, Math.min(2, next));
    if (!immediate && initialized && next === target) return;
    // Sample only when retargeting, including an in-flight reverse; no per-frame JS writes.
    const snapshots = immediate ? [] : elements.map(element => {
      const style = getComputedStyle(element);
      return {transform:style.transform, opacity:style.opacity};
    });
    const maskSnapshots = immediate ? [] : masks.map(mask => getComputedStyle(mask).opacity);
    const blurSnapshots = immediate ? [] : images.map(image => getComputedStyle(image).filter);
    generation += 1;
    const currentGeneration = generation;
    running.forEach(animation => animation.cancel());
    running.clear();
    animationDirection = Math.sign(next - target);
    target = next;
    initialized = true;
    section.dataset.approachActive = String(target);
    section.style.setProperty('--approaches-progress', target);
    copies.forEach((copy, i) => copy.classList.toggle('is-active', i === target));
    elements.forEach((element, index) => {
      const value = phase(target, index % 3);
      const end = {transform:transform(value, index), opacity:String(value)};
      element.style.transform = end.transform;
      element.style.opacity = end.opacity;
      element.style.visibility = value ? 'visible' : 'hidden';
      if (immediate || Number(snapshots[index].opacity) === value) return;
      element.style.visibility = 'visible';
      const animation = element.animate([snapshots[index], end], {
        duration:420, easing:'cubic-bezier(.22,1,.36,1)',
      });
      running.add(animation);
      animation.onfinish = () => {
        running.delete(animation);
        animation.cancel();
        if (generation === currentGeneration) element.style.visibility = value ? 'visible' : 'hidden';
      };
    });
    images.forEach((image, index) => {
      const filter = `blur(${index < target ? 2 : 0}px)`;
      image.style.filter = filter;
      if (immediate || blurSnapshots[index] === filter) return;
      const animation = image.animate([{filter:blurSnapshots[index]}, {filter}], {
        duration:420, easing:'cubic-bezier(.22,1,.36,1)',
      });
      running.add(animation);
      animation.onfinish = () => { running.delete(animation); animation.cancel(); };
    });
    masks.forEach((mask, index) => {
      const opacity = index < target ? .1 : 0;
      mask.style.opacity = String(opacity);
      if (immediate || Number(maskSnapshots[index]) === opacity) return;
      const animation = mask.animate([{opacity:maskSnapshots[index]}, {opacity}], {
        duration:420, easing:'cubic-bezier(.22,1,.36,1)',
      });
      running.add(animation);
      animation.onfinish = () => { running.delete(animation); animation.cancel(); };
    });
  }
  function onWheel(event) {
    if (!desktop.matches || reduced.matches || event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if (window.scrollY < startScroll - 1 || window.scrollY > startScroll + scrollStep * 2 + 1) return;
    const direction = Math.sign(event.deltaY);
    // A reversal is an explicit new direction, including when interrupting an animation.
    if (direction !== inputDirection) {
      createWheelInput();
      inputDirection = direction;
    }
    wheelGestures.feedWheel(event);
  }

  // Measure from the first box, whose position never depends on the spread.
  // The complete stack reserves the same gap regardless of the active step.
  function measureStackSpread() {
    if (!desktop.matches) {
      section.style.removeProperty('--approaches-stack-spread');
      return;
    }
    const styles = getComputedStyle(section);
    const minGap = parseFloat(styles.getPropertyValue('--approaches-stack-min-gap'));
    const maxOffset = parseFloat(styles.getPropertyValue('--approaches-stack-max-x'));
    const title = copies[0].querySelector('h3');
    const available = title.getBoundingClientRect().left - boxes[0].getBoundingClientRect().right - minGap;
    const spread = maxOffset > 0 ? Math.max(0, Math.min(1, available / maxOffset)) : 0;
    section.style.setProperty('--approaches-stack-spread', String(spread));
  }

  function update() {
    pending = false;
    if (stackDirty) { stackDirty = false; measureStackSpread(); }
    if (!desktop.matches || reduced.matches) {
      section.classList.remove('is-scroll-ready');
      section.style.removeProperty('--approaches-scroll-height');
      goTo(2, true);
      initialized = false;
      inputDirection = 0;
      dirty = true;
      return;
    }
    if (dirty) {
      dirty = false;
      const contentHeight = container.offsetHeight;
      const stickyTop = Math.max(24, (innerHeight - contentHeight) / 2);
      const styles = getComputedStyle(section);
      const paddingTop = parseFloat(styles.paddingTop);
      const paddingBottom = parseFloat(styles.paddingBottom);
      scrollStep = Math.max(500, innerHeight * .8);
      startScroll = window.scrollY + section.getBoundingClientRect().top + paddingTop - stickyTop;
      // Keep the following section below the viewport through the final Code step.
      // A subsequent outward wheel is released to normal page scrolling.
      const exitSpace = Math.max(0, innerHeight - stickyTop - contentHeight - paddingBottom);
      section.style.setProperty('--approaches-scroll-height', `${contentHeight + paddingTop + paddingBottom + scrollStep * 2 + exitSpace}px`);
      section.style.setProperty('--approaches-sticky-top', `${stickyTop}px`);
      section.classList.add('is-scroll-ready');
    }
    const next = Math.round((window.scrollY - startScroll) / scrollStep);
    goTo(next, !initialized);
  }
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(update);
  }
  function measure() { dirty = true; stackDirty = true; schedule(); }
  createWheelInput();
  window.addEventListener('wheel', onWheel, {passive:false});
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', measure);
  window.addEventListener('pageshow', measure);
  desktop.addEventListener('change', measure);
  reduced.addEventListener('change', measure);
  new ResizeObserver(measure).observe(container);
  document.fonts.ready.then(measure);
  boxes.forEach(box => box.querySelector('img').decode().catch(() => {}));
  update();
})();
