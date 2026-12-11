// Immediate Ghost Click feedback for touch, mouse and keyboard input.
(() => {
  const buttons = document.querySelectorAll('.site-button--ghost');
  let press = null;
  function clear() {
    if (press) press.button.classList.remove('is-pressed');
    press = null;
  }
  function begin(button, x, y, id) {
    clear();
    press = { button, x, y, id };
    button.classList.add('is-pressed');
  }
  function move(x, y) {
    if (press && Math.hypot(x - press.x, y - press.y) > 8) clear();
  }
  for (const button of buttons) {
    button.dataset.pressManaged = '';
    if (window.PointerEvent) {
      button.addEventListener('pointerdown', event => {
        if (event.isPrimary && event.button === 0) begin(button, event.clientX, event.clientY, event.pointerId);
      });
      button.addEventListener('pointerleave', event => {
        if (event.pointerType === 'mouse' && press?.button === button) clear();
      });
    } else {
      button.addEventListener('touchstart', event => {
        if (event.touches.length !== 1) { clear(); return; }
        const touch = event.touches[0];
        begin(button, touch.clientX, touch.clientY, touch.identifier);
      }, { passive: true });
    }
    button.addEventListener('keydown', event => {
      if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) begin(button, 0, 0, event.key);
    });
    button.addEventListener('keyup', event => {
      if (press?.id === event.key) clear();
    });
    button.addEventListener('blur', clear);
  }
  if (window.PointerEvent) {
    document.addEventListener('pointermove', event => {
      if (press?.id === event.pointerId) move(event.clientX, event.clientY);
    }, { passive: true });
    for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, event => {
      if (press?.id === event.pointerId) clear();
    });
  } else {
    document.addEventListener('touchmove', event => {
      const touch = Array.from(event.changedTouches).find(t => t.identifier === press?.id);
      if (touch) move(touch.clientX, touch.clientY);
    }, { passive: true });
    document.addEventListener('touchend', clear, { passive: true });
    document.addEventListener('touchcancel', clear, { passive: true });
  }
  window.addEventListener('scroll', clear, { passive: true, capture: true });
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', clear);
})();
