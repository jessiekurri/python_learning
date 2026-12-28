// Capture the starting point, including the rounded corners of the scene.
const inVan = () => current === 'bedroom' || current === 'window';
function startsInside(event) {
  if (!inVan() || document.querySelector('dialog[open]')) return false;
  const r = scene.closest("main").getBoundingClientRect();
  return event.clientX >= r.left && event.clientX <= r.right &&
    event.clientY >= r.top && event.clientY <= r.bottom;
}
function canTurn(dx) {
  return current === 'bedroom' ? dx < 0 : current === 'window' && dx > 0;
}
function previewTurn(dx) {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    scene.style.translate = canTurn(dx) ? dx + 'px' : '';
  }
}
function turnView(dx) {
  scene.style.translate = '';
  if (!canTurn(dx)) return;
  current = dx < 0 ? 'window' : 'bedroom';
  render();
}

let gesture = null;
let swiped = false;
document.addEventListener('pointerdown', event => {
  swiped = false;
  gesture = null;
  if (event.pointerType === 'mouse' || !event.isPrimary || !startsInside(event)) return;
  gesture = {id:event.pointerId, x:event.clientX, y:event.clientY};
  event.target.setPointerCapture(event.pointerId);
}, true);
function trackSwipe(event) {
  if (!gesture || event.pointerId !== gesture.id || swiped) return;
  const dx = event.clientX - gesture.x;
  const dy = event.clientY - gesture.y;
  if (Math.abs(dx) <= Math.abs(dy)) {
    scene.style.translate = '';
    return;
  }
  if (Math.abs(dx) < 6) return previewTurn(dx);
  gesture.moved = true;
  if (!canTurn(dx)) return;
  swiped = true;
  turnView(dx);
}
document.addEventListener('pointermove', trackSwipe, true);
function endSwipe(event) {
  if (gesture?.id !== event.pointerId) return;
  if (event.type === 'pointerup') trackSwipe(event);
  if (gesture.moved) swiped = true;
  scene.style.translate = '';
  gesture = null;
}
document.addEventListener('pointerup', endSwipe, true);
document.addEventListener('pointercancel', endSwipe, true);
document.addEventListener('click', event => {
  if (swiped && event.detail) {
    event.preventDefault();
    event.stopPropagation();
  }
  swiped = false;
}, true);

// Same-direction inertia cannot move past the end of the two-room layout.
// Accept a reverse swipe immediately, even while the trackpad is coasting.
let distance = 0;
let wheelEnd;
document.addEventListener('wheel', event => {
  if (!inVan() || event.ctrlKey || document.querySelector('dialog[open]')) return;
  if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || (!wheelEnd && !startsInside(event))) return;
  event.preventDefault();
  clearTimeout(wheelEnd);
  wheelEnd = setTimeout(() => {
    scene.style.translate = '';
    wheelEnd = null;
    distance = 0;
  }, 100);
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? scene.clientWidth : 1;
  const dx = -event.deltaX * unit;
  if (!canTurn(dx)) {
    distance = 0;
    scene.style.translate = '';
    return;
  }
  distance += dx;
  if (Math.abs(distance) < 3) return previewTurn(distance);
  turnView(distance);
  distance = 0;
}, {passive:false,capture:true});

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
