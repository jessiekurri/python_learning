let aisle = 0;
let nextArrival = 0;
function guestCard({guest,dish}) {
  const [face,name] = guests[guest];
  const [icon,title] = recipes[dish];
  return `<div class="guest"><strong>${icon} ${title}</strong><big>${face}</big>${name}</div>`;
}
function counter() {
  const [icon,name,price,needs] = recipe();
  const ready = game.order === 'ready';
  const shop = button('supplies','前往超市');
  const prep = game.tutorial || !game.queue.length;
  const closed = game.time >= 1320;
  let display = '';
  if (closed) display = '今日已打烊';
  else if (game.tutorial) display = '今日准备中，快去补充食材吧<br>'+shop;
  else if (game.open) {
    const stocked = recipes.some(dish=>dish[3].every(key=>game.stock[key]>0));
    display = stocked ? '营业中 · 等待顾客' : '今日准备中，快去补充食材吧<br>'+shop;
  }
  else display = '欢迎回来，Mimi！<br>'+button('open','开始营业');
  const outside = prep ? `<div class="bubble">${display}</div>` :
    `<div class="line">${game.queue.map(guestCard).join('')}</div>`;
  const work = prep ? `<div class="standby">🥣　🥛　🍓</div>` :
    `<strong>${name} · $${price}</strong>
    <div class="shelf" style="grid-template-columns:repeat(${needs.length},1fr)">${needs.map(k=>{
      const [i,n] = ingredients[k];
      return button('add',`<b>${i}</b>${n} × ${game.stock[k]}`,k,ready || game.tray.includes(k));
    }).join('')}</div>
    <div class="tray"><span>${ready ? icon : game.tray.map(k=>ingredients[k][0]).join(' ') || '🥣'}</span>
    ${ready?button('serve','递给顾客'):button('make','制作','',game.tray.length < needs.length)}</div>`;
  return `<div class="awning"></div><div class="outside">${outside}</div><div class="work">${work}</div>`;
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
  repair:['PIT STOP','🛞','🧰','🔧','🚐','#8cbfce'],
  garage:['CUSTOM GARAGE','⚙️','🎨','🚐','🛠️','#bfa5ed'],
  fuel:['FUEL · 24','🛢️','⛽','⛽','🚘','#f9ad7f'],
  books:['PAPER & TALES','📚','📖','📚','🪴','#92be93'],
  bank:['MIMI BANK','🏛️','💰','🪙','🏧','#a7b9db'],
  market:['TOWN FAIR','🌽','🍎','🌻','🧺','#f18a82']
};
function destination() {
  const [key,name,,,,,label] = parked();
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
function advanceMinute() {
  if (current==='lobby' || document.hidden || document.querySelector('dialog[open]') || game.time>=1439) return;
  game.time++;
  updateClock();
  if (game.time===1320) {
    game.open = false;
    if (current==='window') render('打烊啦！可以完成手上的订单。');
    saveGame();
  }
  if (game.open && current==='window' && game.time>=nextArrival) {
    nextArrival = game.time + 4 + Math.floor(Math.random()*5);
    if (arrive()) {
      if (game.queue.length===1) render();
      else scene.querySelector('.line').insertAdjacentHTML('beforeend',guestCard(game.queue.at(-1)));
      scene.querySelector('.guest:last-child').classList.add('walking');
      saveGame();
    }
  }
  if (game.time%10===0 || game.time===1439) saveGame();
}
setInterval(advanceMinute,1000);
window.addEventListener('pagehide',()=>{ if(current!=='lobby') saveGame(); });
