(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const grid = document.querySelector('.grid');
  const buttons = document.querySelectorAll('.corner');
  const behavior = () => reduced.matches ? 'instant' : 'smooth';

  // Touchscreens and trackpads use the browser's own scrolling.
  for (const pane of document.querySelectorAll('.rail, .grid')) {
    const vertical = pane === grid;
    const axis = vertical ? 'clientY' : 'clientX';
    const offset = vertical ? 'scrollTop' : 'scrollLeft';
    let drag;
    pane.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      drag = { start: event[axis], position: pane[offset] };
      pane.setPointerCapture(event.pointerId);
    });
    pane.addEventListener('pointermove', event => {
      if (!drag || !pane.hasPointerCapture(event.pointerId)) return;
      const delta = event[axis] - drag.start;
      if (Math.abs(delta) > 3) pane.classList.add('dragging');
      pane[offset] = drag.position - delta;
    });
    pane.addEventListener('lostpointercapture', () => {
      drag = null;
      pane.classList.remove('dragging');
    });
    pane.addEventListener('keydown', event => {
      const keys = vertical ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft','ArrowRight'];
      if (!keys.includes(event.key)) return;
      event.preventDefault();
      const direction = event.key === keys[0] ? -1 : 1;
      const step = vertical ? pane.firstElementChild.offsetHeight :
        pane.firstElementChild.offsetWidth / (pane.classList.contains('strip') ? 6 : 1);
      pane.scrollBy({[vertical ? 'top' : 'left']: step * direction, behavior:behavior()});
    });
  }

  function updateArrows() {
    const end = grid.scrollHeight - grid.clientHeight;
    buttons.forEach((button, index) => {
      const up = index === 0 ? grid.scrollTop > 2 : grid.scrollTop >= end - 2;
      if (up !== button.classList.contains('up')) {
        button.classList.toggle('up',up);
        button.setAttribute('aria-label',up ? 'Листать птиц вверх' : 'Листать птиц вниз');
      }
    });
  }
  grid.addEventListener('scroll', updateArrows, {passive:true});
  buttons.forEach(button => button.addEventListener('click', () => {
    const direction = button.classList.contains('up') ? -1 : 1;
    grid.scrollBy({top:direction * grid.firstElementChild.offsetHeight, behavior:behavior()});
  }));

  const layers = [...document.querySelectorAll('[data-depth]')];
  let pending = false;
  function paint() {
    pending = false;
    if (reduced.matches) return;
    const designWidth = document.body.clientWidth;
    const offsets = layers.map(layer => {
      const bounds = layer.parentElement.getBoundingClientRect();
      const center = bounds.top + layer.offsetTop + layer.offsetHeight / 2;
      const distance = (center - innerHeight / 2) / (innerHeight / 2 + layer.offsetHeight / 2);
      return Math.max(-1,Math.min(distance,1)) * layer.dataset.depth * Math.min(designWidth / 1550, 1.4);
    });
    layers.forEach((layer,i) => layer.style.setProperty('--dy',offsets[i].toFixed(2) + 'px'));
  }
  function queue() {
    if (!pending) requestAnimationFrame(paint);
    pending = true;
  }
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',()=>{updateArrows();queue()});
  window.addEventListener('load',queue);
  reduced.addEventListener('change',queue);
  updateArrows();
  queue();
})();
