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
function previewRest(time) {
  const remaining=shift().end-game.time;
  const minutes=Math.min(remaining,Math.max(1,Math.round((time-game.time)/timing.restStep))*timing.restStep);
  targetTime=game.time+minutes;
  const missed=game.queue.length+game.plan.slice(game.cursor).filter(q=>q.at<targetTime).length;
  const label=(targetTime>=1440?'次日 ':'')+formatTime(targetTime);
  $('#wake-target').textContent=label;
  $('#rest-summary').textContent='现在 '+formatTime(game.time)+' · '+minutes+' 分钟后'+
    (missed?' · 错过 '+missed+' 位顾客':'');
  dial.setAttribute('aria-valuemin',game.time+Math.min(timing.restStep,remaining));
  dial.setAttribute('aria-valuemax',shift().end);
  dial.setAttribute('aria-valuenow',targetTime);
  dial.setAttribute('aria-valuetext',label);
  setHands(dial,targetTime);
  $('#confirm-rest').textContent=targetTime===shift().end?'结束今天':restPicker.classList.contains('in-bed')?'开始休息':'确认调整';
}
function showRest(inBed) {
  dragHand=null;
  restPicker.classList.toggle('in-bed',inBed);
  $('#wake-title span').textContent=inBed?'睡到':'调整到';
  previewRest(game.time+timing.restStep);
  restPicker.showModal();
}
function confirmRest() {
  if (!restPicker.open) return;
  const minutes=targetTime-game.time;
  restPicker.close();
  if (restPicker.classList.contains('in-bed')) return wakeUp(minutes);
  advanceTime(minutes,{rest:true});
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
  dragHand.time=Math.max(game.time+timing.restStep,Math.min(shift().end,dragHand.time));
  dragHand.angle=angle;
  previewRest(dragHand.time);
};
dial.onlostpointercapture=()=>{dragHand=null;};
dial.onkeydown=e=>{
  const delta={ArrowLeft:-10,ArrowDown:-10,ArrowRight:10,ArrowUp:10,PageUp:60,PageDown:-60,End:1440,Home:-1440}[e.key];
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
}
