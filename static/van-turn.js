// Keep taps on the furniture and ingredients separate from horizontal swipes.
let gesture = null;
let swiped = false;
scene.addEventListener('pointerdown', event => {
  swiped = false;
  gesture = null;
  if (!event.isPrimary || event.button !== 0 || !['bedroom','window'].includes(current)) return;
  gesture = {id:event.pointerId, x:event.clientX, y:event.clientY};
  event.target.setPointerCapture(event.pointerId);
});
scene.addEventListener('pointercancel', () => { gesture = null; });
scene.addEventListener('pointerup', event => {
  if (!gesture || event.pointerId !== gesture.id) return;
  const dx = event.clientX - gesture.x;
  const dy = event.clientY - gesture.y;
  gesture = null;
  if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)*1.3) return;
  swiped = true;
  if ((current === 'bedroom' && dx < 0) || (current === 'window' && dx > 0)) {
    current = dx < 0 ? 'window' : 'bedroom';
    render();
  }
});
scene.addEventListener('click', event => {
  if (swiped && event.detail) {
    event.preventDefault();
    event.stopPropagation();
  }
  swiped = false;
}, true);
