const {capacity:tankCapacity,price:fuelPrice}=fuelRules;
const lowFuel=()=>game.fuel<tankCapacity*fuelRules.low;
const stranded=()=>game.fuel<trip('fuel').fuel;
const fuelReminder=()=> '🛎️ '+(game.fuel<tankCapacity*fuelRules.critical?'油量严重不足':'油量偏低')+
  (game.stop==='fuel'?'，请在这里加油':'，请优先前往加油站');
function fuelMeter(){
  const level=game.fuel<tankCapacity*fuelRules.critical?'critical':lowFuel()?'low':'normal';
  return `<meter class="fuel-meter" data-level="${level}" aria-label="油量" min="0" max="${tankCapacity}" value="${game.fuel}"></meter>`;
}
function requestTrip(key,surface=scene){
  if(driving || game.open) return;
  if(stranded()) return rescueVan();
  const {fuel,minutes}=trip(key);
  if(!minutes) return drive(key,surface);
  const remaining=game.fuel-fuel;
  const risk=remaining<trip('fuel',key).fuel;
  const name=stops.find(s=>s[0]===key)[1];
  const station=trip('fuel').fuel;
  const summary=`<p>${minutes} 分钟 · 消耗 ${fuel} L</p>`;
  if(remaining<0){
    bellGuide.learn('lowFuel');
    return modal('油量不足',summary+`<p>当前 ${game.fuel} L，无法前往${name}。</p>
      <p>🛎️ ${station?'请先去加油站，还需 '+station+' L。':'已在加油站旁，请先加油。'}</p>`);
  }
  const warning=risk?`<p class="fuel-warning">到达后无法开到加油站，将自动救援至加油站，另收 $${fuelRules.rescueCost}，耗时 ${fuelRules.rescueMinutes} 分钟。余额不足的部分计入欠款。</p>`:
    remaining<tankCapacity*fuelRules.low && key!=='fuel'?'<p class="fuel-warning">🛎️ 抵达后油量偏低，建议先去加油站。</p>':'';
  modal('前往'+name,summary+`<p>油量 ${game.fuel} L → 预计剩余 ${remaining} L</p>`+warning+
    '<div class="trip-actions"><button class="cancel-trip">取消</button><button class="confirm-trip">确认出发</button></div>');
  bag.querySelector('.cancel-trip').onclick=()=>bag.close();
  bag.querySelector('.confirm-trip').onclick=()=>{
    bag.close();
    if(surface===scene || desktop.open) drive(key,surface);
  };
}
async function rescueVan(){
  if(!stranded() || driving) return;
  driving=true;
  if(desktop.open) desktop.close();
  const {rescueCost,rescueMinutes,rescueLevel}=fuelRules;
  const owed=Math.max(0,rescueCost-game.cash);
  game.cash=Math.max(0,game.cash-rescueCost);
  if(owed) game.debt=(game.debt||0)+owed;
  game.stop='fuel';
  game.fuel=Math.round(tankCapacity*rescueLevel);
  current='cockpit';
  advanceTime(rescueMinutes);
  if(!game.finished) current='cockpit';
  bellGuide.learn('lowFuel');
  const saved=saveGame();
  const overlay=$('#rescue');
  overlay.innerHTML=`你的房车没油了，只好呼叫了道路救援服务
    <small>救援费 $${rescueCost}${owed?'（欠款 $'+owed+'）':''} · ${rescueMinutes} 分钟 · 已恢复至 ${game.fuel} L</small>`;
  overlay.oncancel=e=>e.preventDefault();
  overlay.showModal();
  const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches && !document.body.classList.contains('still');
  try {
    if(motion) await overlay.animate([{opacity:0},{opacity:1}],300).finished;
    render(saved?'已送至加油站旁 · 救援费 $'+rescueCost+' · '+rescueMinutes+' 分钟':'进度仅本次有效。');
    await new Promise(resolve=>setTimeout(resolve,1800));
    if(motion) await overlay.animate([{opacity:1},{opacity:0}],350).finished;
  } finally {
    overlay.close();
    driving=false;
  }
}
function chooseFuel(pin){
  const room=tankCapacity-game.fuel;
  if(!room || game.cash<fuelPrice){
    scene.querySelector('.quote').textContent=room?'余额不足，至少需要 $'+fuelPrice.toFixed(2)+' 才能加 1 L。':'目前油箱已满。';
    return;
  }
  modal('补充燃油',`<div class="fuel-picker">
    <p>当前 ${game.fuel} / ${tankCapacity} L · 最多加 ${room} L</p>
    <p>$${fuelPrice.toFixed(2)} / L · ${timing.costs.fuel} 分钟 · 余额 $${game.cash}</p>
    <label>加油量 <input type="number" inputmode="numeric" min="1" step="1" max="${room}" placeholder="升数"> L</label>
    <div><button value="10">+10 L</button><button value="20">+20 L</button><button value="full">加满</button></div>
    <output aria-live="polite"></output><button class="start-fuel">开始加油</button></div>`);
  const picker=bag.querySelector('.fuel-picker');
  const input=picker.querySelector('input'),start=picker.querySelector('.start-fuel');
  function update(){
    const n=input.valueAsNumber;
    const valid=Number.isInteger(n) && n>0 && n<=room;
    start.disabled=!valid || n*fuelPrice>game.cash;
    picker.querySelector('output').textContent=valid?
      `预计 ${game.fuel+n} L · $${(n*fuelPrice).toFixed(2)}${start.disabled?' · 余额不足':''}`:
      '请输入 1–'+room+' 的整数';
  }
  input.oninput=update;
  for(const b of picker.querySelectorAll('button[value]')) b.onclick=()=>{
    input.value=b.value==='full'?room:Math.min(room,Math.max(0,Math.floor(input.valueAsNumber||0))+Number(b.value));
    update();
  };
  start.onclick=()=>{
    update();
    if(start.disabled || !pin.isConnected) return;
    bag.close();
    previewFuel(pin,input.valueAsNumber);
  };
  update();
}

