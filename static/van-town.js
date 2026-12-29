let aisle = 0;
function guestCard(order) {
  const {guest,left,items,patience,initial}=order;
  const [face,name]=guests[guest];
  const price=items.reduce((sum,i)=>sum+recipes[i][2],0);
  const label=Object.entries(counts(left)).map(([i,n])=>recipes[i][0]+recipes[i][1]+(n>1?'×'+n:'')).join('<br>');
  return `<div class="guest">
    <button data-act="serve" data-key="${guest}" aria-pressed="${order===hintedOrder()}">
      <strong>${label}</strong><big>${face}</big>
      <small>${name} · ${items.length-left.length}/${items.length} · $${price}</small>
      <meter min="0" max="${initial}" low="${initial*.3}" optimum="${initial}" value="${patience}" aria-label="剩余耐心"></meter>
    </button></div>`;
}
function counter() {
  const shop = button('supplies','前往超市');
  const prep = game.tutorial || !game.queue.length;
  const closed = game.time >= 1320;
  let display = '';
  if (closed) display = '今日已打烊';
  else if (game.tutorial) display = '今日准备中，快去补充食材吧<br>'+shop;
  else if (game.open) {
    const stocked = game.made!==null && game.made>=0 || game.plates.some(i=>i!==null) || recipes.some(dish=>canMake(game.stock,dish[3]));
    display = stocked ? '营业中 · 等待顾客' : '今日准备中，快去补充食材吧<br>'+shop;
  }
  else display = '欢迎回来，Mimi！<br>'+button('open','开始营业');
  const outside = prep ? `<div class="bubble">${display}</div>` :
    `<div class="line">${game.queue.map(guestCard).join('')}</div>`;
  return `<div class="awning"></div><div class="outside">${outside}</div>${kitchen()}`;
}

function supermarket() {
  const [name,subtitle,keys] = aisles[aisle];
  return `<div class="market bay${aisle}">
    <div class="aisle-tabs">${aisles.map(([label],i)=>button('aisle',label,i,i===aisle)).join('')}</div>
    <div class="shop-sign"><small>✦　${subtitle}　✦</small>${name}</div>
    <div class="rack ${keys.length===8?'wide':''}">${keys.map(key=>{
      const [icon,label,cost] = ingredients[key];
      return button('buy',`<big>${icon}</big><b>${label} $${cost}</b><small>库存 ${game.stock[key]}　＋</small>`,key);
    }).join('')}</div></div>`;
}

const storefronts = {
  fashion:['MIMI · BOUTIQUE','👒','👗','🧥','👛','#f2b2bb'],
  books:['PAPER & TALES','📚','📖','📚','🪴','#92be93'],
  bank:['MIMI BANK','🏛️','💰','🪙','🏧','#a7b9db'],
  market:['TOWN FAIR','🌽','🍎','🌻','🧺','#f18a82']
};
function destination() {
  const [key,name,,,,,label] = parked();
  if(['garage','repair','fuel'].includes(key)) return workshop(key);
  const [english,a,b,c,d,color] = storefronts[key];
  return `<div class="street ${key==="market"?"fair":key}" style="--paint:${color}">
    <div class="facade"><h2>${name}<small>${english}</small></h2>
    <div class="canopy"></div>
    <div class="showcase"><span>${a} ${b}</span><i></i><span>${c} ${d}</span></div>
    </div>${button('visit',label)}</div>`;
}

function updateClock() {
  const playing = current !== 'lobby';
  const time = game?.time || 0;
  document.body.classList.toggle('evening',playing && time >= 19*60);
  $('.hud').hidden = !playing;
  $('#clock').textContent = playing ? '第 '+game.day+' 天　'+[Math.floor(time/60),time%60].map(n=>String(n).padStart(2,'0')).join(':') : '';
}
// Apply each crossed minute in order. Departures free seats before arrivals.
function advanceOrderTime(minutes, realSecond=false) {
  let changed=false;
  while (minutes>0 || realSecond) {
    if (!realSecond) {
      minutes--;
      game.time=Math.min(1439,game.time+1);
      if (game.time>=1320) game.open=false;
    }
    for (const q of [...game.queue]) {
      if (realSecond) {
        q.waitSeconds=(q.waitSeconds || 0)+1;
        if (q.waitSeconds<10) continue;
        q.waitSeconds=0;
      }
      if (--q.patience>0) continue;
      removeOrder(q,true);
      minutes+=5;
      changed=true;
    }
    if (!realSecond && game.open && game.time>=game.nextArrival) {
      game.nextArrival=game.time+5+Math.floor(Math.random()*11);
      if (arrive()) changed=true;
    }
    realSecond=false;
  }
  return changed;
}
function advanceMinute() {
  if (current==='lobby' || document.hidden || !game || driving) return;
  if (game.queue.length) {
    const tick=game.queue.some(q=>q.waitSeconds===9);
    const changed=advanceOrderTime(0,true);
    if (!tick) return;
    if (changed) render('有顾客等不及离开了。');
    else if (current==='window') {
      for (const q of game.queue) {
        const meter=scene.querySelector(`[data-act=serve][data-key="${q.guest}"] meter`);
        if (meter) meter.value=q.patience;
      }
    }
    saveGame();
    return;
  }
  if (document.querySelector('dialog[open]') || game.time>=1439) return;
  const changed=advanceOrderTime(1);
  updateClock();
  if (changed || game.time===1320) {
    render();
    scene.querySelector('.guest:last-child')?.classList.add('walking');
  }
  if (changed || game.time%10===0 || game.time===1439) saveGame();
}
setInterval(advanceMinute,1000);
window.addEventListener('pagehide',()=>{ if(current!=='lobby') saveGame(); });
