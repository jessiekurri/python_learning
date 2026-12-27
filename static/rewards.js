(() => {
  const dialog = document.querySelector('#points-shop');
  const grid = dialog.querySelector('.reward-grid');
  const track = dialog.querySelector('.reward-track');
  const thumb = track.firstElementChild;
  let grabOffset = 0;

  function update() {
    const height = grid.clientHeight;
    if (!height) return;
    const range = grid.scrollHeight - height;
    track.hidden = range <= 0;
    const size = height * height / grid.scrollHeight;
    thumb.style.height = size + 'px';
    thumb.style.top = (range ? grid.scrollTop / range * (height - size) : 0) + 'px';

    const center = grid.getBoundingClientRect().top + height / 2;
    for (const card of grid.children) {
      const rect = card.getBoundingClientRect();
      const distance = Math.abs(rect.top + rect.height / 2 - center);
      const fade = Math.max(0, (distance - (height - rect.height) / 2) / rect.height);
      card.style.opacity = Math.max(0.24, 1 - fade);
    }
  }

  function drag(event) {
    const top = event.clientY - track.getBoundingClientRect().top - grabOffset;
    const travel = track.clientHeight - thumb.getBoundingClientRect().height;
    if (travel > 0) grid.scrollTop = top / travel * (grid.scrollHeight - grid.clientHeight);
  }

  track.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    const rect = thumb.getBoundingClientRect();
    grabOffset = event.target === thumb ? event.clientY - rect.top : rect.height / 2;
    grid.classList.add('dragging');
    track.setPointerCapture(event.pointerId);
    drag(event);
  });
  track.addEventListener('pointermove', event => {
    if (track.hasPointerCapture(event.pointerId)) drag(event);
  });
  track.addEventListener('lostpointercapture', () => grid.classList.remove('dragging'));
  grid.addEventListener('scroll', update, {passive:true});
  dialog.addEventListener('close', () => { grid.scrollTop = 0; });
  new ResizeObserver(update).observe(grid);
})();
