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

const roomPause = 200;
// Only a successful turn starts the cooldown, never a blocked or coasting sample.
let lastRoomTurn = -Infinity;
let lastRoomDir = 0;
let roomStream = null;
const roomReady = now => now - lastRoomTurn >= roomPause;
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
  if (rooms.includes(current)) {
    const dir = Math.sign(dx);
    if (dir === lastRoomDir && !roomReady(event.timeStamp)) return;
    lastRoomDir = dir;
    lastRoomTurn = event.timeStamp;
  }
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
    roomStream = null;
    distance = 0;
  }, current === 'store' ? 100 : roomPause);
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? scene.clientWidth : 1;
  const dx = -event.deltaX * unit;
  // Trackpads can start a new stroke before the previous momentum stops.
  const now=event.timeStamp;
  if (rooms.includes(current)) {
    const dir = Math.sign(dx);
    const speed = Math.abs(dx);
    if (roomStream && (now - roomStream.lastTime >= roomPause || dir !== roomStream.dir)) {
      roomStream = null;
      distance = 0;
    }
    if (roomStream) {
      roomStream.lastTime = now;
      if (!roomReady(now)) {
        // Track the settling speed during the cooldown so a strong flick
        // still decaying past 200ms cannot look like a fresh push.
        roomStream.floor = roomStream.floor * 0.5 + speed * 0.5;
        roomStream.riseCount = 0;
        roomStream.riseTravel = 0;
        return;
      }
      const floor = roomStream.floor;
      if (speed < Math.max(6, floor * 1.6)) {
        roomStream.floor = Math.min(floor, speed);
        roomStream.riseCount = 0;
        roomStream.riseTravel = 0;
        return;
      }
      // Require two sustained samples clearly above the coasting floor so
      // quantized wobble or a single spike cannot turn a second room, while
      // gradual acceleration and firm pushes still go through.
      roomStream.riseCount++;
      roomStream.riseTravel += speed - floor;
      if (roomStream.riseCount < 2 || roomStream.riseTravel < 8) return;
      roomStream = null;
      distance = 0;
    }
    if (!canTurn(dx)) {
      distance = 0;
      scene.style.translate = '';
      return;
    }
    distance += dx;
    // Allow immediate deliberate reversals while ignoring tiny lift recoil.
    const threshold = dir !== lastRoomDir && !roomReady(now) ? 6 : 3;
    if (Math.abs(distance) < threshold) return previewTurn(distance);
    lastRoomTurn = now;
    lastRoomDir = Math.sign(distance);
    roomStream = {dir:lastRoomDir, floor:speed, lastTime:now, riseCount:0, riseTravel:0};
    turnView(distance);
    distance = 0;
    return;
  }
  const gap=now-lastWheelTime;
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
