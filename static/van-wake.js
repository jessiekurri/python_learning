const night = $('#night');
night.addEventListener('cancel', event => {
  if (night.classList.contains('waking')) event.preventDefault();
});

const restPicker=$('#rest-picker');
const dial=$('#dial');
let targetTime, dragHand;
function setHands(face,time) {
  face.querySelector('i').style.rotate=time/2+'deg';
  face.querySelector('b').style.rotate=time*6+'deg';
}
// Keep the dial continuous across midnight. Closed hours resolve to the next opening of the day.
const lastWake=()=> (timing.days-game.day)*dayMinutes+shift().start;
function wakeTarget(time) {
  const {start,end}=shift();
  const days=Math.floor((time-start)/dayMinutes);
  return time-days*dayMinutes>=end ? (days+1)*dayMinutes+start : time;
}
function previewRest(time) {
  const step=timing.restStep;
  const steps=Math.max(1,Math.round((time-game.time)/step));
  targetTime=Math.min(lastWake(),game.time+steps*step);
  const wake=wakeTarget(targetTime);
  const days=Math.floor((wake-shift().start)/dayMinutes);
  const missed=game.queue.length+game.plan.slice(game.cursor).filter(q=>q.at<wake).length;
  const label=(days?'第 '+(game.day+days)+' 天 ':'')+formatTime(wake);
  $('#wake-target').textContent=label;
  const warning=days>1 || (days && wake-days*dayMinutes>shift().open)
    ? ' · 错过的订单会计入差评' : missed?' · 错过 '+missed+' 位顾客':'';
  $('#rest-summary').textContent=(days+game.day===timing.days
    ? '到第 99 天就不能再睡了！'
    : '现在 '+formatTime(game.time)+' · '+(wake!==targetTime?'夜间休息，早上起床':days?'跨天休息':(wake-game.time)+' 分钟后'))+warning;
  dial.setAttribute('aria-valuemin',game.time+step);
  dial.setAttribute('aria-valuemax',lastWake());
  dial.setAttribute('aria-valuenow',targetTime);
  dial.setAttribute('aria-valuetext',label);
  setHands(dial,targetTime);
  $('#confirm-rest').textContent=restPicker.classList.contains('in-bed')?'开始休息':'确认调整';
}
function showRest(inBed) {
  if (game.day>=timing.days) return modal('不能再睡了！','第 '+timing.days+' 天');
  dragHand=null;
  restPicker.classList.toggle('in-bed',inBed);
  $('#wake-title span').textContent=inBed?'睡到':'调整到';
  previewRest(game.time+timing.restStep);
  restPicker.showModal();
}
function confirmRest() {
  if (!restPicker.open) return;
  const minutes=wakeTarget(targetTime)-game.time;
  restPicker.close();
  if (restPicker.classList.contains('in-bed')) return wakeUp(minutes);
  restFor(minutes);
  render(saveGame()?'时间已调整':'存档不可用，进度仅本次有效。');
}
function pointerAngle(e) {
  const r=dial.getBoundingClientRect();
  const x=e.clientX-r.left-r.width/2, y=r.top+r.height/2-e.clientY;
  return {angle:Math.atan2(x,y)*180/Math.PI, radius:Math.hypot(x,y)/r.width};
}
const arc = degrees => ((degrees%360+540)%360)-180;
dial.onpointerdown=e=>{
  if (!e.isPrimary || e.button!==0) return;
  const {angle,radius}=pointerAngle(e);
  if (radius<.05) return;
  const hour=radius<.32 && Math.abs(arc(angle-targetTime/2))<=Math.abs(arc(angle-targetTime*6))+6;
  dragHand={angle,time:targetTime,minutesPerTurn:hour?720:60};
  dial.setPointerCapture(e.pointerId);
};
dial.onpointermove=e=>{
  if (!dragHand || !dial.hasPointerCapture(e.pointerId)) return;
  const {angle,radius}=pointerAngle(e);
  if (radius<.05) return;
  dragHand.time+=arc(angle-dragHand.angle)*dragHand.minutesPerTurn/360;
  dragHand.time=Math.max(game.time+timing.restStep,Math.min(lastWake(),dragHand.time));
  dragHand.angle=angle;
  previewRest(dragHand.time);
};
dial.onlostpointercapture=()=>{dragHand=null;};
dial.onkeydown=e=>{
  const delta={ArrowLeft:-10,ArrowDown:-10,ArrowRight:10,ArrowUp:10,PageUp:60,PageDown:-60,End:lastWake(),Home:-lastWake()}[e.key];
  if (delta) {e.preventDefault();previewRest(targetTime+delta);}
};

async function wakeUp(minutes) {
  if (night.classList.contains('waking')) return;
  const ceiling = night.querySelector('.ceiling');
  const motion = !document.body.classList.contains('still') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const closed = 'ellipse(80% 0% at 50% 50%)';
  const open = 'ellipse(80% 80% at 50% 50%)';
  night.classList.add('waking');
  ceiling.style.clipPath = closed;
  if (!night.open) night.showModal();
  if (motion && minutes) {
    await ceiling.animate([{clipPath:open},{clipPath:closed}],{duration:440,easing:'ease-in'}).finished;
  }
  if (minutes) restFor(minutes);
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
}
