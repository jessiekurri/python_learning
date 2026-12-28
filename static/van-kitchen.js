let cabinet = -1;
const storageNames = ['小冰柜','水果篮','配料柜'];
const storageArt = [
  '<i class="fridge">❄</i>',
  '<i class="basket">🍓🍊🍇</i>',
  '<i class="pantry"><em></em><em></em><em></em></i>'
];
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
  const storage = storageNames.map((label,i)=>
    `<button class="unit ${aisles[i][2].some(needed)?'wanted':''}" data-act="cabinet" data-key="${i}">
      ${storageArt[i]}${label}</button>`).join('');
  const crusher = `<button class="unit crusher ${slush && complete?'wanted':''}" data-act="crush"
    ${slush && complete?'':'disabled'}><i class="blender"><em>🧊</em></i>碎冰机</button>`;
  const tray = !active ? '🥣' : ready ? icon : game.tray.map(k=>ingredients[k][0]).join('') || '🥣';
  const action = !active ? '' : ready ? button('serve','递给顾客') :
    slush ? (complete ? '<b>点碎冰机</b>' : '<b>取食材</b>') : button('make','制作','',!complete);
  return `<div class="kitchen"><div class="ticket">${ticket}</div>
    <div class="units">${storage}${crusher}</div>
    <div class="plating"><span>${tray}</span>${action}</div>
    ${cabinet<0?'':drawer()}</div>`;
}
function drawer() {
  const bins=aisles[cabinet][2];
  return `<div class="drawer drawer-${cabinet}"><div>${storageNames[cabinet]} ${button('cabinet','收起',-1)}</div>
    <div class="bins" style="--columns:${bins.length/2}">${bins.map(k=>{
      const [icon,label]=ingredients[k];
      return button('add',`<b>${icon}</b>${label} × ${game.stock[k]}`,k,!needed(k)||!game.stock[k]);
    }).join('')}</div></div>`;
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
