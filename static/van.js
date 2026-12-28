const $ = selector => document.querySelector(selector);
const scene = $('#scene');
const bag = $('#bag');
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
      <div class="options">${button('start','开始游戏')}
      ${button('locked','🔒 无限模式','',true)}
      ${button('book','收藏图鉴')}${button('settings','设置')}</div>`;
  },
  map: townMap,
  bedroom() { return $('#bedroom').innerHTML; },
  window:counter,
  store:supermarket,
  visit:destination
};
function toolbar() {
  if (current === 'lobby') return '';
  const inside = current === 'window' || current === 'bedroom';
  const atShop = !inside && current !== 'map';
  const location = parked()[1] + (atShop ? '' : '旁');
  return `<div class="controls"><strong>📍 ${location}</strong>
    ${inside ? button('go','去'+parked()[1],parked()[0]==='store'?'store':'visit') : button('go','回房车','bedroom')}
    ${current === 'map' ? '' : button('go',inside ? '🗺️ 地图' : '退出','map')}</div>`;
}
function render(message='') {
  if (current === 'window' && game.tutorial === 'window') {
    game.tutorial = 'supplies';
    if (!saveGame()) message = '存档不可用，进度仅本次有效。';
  }
  const playing = current !== 'lobby';
  updateClock();
  $('#money').textContent = playing ? '$'+game.cash : '';
  $('[data-act=bag]').hidden = !playing;
  $('header a').hidden = playing;
  $('header [data-key=lobby]').hidden = !playing;
  $('.controls')?.remove();
  scene.insertAdjacentHTML('beforebegin', toolbar());
  const previous = scene.className;
  if (previous !== current) cabinet = -1;
  if (current==='store' && previous!=='store') aisle=0;
  if (previous !== current) {
    const turn = (previous === 'bedroom' && current === 'window') ||
      (previous === 'window' && current === 'bedroom');
    const fading = $('.outgoing');
    const opacity = fading ? 1 - Number(getComputedStyle(fading).opacity) : 1;
    fading?.remove();
    scene.getAnimations().forEach(animation => animation.cancel());
    if (!document.body.classList.contains('still') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (turn) {
        // Keep the new room opaque underneath so the frame never flashes through.
        const old = scene.cloneNode(true);
        old.removeAttribute('id');
        old.inert = true;
        old.style.translate = '';
        old.classList.add('outgoing');
        scene.after(old);
        const fade = old.animate([{opacity}, {opacity:0}], {
          duration:320, easing:'ease-in-out', fill:'forwards'
        });
        fade.onfinish = () => old.remove();
      } else {
        scene.animate([{opacity:0.35},{opacity:1}], {duration:220,easing:'ease-out'});
      }
    }
    scene.className = current;
  }
  studioResize.disconnect();
  scene.innerHTML = views[current]();
  const camper = scene.querySelector('.studio canvas');
  if (camper) mountCamper(camper);
  if (current === 'bedroom' || current === 'window') {
    scene.append($('#paws').content.cloneNode(true));
    const next = current === 'bedroom';
    scene.insertAdjacentHTML('beforeend', `<button class="turn ${next?'next':'prev'}" data-act="go"
      data-key="${next?'window':'bedroom'}" aria-label="${next?'前往营业窗口':'回卧室'}">${next?'›':'‹'}</button>`);
  }
  if (current === 'map') {
    const [,,,x,y] = parked();
    Object.assign($('#camper').style,position(x,y));
    const [roof,body,base]=game.trim.panels.map(paintColor);
    $('#camper .truck').style.background = `linear-gradient(${roof} 18%,${body} 18% 55%,${base} 55%)`;
  }
  if (camper && !message) message = '双指左右旋转 · 上下调整视角';
  const guide = game?.tutorial && playing ? {
    bedroom:game.tutorial === 'window' ? '早安，Mimi！向左滑，去窗口看看吧。' : '打开地图，去超市补充食材。',
    window:'今日准备中，快去补充食材吧。',
    map:'点一下超市，去买开张的食材。',
    store:'买一份'+shoppingList().map(k=>ingredients[k][1]).join('和一份')+'。'
  }[current] : '';
  $('footer').textContent = message || guide || ({lobby:'',bedroom:'向左滑动，前往营业窗口',map:'点击目的地出发',window:'按到店顺序制作　·　右滑回卧室',store:'左右滑动换区　·　点击购买一份',visit:'点击退出返回地图'})[current];
}
function modal(title, content) {
  $('#bagTitle').textContent = title;
  $('#inventory').innerHTML = content;
  bag.showModal();
}
function showSlots(creating) {
  const cards = slots.map(slot => {
    const saved = loadGame(slot);
    const stop = stops.find(place => place[0] === saved?.stop) || stops[0];
    const info = saved
      ? `<span>${stop[2]}</span><b>第 ${Number(saved.day)} 天</b><div>${stop[1]}旁<br> $${Number(saved.cash)}</div>`
      : '<span>＋</span><b>空存档</b>';
    const label = creating ? (saved ? '覆盖…' : '创建') : (saved ? '读取' : '暂无进度');
    return button(creating ? 'create' : 'resume',
      `<small>存档 0${slot}</small>${info}<strong>${label}</strong>`,slot,!creating && !saved);
  }).join('');
  modal(creating ? '选择新存档位置' : '存档库',
    '<div class="save-slots">'+cards+'</div>'+button('start','返回'));
}

function openSlot(slot, creating) {
  if (!slots.includes(slot)) return;
  const selected = creating ? freshGame() : loadGame(slot);
  if (!selected) return showSlots(false);
  nextArrival = selected.time+5;
  activeSlot = slot;
  game = selected;
  try { localStorage.setItem('mimi.van.last', String(slot)); } catch { /* Optional preference. */ }
  current = 'bedroom';
  if (creating) return wakeUp();
  render();
}

// Touch browsers can move a nearby tap onto a button. Check the original contact.
let computerContact = null;
const desktop = $('#computer-screen');
const screenFrame = desktop.querySelector('iframe');
const fitScreen = new ResizeObserver(() => {
  const frame = $('main').getBoundingClientRect();
  desktop.style.width = frame.width+'px';
  desktop.style.height = frame.height+'px';
});
fitScreen.observe($('main'));
desktop.addEventListener('close', () => {
  // Stop the game's animation loop when Mimi leaves the computer.
  screenFrame.removeAttribute('src');
});
scene.addEventListener('pointerdown', event => {
  computerContact = document.elementFromPoint(event.clientX, event.clientY)?.closest('.computer');
});
document.addEventListener('click', async event => {
  const control = event.target.closest('[data-act]');
  if (!control || driving) return;
  const {act: action,key} = control.dataset;
  if (bag.open) bag.close();
  if (action === 'sleep') return wakeUp(key);
  switch(action) {
    case 'start':
      return modal('开始游戏', '<div class="save-options">'+button('new','创建新存档')+button('load','读取以往的存档')+'</div>');
    case 'new': return showSlots(true);
    case 'load': return showSlots(false);
    case 'create':
      if (loadGame(Number(key))) {
        return modal('覆盖存档 '+key+'？','<p>这个位置的旧进度将被替换，无法恢复。</p>'+
          button('new','返回')+' '+button('overwrite','确认覆盖',key));
      }
      return openSlot(Number(key),true);
    case 'overwrite': return openSlot(Number(key),true);
    case 'resume': return openSlot(Number(key),false);
    case 'drive': return drive(key);
    case 'supplies':
      if (parked()[0]==='store') { current='store'; break; }
      current='map';
      render();
      return drive('store');
    case 'cabinet':
      cabinet=Number(key);
      return render(cabinet<0?'':storageNames[cabinet]+' · 选择食材');
    case 'serve': return deliver(control);
    case 'crush': return crushIce(control);
    case 'aisle': return switchAisle(Number(key));
    case 'open': {
      const message = act('open');
      nextArrival = game.time+5;
      render(saveGame()?message:'存档不可用，进度仅本次有效。');
      scene.querySelector('.guest')?.classList.add('walking');
      return;
    }
    case 'computer':
      if ((event.detail && computerContact !== control) || control.getAnimations().length) return;
      if (!document.body.classList.contains('still') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        await control.animate([
          {transform:'scale(1)'},
          {transform:'translateY(-5px) scale(1.045)'},
          {transform:'scale(1)'}
        ], {duration:190, easing:'ease-in-out'}).finished;
      }
      if (!control.isConnected || control.closest('[inert]') || document.querySelector('dialog[open]')) return;
      $('#business').textContent = `接待 ${game.served} 位 · 售出 ${game.found.length} 种 · ${game.order==='waiting'?'暂无订单':recipe()[1]}`;
      screenFrame.src = screenFrame.dataset.href;
      desktop.showModal();
      return;
    case 'rest': return $('#night').showModal();
    case 'tank': return previewFuel(control);
    case 'part': case 'paint': case 'tire': return customize(action,Number(key));
    case 'visit': {
      const [key,name,,,,,,text] = parked();
      return modal(name,key==='bank'?'可用余额 $'+game.cash:key==='fashion'?'🎀 🐱 🎀':text);
    }
    case 'go': if (key==='lobby') saveGame(); current = key; break;
    case 'bag': return modal('我的背包',items((k,i,n,c,q)=>`<p>${i} ${n} × ${q}</p>`));
    case 'book': return modal('收藏图鉴',recipes.map(([i,n])=>`<p>${game?.found.includes(n)?i+' '+n:'🔒 尚未售出'}</p>`).join(''));
    case 'settings': return modal('设置',button('motion','场景淡入：'+(document.body.classList.contains('still')?'关':'开')));
    case 'motion': document.body.classList.toggle('still'); return;
    default: {
      const target = action === 'add' ? control.querySelector('b').getBoundingClientRect() : null;
      const message = act(action,key);
      if (action==='add' && cabinet>=0 && !aisles[cabinet][2].some(k=>needed(k))) cabinet=-1;
      render(saveGame()?message:'存档不可用，进度仅本次有效。');
      if (target) reachIngredient(target);
      return;
    }
  }
  render();
});
render();
