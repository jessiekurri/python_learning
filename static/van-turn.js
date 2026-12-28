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
  return rooms.includes(current);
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
  current = adjacentRoom(Math.sign(dx));
  render();
}

let gesture = null;
let swiped = false;
document.addEventListener('pointerdown', event => {
  if (!event.isPrimary) return;
  swiped = false;
  gesture = null;
  if (event.button !== 0 || !startsInside(event)) return;
  roomStroke = null;
  gesture = {id:event.pointerId, x:event.clientX, y:event.clientY};
  event.target.setPointerCapture(event.pointerId);
}, true);
function trackSwipe(event) {
  if (!gesture || event.pointerId !== gesture.id || swiped || !canSwipe()) return;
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

// Trackpads report a stream of deltas including momentum after the fingers lift.
// A new direction or a renewed push after deceleration starts another stroke.
let roomStroke = null;
function trackRoomWheel(dx, now) {
  const speed = Math.abs(dx);
  const direction = Math.sign(dx);
  const last = roomStroke;
  const fresh = !last || now-last.time > 90;
  const renewed = !fresh && last.turned && last.coasting &&
    now-last.start > 95 && speed >= Math.max(3,last.speed*1.6);
  // A tiny reverse delta at the end of a swipe must not re-arm its tail.
  if (!fresh && last.turned) {
    if (direction !== last.direction) {
      last.reverse = (last.reverse || 0) + speed;
      last.time = now;
      if (last.reverse < 6) return;
      roomStroke = {direction,start:now,time:now,speed,peak:speed,turned:true};
      turnView(direction);
      return;
    }
    last.reverse = 0;
  }
  if (fresh || renewed || direction !== last.direction) {
    roomStroke = {direction,start:now,travel:0,peak:0,turned:false,coasting:false};
  }
  const stroke = roomStroke;
  stroke.time = now;
  stroke.speed = speed;
  stroke.peak = Math.max(speed,stroke.peak);
  if (speed < stroke.peak*.55) stroke.coasting = true;
  stroke.travel += speed;
  if (stroke.turned || stroke.travel < 6) return;
  stroke.turned = true;
  turnView(direction);
}

let distance = 0;
let wheelEnd;
let swipeDirection=0;
let lastWheelTime=-Infinity, lastSpeed=0, lastChange=-Infinity, slowing=false;
document.addEventListener('wheel', event => {
  if (!canSwipe() || event.ctrlKey || document.querySelector('dialog[open]')) return;
  if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || (!wheelEnd && !startsInside(event))) return;
  event.preventDefault();
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? scene.clientWidth : 1;
  const dx = -event.deltaX * unit;
  if (rooms.includes(current)) return trackRoomWheel(dx,event.timeStamp);
  clearTimeout(wheelEnd);
  wheelEnd = setTimeout(() => {
    scene.style.translate = '';
    wheelEnd = null;
    swipeDirection = 0;
    distance = 0;
  }, 100);
  // Trackpads can start a new stroke before the previous momentum stops.
  const now=event.timeStamp;
  const gap=now-lastWheelTime;
  const accelerating=Math.abs(dx)>Math.max(2,lastSpeed*1.4);
  if (Math.abs(dx)<lastSpeed*.8) slowing=true;
  lastSpeed=Math.abs(dx);
  lastWheelTime=now;
  if (swipeDirection===Math.sign(dx)) {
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
  swipeDirection=Math.sign(distance);
  lastChange=now;
  slowing=false;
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
