function needed(key) {
  const order=hintedOrder();
  return bellGuide.data().tips && order && order.left.some(i=>recipes[i][3].includes(key)) && !game.tray.includes(key);
}
function orderTicket() {
  const order=hintedOrder();
  if (!order) return '';
  const lines=Object.entries(counts(order.left)).map(([i,n])=>{
    const [,name,,needs,minutes]=recipes[i];
    const list=Object.entries(counts(needs)).map(([k,q])=>ingredients[k][1]+(q>1?'×'+q:'')).join(' ');
    return `<div><b>${name}${n>1?' ×'+n:''} · ${minutes*n}分</b> ${list}</div>`;
  });
  return `<div class="ticket">${lines.join('')}</div>`;
}
function plating() {
  const bowl=game.made===null ? game.tray.map(k=>ingredients[k][0]).join('') || '🥣' :
    game.made<0?'💩':recipes[game.made][0];
  const plates=game.plates.map((i,slot)=>{
    const label='托盘 '+(slot+1)+' · '+(i===null?'空':recipes[i][1]);
    return `<button data-act="plate" data-key="${slot}" title="${label}" aria-label="${label}"
      aria-pressed="${game.selected===slot}">${i===null?'＋':recipes[i][0]}</button>`;
  });
  return `<div class="plating">
    <button data-act="undo" aria-label="放回最后一份食材" ${game.tray.length?'':'disabled'}>${bowl}</button>
    ${button('make','制作','',!game.tray.length)}
    <button data-act="trash" aria-label="丢弃料理" ${game.made===null && game.selected===undefined?'disabled':''}>🗑️</button>
    <div class="plates">${plates.join('')}</div></div>`;
}
function recipeStrip() {
  const order=hintedOrder();
  const help=game.open?'点铃查看食谱':'点铃查看购买清单';
  const dish=game.tray.length?matchDish(game.tray):-1;
  const time=dish>=0?'制作 '+recipes[dish][4]+' 分钟 · 交付时结算':help;
  const detail=bellGuide.data().tips && order?orderTicket():`<span class="bell-prompt">${time}</span>`;
  return bellGuide.counterBell()+detail;
}
function kitchen() {
  const crusher = `<button class="crusher" data-act="crush"
    ${game.tray.includes('ice')?'':'disabled'}><i class="blender"><em>🧊</em></i>碎冰机</button>`;
  return `<div class="kitchen"><div class="recipe-strip">${recipeStrip()}</div>
    <div class="countertop">
      <div class="icebox ${fridgeOpen?'open':''} ${aisles[0][2].some(needed)?'wanted':''}">
        <button class="fridge-toggle" data-act="fridge" aria-expanded="${fridgeOpen}">${fridgeOpen?'关门':'冰箱'}</button>
        <div class="cold-shelves" ${fridgeOpen?'':'inert'}>${aisles[0][2].map(stockObject).join('')}</div>
        <button class="door" data-act="fridge" aria-label="打开冰箱" ${fridgeOpen?'disabled':''}><span>❄</span><em>Mimi</em><i class="liner"></i></button>
      </div>
      <div class="wood-rack">${aisles[2][2].map(stockObject).join('')}</div>
      <div class="harvest">${[0,3].map(i=>`<div class="hamper">${aisles[1][2].slice(i,i+3).map(stockObject).join('')}</div>`).join('')}</div>
      ${crusher}
    </div>
    ${plating()}</div>`;
}