function pumpDesk() {
  return `<div class="pump-desk">
    <div class="fuel-level">当前油量　${game.fuel} / ${tankCapacity} L
      ${fuelMeter()}
    </div>
    <div class="quote">$${fuelPrice.toFixed(2)} / L<br>加油 ${timing.costs.fuel} 分钟</div>
  </div>`;
}

function previewFuel(pin,litres) {
  const quote = scene.querySelector('.quote');
  pin.disabled = true;
  const studio = pin.parentElement;
  studio.insertAdjacentHTML('beforeend', `<svg class="hose" aria-hidden="true">
    <path stroke="#483645" stroke-width="9"/><path stroke="#ffcc52" stroke-width="4" stroke-dasharray="9 9"/>
  </svg>`);
  const hose = studio.querySelector('.hose');
  positionHose(pin);
  quote.innerHTML = `<div class="pump-preview">
    <div class="pump-flow">⛽<progress max="1" value="0"></progress></div>
    <output></output></div>
    <div class="pump-actions"><button class="cancel-fuel">取消</button>
    <button class="confirm-fuel" hidden>确认 · ${timing.costs.fuel} 分钟</button></div>`;
  const bar = quote.querySelector('progress');
  const output = quote.querySelector('output');
  const confirm = quote.querySelector('.confirm-fuel');
  const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.min(3500,1200+litres*150);
  const start = performance.now();
  // Only the preview changes during pumping. Leaving the scene discards this quote.
  function animate(now) {
    if (!bar.isConnected) return;
    const fraction = duration ? Math.min(1, Math.max(0,(now-start)/duration)) : 1;
    const amount = litres * fraction;
    bar.value = fraction;
    output.textContent = '+'+amount.toFixed(2)+' L × $'+fuelPrice.toFixed(2)+' = $'+(amount*fuelPrice).toFixed(2);
    if (fraction < 1) return requestAnimationFrame(animate);
    hose.remove();
    confirm.hidden = false;
    output.textContent+=' · 加至 '+(game.fuel+litres)+' L';
    $('footer').textContent = '确认后才会扣款并更新油量';
  }
  quote.querySelector('.cancel-fuel').onclick = () => render('已取消，油量和余额不变。');
  confirm.onclick = () => {
    const cost = litres * fuelPrice;
    if (!confirm.isConnected || confirm.hidden || game.cash < cost || game.fuel+litres > tankCapacity) return;
    confirm.disabled = true;
    game.cash -= cost;
    game.fuel += litres;
    advanceTime(timing.costs.fuel);
    render(saveGame() ? '加油完成 · 已加 '+litres+' L，支付 $'+cost : '进度仅本次有效。');
  };
  requestAnimationFrame(animate);
}

function positionHose(pin) {
  const hose = pin.parentElement.querySelector('.hose');
  if (!hose) return;
  const x=pin.offsetLeft, y=pin.offsetTop;
  const w=hose.clientWidth, h=hose.clientHeight;
  const edge=x<w/2 ? 0 : w;
  for (const path of hose.children) {
    path.setAttribute('d',`M${edge} ${h} Q${edge} ${y} ${x} ${y}`);
  }
}
