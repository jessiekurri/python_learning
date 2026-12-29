const night = $('#night');
night.addEventListener('cancel', event => {
  if (night.classList.contains('waking')) event.preventDefault();
});

const restRange=$('#rest-range');
const dial=$('#dial');
function previewRest() {
  const end=Math.min(shift().end,game.time+restMinutes());
  const missed=game.queue.length+game.plan.slice(game.cursor).filter(q=>q.at<end).length;
  $('#wake-target').textContent=(end>=1440?'次日 ':'')+formatTime(end);
  $('#rest-summary').textContent='现在 '+formatTime(game.time)+' · 休息 '+(end-game.time)+' 分钟'+
    (missed?' · 错过 '+missed+' 位顾客':'');
  dial.querySelector('i').style.rotate=end/2+'deg';
  dial.querySelector('b').style.rotate=end*6+'deg';
  $('#confirm-rest').textContent=end===shift().end?'结束今天':'开始休息';
}
function showRest() {
  const remaining=shift().end-game.time;
  restRange.min=1;
  restRange.max=Math.ceil(remaining/timing.restStep);
  restRange.value=1;
  previewRest();
  night.showModal();
}
function restMinutes() {
  return Math.min(shift().end-game.time,Number(restRange.value)*timing.restStep);
}
restRange.oninput=previewRest;
function turnDial(event) {
  const r=dial.getBoundingClientRect();
  const angle=Math.atan2(event.clientX-r.left-r.width/2,r.top+r.height/2-event.clientY);
  const minute=Math.round(angle*30/Math.PI/timing.restStep)*timing.restStep;
  const now=game.time+restMinutes();
  const delta=((minute-now%60+90)%60)-30;
  restRange.value=Number(restRange.value)+Math.round(delta/timing.restStep);
  previewRest();
}
dial.onpointerdown=e=>{dial.setPointerCapture(e.pointerId);turnDial(e);};
dial.onpointermove=e=>{if (dial.hasPointerCapture(e.pointerId)) turnDial(e);};

async function wakeUp(minutes) {
  if (night.classList.contains('waking')) return;
  const ceiling = night.querySelector('.ceiling');
  const alarm = night.querySelector('.alarm');
  const motion = !document.body.classList.contains('still') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const closed = 'ellipse(80% 0% at 50% 50%)';
  const open = 'ellipse(80% 80% at 50% 50%)';
  night.classList.add('waking');
  alarm.inert = true;
  ceiling.style.clipPath = closed;
  if (!night.open) night.showModal();
  if (motion && minutes) {
    await ceiling.animate([{clipPath:open},{clipPath:closed}],{duration:440,easing:'ease-in'}).finished;
  }
  if (minutes) advanceTime(minutes,{rest:true});
  const greeting=minutes?'休息结束 · '+formatTime(game.time):'';
  render(saveGame() ? greeting : '存档不可用，进度仅本次有效。');
  night.classList.add('morning');
  ceiling.style.clipPath = open;
  if (motion) {
    await ceiling.animate([{clipPath:closed},{clipPath:open}],{
      delay:320,duration:860,fill:'backwards',easing:'ease-in-out'
    }).finished;
    night.classList.add('rising');
    await ceiling.animate([{transform:'none'},{transform:'translateY(-20%) scale(1.08)'}],
      {delay:350,duration:420,easing:'ease-in-out'}).finished;
  }
  night.close();
  night.classList.remove('waking','morning','rising');
  ceiling.style.clipPath = '';
  alarm.inert = false;
}