let fridgeOpen = false;
const portionLimit = 5;
function toggleFridge(control) {
  const fridge = control.closest('.icebox');
  fridgeOpen = !fridgeOpen;
  fridge.classList.toggle('open',fridgeOpen);
  fridge.querySelector('.cold-shelves').inert = !fridgeOpen;
  fridge.querySelector('.door').disabled = fridgeOpen;
  const toggle = fridge.querySelector('.fridge-toggle');
  toggle.textContent = fridgeOpen ? '关门' : '冰箱';
  toggle.setAttribute('aria-expanded',fridgeOpen);
}
function availableStock(key) {
  // A portion on the tray is reserved until the recipe is made.
  return Math.max(0,game.stock[key] - game.tray.filter(k=>k===key).length);
}
function portion(key) {
  return `<i>${ingredients[key][0]}</i>`;
}
function stockObject(key) {
  const label = ingredients[key][1];
  const count = availableStock(key);
  const wanted = needed(key);
  const items = portion(key).repeat(Math.min(count,portionLimit));
  return `<button data-act="add" data-key="${key}" class="${wanted?'wanted':''}"
    aria-label="${label}，可用 ${count}" ${game.made===null && count?'':'disabled'}>
    <b aria-hidden="true">${items}</b><small>${label}</small>
  </button>`;
}
function fadePortion(key) {
  if (!animateKitchen() || availableStock(key) >= portionLimit) return;
  const pile = scene.querySelector(`[data-act="add"][data-key="${key}"] b`);
  pile.insertAdjacentHTML('beforeend',portion(key));
  const departing = pile.lastElementChild;
  departing.animate([{opacity:1},{opacity:0,transform:'translateY(-9px)'}],
    {duration:310,delay:110,fill:'forwards'}).finished.then(()=>departing.remove());
}
const animateKitchen = () => !document.body.classList.contains('still') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
function needsMoreIngredients() {
  if (game.tray.length!==1 || game.made!==null) return false;
  $('footer').textContent=act('make');
  const make=scene.querySelector('[data-act=make]');
  if (animateKitchen()) make.animate([0,-4,4,-3,3,0].map(x=>({translate:x+'px 0'})),{duration:300});
  return true;
}
async function crushIce(control) {
  if (needsMoreIngredients()) return;
  control.disabled=true;
  if (animateKitchen()) {
    await control.querySelector('.blender').animate([
      {transform:'rotate(-6deg)'},{transform:'rotate(6deg)'},{transform:'rotate(-6deg)'}
    ],{duration:115,iterations:5}).finished;
  }
  if (!control.isConnected || control.closest('[inert]')) return;
  renderMadeDish();
}
function renderMadeDish() {
  const message=act('make');
  render(saveGame()?message:'存档不可用，进度仅本次有效。');
}

function deliver(control) {
  const guest=Number(control.dataset.key);
  const order=game.queue.find(q=>q.guest===guest);
  if (!order) return;
  const card=control.closest('.guest');
  const rect=card.getBoundingClientRect();
  const waiting=new Set(game.queue);
  let message;
  const wasOpen=game.open;
  if (game.made===null && game.plates.every(i=>i===null) && bellGuide.data().tips) {
    game.focus=guest;
    message=guests[guest][1]+'的食谱已显示';
  } else message=serveOrder(guest);
  if (wasOpen && !game.open) return closingTransition(message,card);
  render(saveGame()?message:'存档不可用，进度仅本次有效。');
  for (const q of game.queue) {
    if (!waiting.has(q)) scene.querySelector(`[data-act=serve][data-key="${q.guest}"]`).closest('.guest').classList.add('walking');
  }
  if (!game.queue.includes(order) && animateKitchen()) {
    const frame=scene.getBoundingClientRect();
    card.inert=true;
    card.querySelector('strong').textContent='谢谢招待！';
    Object.assign(card.style,{position:'absolute',left:rect.left-frame.left+'px',
      top:rect.top-frame.top+'px',width:rect.width+'px',pointerEvents:'none'});
    scene.append(card);
    card.animate([{opacity:1},{opacity:0,transform:'translate(-78px,4px)'}],
      {duration:500,easing:'ease-in'}).finished.then(()=>card.remove());
  }
}

// Save the settled order before fading, so leaving mid-transition is safe.
async function closingTransition(message,guest=scene.querySelector('.guest')) {
  let shade;
  const saved=saveGame();
  const main=scene.closest('main');
  const motion=animateKitchen();
  main.inert=true;
  try {
    if (motion) {
      if (guest) await guest.animate([{opacity:1},{opacity:0,transform:'translateX(-55px)'}],
        {duration:350,fill:'forwards'}).finished;
      shade=main.animate([{filter:'brightness(1)'},{filter:'brightness(0)'}],
        {duration:380,fill:'forwards',id:'closing'});
      await shade.finished;
    }
    render(saved?message+' · 今日营业结束':'存档不可用，进度仅本次有效。');
    if (motion) {
      shade.cancel();
      await main.animate([{filter:'brightness(0)'},{filter:'brightness(1)'}],
        {delay:180,duration:480,fill:'backwards'}).finished;
    }
  } finally {
    main.inert=false;
  }
}
