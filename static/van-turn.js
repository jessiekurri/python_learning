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

// Track touch on the persistent frame. A room swap can detach the touched
// element, so do not rely on pointer capture or a final event from that element.
const roomFrame = scene.closest('main');
let finger = null;
roomFrame.addEventListener('touchstart', event => {
  finger = null;
  if (event.touches.length !== 1 || !rooms.includes(current) || document.querySelector('dialog[open]')) return;
  gesture = null;
  const touch = event.touches[0];
  finger = {x:touch.clientX, y:touch.clientY, id:touch.identifier};
  swiped = false;
}, {passive:true, capture:true});
function touchRoom(event) {
  if (!finger || !rooms.includes(current)) return;
  const touch = Array.from(event.changedTouches).find(t => t.identifier === finger.id);
  if (!touch) return;
  const dx = touch.clientX - finger.x;
  const dy = touch.clientY - finger.y;
  if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy)*.85) return;
  if (event.cancelable) event.preventDefault();
  finger = null;
  swiped = true;
  turnView(dx);
}
roomFrame.addEventListener('touchmove',touchRoom,{passive:false,capture:true});
roomFrame.addEventListener('touchend',event => {
  touchRoom(event);
  finger = null;
}, {passive:false,capture:true});
roomFrame.addEventListener('touchcancel',()=>{ finger = null; },true);

let gesture = null;
let swiped = false;
document.addEventListener('pointerdown', event => {
  if (!event.isPrimary || (event.pointerType === 'touch' && 'ontouchstart' in window && rooms.includes(current))) return;
  swiped = false;
  gesture = null;
  if (event.button !== 0 || !startsInside(event)) return;
  gesture = {id:event.pointerId, x:event.clientX, y:event.clientY};
  // The room contents are replaced during a swipe. Capture on the persistent
  // frame once dragging begins, leaving ordinary taps on their own controls.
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
  const frame = scene.closest('main');
  if (event.type === 'pointermove' && frame.isConnected && event.buttons) frame.setPointerCapture(event.pointerId);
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
document.addEventListener('lostpointercapture', event => {
  if (event.target === scene.closest('main')) endSwipe(event);
}, true);
window.addEventListener('blur', () => {
  gesture = null;
  swiped = false;
  finger = null;
  roomStroke = null;
});
document.addEventListener('click', event => {
  if (swiped && event.detail) {
    event.preventDefault();
    event.stopPropagation();
  }
  swiped = false;
}, true);

// Room navigation belongs to the active game, not the element under the
// mouse. Track real elapsed time, including when event timestamps are coarse.
let roomStroke = null;
function trackRoomWheel(event, dx) {
  if (!dx || Math.abs(event.deltaX) < Math.abs(event.deltaY)*.8) return;
  event.preventDefault();
  const now = event.timeStamp || performance.now();
  if (!roomStroke || now - roomStroke.last >= 155) {
    roomStroke = {travel:0, locked:false, lastPush:now, tail:0};
  }
  const stroke = roomStroke;
  stroke.last = now;
  if (stroke.locked) {
    if (Math.abs(dx) <= 2) {
      stroke.tail++;
      return;
    }
    const rested = stroke.tail >= 4 && now - stroke.lastPush >= 135;
    stroke.tail = 0;
    stroke.lastPush = now;
    if (!rested || Math.abs(dx) < 5) return;
    stroke.locked = false;
    stroke.travel = 0;
  }
  stroke.travel += dx;
  if (Math.abs(stroke.travel) < 5) return;
  stroke.locked = true;
  stroke.lastPush = now;
  turnView(stroke.travel);
}

let distance = 0;
let wheelEnd;
let swipeDirection=0;
let lastWheelTime=-Infinity, lastSpeed=0, lastChange=-Infinity, slowing=false;
document.addEventListener('wheel', event => {
  if (!canSwipe() || event.ctrlKey || document.querySelector('dialog[open]')) return;
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? scene.clientWidth : 1;
  const dx = -event.deltaX * unit;
  if (rooms.includes(current)) return trackRoomWheel(event,dx);
  if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || (!wheelEnd && !startsInside(event))) return;
  event.preventDefault();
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
