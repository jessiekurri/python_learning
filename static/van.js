const $ = selector => document.querySelector(selector);
const scene = $('#scene');
const bag = $('dialog');
const places = {map:'🗺️ 地图', window:'🛎️ 营业窗口', home:'🛏️ 生活区', store:'🛒 超市'};
let current = 'lobby';
const button = (action, label, key='', disabled=false) =>
  `<button data-act="${action}" data-key="${key}" ${disabled?'disabled':''}>${label}</button>`;
const items = render => Object.entries(ingredients).map(([k,[icon,name,cost]]) =>
  render(k,icon,name,cost,game.stock[k])).join('');
const van = '<div class="truck"><b>🐱</b><span>🍦</span></div>';
const sign = text => `<h2>${text}</h2>`;
const views = {
  lobby() {
    return `<div class="brand"><small>★　MIMI’S SHOP　★</small><h1>Mimi 甜品房车</h1>${van}</div>
      <div class="options">${button('new','开始游戏')}${button('continue','继续游戏','',!game)}
      ${button('load','读取存档','',!game)}${button('locked','🔒 无限模式','',true)}
      ${button('book','收藏图鉴')}${button('settings','设置')}</div>`;
  },
  map() {
    return sign('晴风小镇') + `<div class="roads">
      ${button('go',van+'营业窗口','window')}
      ${button('go','<big>🏪</big>超市','store')}
      ${button('go','<big>🏕️</big>生活区','home')}</div>`;
  },
  window() {
    const [face,guest] = guests[game.served % guests.length];
    const [icon,name,price,needs] = recipe();
    const ready = game.order === 'ready', mixing = game.order === 'mixing';
    return `<div class="awning"></div><div class="outside"><div><big>${face}</big>${guest}</div>
      <div class="bubble">请给我一份<br><strong>${icon} ${name} · $${price}</strong><br>
      ${ready ? button('serve','递给顾客') : mixing ? '等候中…' : button('accept','接单')}</div></div>
      <div class="work"><strong>食谱　${needs.map(k=>ingredients[k].slice(0,2).join('')).join(' + ')}</strong>
      <div class="shelf">${items((k,i,n,c,q)=>button('add',`<b>${i}</b>${n} × ${q}`, k,!mixing || game.tray.includes(k)))}</div>
      <div class="tray"><span>${ready ? icon : game.tray.map(k=>ingredients[k][0]).join(' ') || '🥣'}</span>
      ${button('make',ready?'已做好':'制作', '',!mixing || game.tray.length < needs.length)}</div></div>`;
  },
  store() {
    return '<div class="awning"></div>'+sign('小镇超市')+'<div class="goods">'+
      items((k,i,n,c,q)=>button('buy',`<big>${i}</big>${n} · $${c}<small>库存 ${q}　购买 +1</small>`,k))+'</div>';
  },
  home() {
    return sign('房车 · 生活区')+`<div class="room"><big>🪴　🐈　🛏️</big>
      <p>已招待 ${game.served} 位顾客</p>${button('sleep','睡到明早 08:00')}</div>`;
  }
};
function render(message='') {
  const playing = current !== 'lobby';
  const time = game?.time || 0;
  $('#clock').textContent = playing ? '第 '+game.day+' 天　'+[Math.floor(time/60),time%60].map(n=>String(n).padStart(2,'0')).join(':') : '';
  $('#money').textContent = playing ? '$'+game.cash : '';
  $('[data-act=bag]').hidden = !playing;
  $('nav').innerHTML = playing ? Object.entries(places).map(([key,label])=>button('go',label,key,key===current)).join('')+button('go','主菜单','lobby') : '';
  if (scene.className !== current) {
    scene.className = current;
    if (!document.body.classList.contains('still') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      scene.animate([{opacity:0.35},{opacity:1}], {duration:220,easing:'ease-out'});
    }
  }
  scene.innerHTML = views[current]();
  $('footer').textContent = message || ({lobby:'',map:'点击目的地出发',window:'接单 → 选择食材 → 制作 → 交付',store:'点击购买一份食材',home:'睡觉后，未完成的订单会保留。'})[current];
}
function modal(title, content) {
  $('#bagTitle').textContent = title;
  $('#inventory').innerHTML = content;
  bag.showModal();
}
document.addEventListener('click', event => {
  const control = event.target.closest('[data-act]');
  if (!control) return;
  const {act: action,key} = control.dataset;
  if (bag.open) bag.close();
  switch(action) {
    case 'new':
      if (game) return modal('重新开始？','<p>将覆盖当前的自动存档。</p>'+button('reset','确认重新开始'));
    case 'reset':
      game = freshGame();
      current = 'map';
      return render(saveGame()?'':'存档不可用，进度仅本次有效。');
    case 'continue': current = 'map'; break;
    case 'load': return modal('自动存档',button('continue',`第 ${game.day} 天 · $${game.cash} · 已招待 ${game.served} 位 →`));
    case 'go': current = key; break;
    case 'bag': return modal('我的背包',items((k,i,n,c,q)=>`<p>${i} ${n} × ${q}</p>`));
    case 'book': return modal('收藏图鉴',recipes.map(([i,n])=>`<p>${game?.found.includes(n)?i+' '+n:'🔒 尚未售出'}</p>`).join(''));
    case 'settings': return modal('设置',button('motion','场景淡入：'+(document.body.classList.contains('still')?'关':'开')));
    case 'motion': document.body.classList.toggle('still'); return;
    default: {
      const message = act(action,key);
      return render(saveGame()?message:'存档不可用，进度仅本次有效。');
    }
  }
  render();
});
render();
