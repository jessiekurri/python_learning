// Keep taps on the furniture and ingredients separate from horizontal swipes.
let gesture = null;
let swiped = false;
scene.addEventListener('pointerdown', event => {
  swiped = false;
  gesture = null;
  if (event.pointerType === 'mouse' || !event.isPrimary || event.button !== 0 || !['bedroom','window'].includes(current)) return;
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
  turnView(dx);
});
scene.addEventListener('click', event => {
  if (swiped && event.detail) {
    event.preventDefault();
    event.stopPropagation();
  }
  swiped = false;
}, true);

function turnView(dx) {
  if ((current === 'bedroom' && dx < 0) || (current === 'window' && dx > 0)) {
    current = dx < 0 ? 'window' : 'bedroom';
    render();
  }
}

// Trackpads report horizontal scrolling as wheel deltas, including momentum.
let distance = 0;
let turned = false;
let lastScroll = -Infinity;
scene.addEventListener('wheel', event => {
  if (!['bedroom','window'].includes(current) || event.ctrlKey ||
      Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
  event.preventDefault();
  const now = performance.now();
  if (now - lastScroll > 160) {
    distance = 0;
    turned = false;
  }
  lastScroll = now;
  if (turned) return;
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? scene.clientWidth : 1;
  distance += event.deltaX * unit;
  if (Math.abs(distance) >= 42) {
    turned = true;
    turnView(-distance);
  }
}, {passive:false});

// Anchor each paw at its toes. The long foreleg stays clipped below the counter.
function reachIngredient(target) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = scene.getBoundingClientRect();
  const x = target.left + target.width / 2 - box.left - scene.clientLeft;
  const y = target.top + target.height / 2 - box.top - scene.clientTop;
  const paw = scene.querySelector(x < scene.clientWidth / 2 ? '.left' : '.right');
  const style = getComputedStyle(paw);
  const width = parseFloat(style.width);
  const dx = x - parseFloat(style.left) - width / 2;
  const dy = y - parseFloat(style.top) - width * .4;
  const angle = Math.atan2(dx, -dy + 55);
  const rest = style.transform;
  paw.animate([
    {transform:rest},
    {transform:`translate(${dx}px,${dy}px) rotate(${angle}rad)`,offset:.38},
    {transform:`translate(${dx}px,${dy}px) rotate(${angle}rad)`,offset:.60},
    {transform:rest}
  ], {duration:520,easing:'ease-in-out'});
}
