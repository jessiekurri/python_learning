function needed(key) {
  return game.order==='mixing' && recipe()[3].includes(key) && !game.tray.includes(key);
}
function kitchen() {
  const [icon,name,price,needs] = recipe();
  const active = game.queue.length>0;
  const ready = game.order==='ready';
  const complete = active && !ready && needs.every(k=>game.tray.includes(k));
  const slush = active && name.endsWith('冰沙');
  const ticket = active ? `<b>${name} · $${price}</b> ${needs.map(k=>
    `<span class="${needed(k)?'':'checked'}">${ingredients[k][1]}</span>`).join(' ')}` : 'MIMI　✦　甜品操作台';
  const crusher = `<button class="crusher" data-act="crush"
    ${slush && complete?'':'disabled'}><i class="blender"><em>🧊</em></i>碎冰机</button>`;
  const tray = !active ? '🥣' : ready ? icon : game.tray.map(k=>ingredients[k][0]).join('') || '🥣';
  const action = !active ? '' : ready ? button('serve','递给顾客') :
    slush ? (complete ? '<b>点碎冰机</b>' : '<b>取食材</b>') : button('make','制作','',!complete);
  return `<div class="kitchen"><div class="ticket">${ticket}</div>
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
    <div class="plating"><span>${tray}</span>${action}</div></div>`;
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
  return Math.max(0,game.stock[key] - Number(game.tray.includes(key)));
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
    aria-label="${label}，可用 ${count}" ${wanted && count?'':'disabled'}>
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
async function crushIce(control) {
  control.disabled=true;
  if (animateKitchen()) {
    await control.querySelector('.blender').animate([
      {transform:'rotate(-6deg)'},{transform:'rotate(6deg)'},{transform:'rotate(-6deg)'}
    ],{duration:115,iterations:5}).finished;
  }
  if (!control.isConnected || control.closest('[inert]')) return;
  const message=act('make');
  render(saveGame()?message:'存档不可用，进度仅本次有效。');
}

async function deliver(control) {
  if (game.order!=='ready') return;
  control.disabled=true;
  const guest=scene.querySelector('.guest');
  const message=act('serve');
  const saved=saveGame();
  if (guest && animateKitchen()) {
    guest.classList.add('leaving');
    guest.querySelector('strong').textContent='谢谢招待！';
    await guest.animate([
      {opacity:1,transform:'none'},
      {opacity:1,transform:'translate(-6px,-6px)',offset:.35},
      {opacity:0,transform:'translate(-78px,4px)'}
    ],{duration:640,easing:'ease-in',fill:'forwards'}).finished;
  }
  if (control.isConnected && !control.closest('[inert]')) render(saved?message:'存档不可用，进度仅本次有效。');
}
