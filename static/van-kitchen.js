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
      <div class="stock-row jars">${aisles[2][2].map(stockObject).join('')}</div>
      <div class="stock-row chilled">${aisles[0][2].map(stockObject).join('')}</div>
      <div class="stock-row fruit">${aisles[1][2].map(stockObject).join('')}</div>
      ${crusher}
    </div>
    <div class="plating"><span>${tray}</span>${action}</div></div>`;
}
function stockObject(key) {
  const [icon,label] = ingredients[key];
  const count = game.stock[key];
  const wanted = needed(key);
  return `<button data-act="add" data-key="${key}" class="${wanted?'wanted':''} ${count?'':'empty'}"
    aria-label="${label}，库存 ${count}" ${wanted && count?'':'disabled'}>
    <b aria-hidden="true"><i data-icon="${icon}">${icon}</i></b><small>${label}<sup>${count}</sup></small>
  </button>`;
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
