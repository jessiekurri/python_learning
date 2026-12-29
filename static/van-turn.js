// Capture the starting point, including the rounded corners of the scene.
const canSwipe = () => rooms.includes(current) || current==='store';
function startsInside(event) {
  if (!canSwipe() || document.querySelector('dialog[open]')) return false;
  const r = scene.closest("main").getBoundingClientRect();
  return event.clientX >= r.left && event.clientX <= r.right &&
    event.clientY >= r.top && event.clientY <= r.bottom;
}
function switchAisle(index) {
  if (index===aisle || index<0 || index>=aisles.length) return;
  const direction = Math.sign(index-aisle);
  aisle=index;
  render();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !document.body.classList.contains('still')) {
    scene.querySelector('.rack').animate([{transform:'translateX('+direction*12+'%)',opacity:.5},{transform:'none',opacity:1}],{duration:250,easing:'ease-out'});
  }
}
function canTurn(dx) {
  if (current==='store') return dx<0 ? aisle<aisles.length-1 : aisle>0;
  return rooms.includes(current) && !!adjacentRoom(-Math.sign(dx));
}
function previewTurn(dx) {
  // The camper crossfades in place. Translating before the threshold makes
  // the outgoing room snap back when the fade starts.
  if (current !== 'store') return;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    scene.style.translate = canTurn(dx) ? dx + 'px' : '';
  }
}
function turnView(dx) {
  scene.style.translate = '';
  if (!canTurn(dx)) return;
  if (current==='store') return switchAisle(aisle - Math.sign(dx));
  current = adjacentRoom(-Math.sign(dx));
  render();
}

let gesture = null;
let swiped = false;
document.addEventListener('pointerdown', event => {
  swiped = false;
  gesture = null;
  if ((event.pointerType === 'mouse' && current !== 'store') || event.button !== 0 || !event.isPrimary || !startsInside(event)) return;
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

// Distinguish a fresh push during inertia from a single speed spike.
let roomDirection = 0, roomPaused = false;
let fallingSamples = 0, pushStart = null;
let sampleGap = 16, pendingPush = false;
function freshPush(speed, gap) {
  const pause = Math.max(28, Math.min(65, sampleGap * 2.6));
  sampleGap = gap;
  // After a break, equal-speed strokes can start a new push.
  // A fading tail alone should not move the camper again.
  if (gap >= pause && Math.abs(speed - lastSpeed) <= lastSpeed * .15 && speed >= 3) return true;
  if (gap >= 24 && lastSpeed <= 1.5) roomPaused = true;
  // Momentum can fill the gap. Accept a renewed push that levels off.
  if (pushStart !== null && speed >= lastSpeed && speed >= Math.max(5, pushStart * 2)) return true;
  if (speed <= lastSpeed) {
    if (speed < lastSpeed) fallingSamples++;
    pushStart = null;
    return false;
  }
  if (roomPaused && speed >= 3) return true;
  if (fallingSamples >= 2) pushStart = lastSpeed;
  fallingSamples = 0;
  return false;
}
let distance = 0;
let wheelEnd;
let aisleDirection=0;
let lastWheelTime=-Infinity, lastSpeed=0, lastChange=-Infinity, slowing=false;
document.addEventListener('wheel', event => {
  if (!canSwipe() || event.ctrlKey || document.querySelector('dialog[open]')) return;
  if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || (!wheelEnd && !startsInside(event))) return;
  event.preventDefault();
  clearTimeout(wheelEnd);
  wheelEnd = setTimeout(() => {
    scene.style.translate = '';
    wheelEnd = null;
    roomDirection = 0;
    distance = 0;
  }, 100);
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? scene.clientWidth : 1;
  const dx = -event.deltaX * unit;
  // Trackpads can start a new stroke before the previous momentum stops.
  const now=event.timeStamp;
  const gap=now-lastWheelTime;
  const speed = Math.abs(dx);
  if (current === 'window' && roomDirection === Math.sign(dx)) {
    // Confirm only the second same-direction turn with sustained movement.
    const confirmed = pendingPush && gap < 55 && speed >= 4 && lastSpeed + speed >= 13;
    if (!confirmed) {
      pendingPush = freshPush(speed, gap);
      lastSpeed = speed;
      lastWheelTime = now;
      return;
    }
  }
  const accelerating=Math.abs(dx)>Math.max(2,lastSpeed*1.4);
  if (Math.abs(dx)<lastSpeed*.8) slowing=true;
  lastSpeed=Math.abs(dx);
  lastWheelTime=now;
  if (current==='store' && aisleDirection===Math.sign(dx)) {
    // A short burst often starts with a small delta, followed by a larger one.
    // Distinguish that ramp from a fresh swipe after a pause or deceleration.
    if ((gap<60 || (accelerating && now-lastChange<125)) && !(slowing && accelerating)) return;
  }
  if (!canTurn(dx)) {
    distance = 0;
    scene.style.translate = '';
    return;
  }
  distance += dx;
  if (Math.abs(distance) < 3) return previewTurn(distance);
  if (current==='store') { aisleDirection=Math.sign(distance); lastChange=now; slowing=false; }
  if (rooms.includes(current)) {
    pendingPush = false;
    sampleGap = 16;
    roomDirection = Math.sign(distance);
    roomPaused = false;
    fallingSamples = 0;
    pushStart = null;
  }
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
