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
// Left swipes advance one room. At either end there is no further destination.
const rooms = ['bedroom','window','cockpit'];
const roomNames = {bedroom:'卧室',cockpit:'驾驶区',window:'营业窗口'};
const adjacentRoom = step => rooms[rooms.indexOf(current)+step];
const views = {
  lobby() {
    return `<div class="brand"><small>★　MIMI’S SHOP　★</small><h1>Mimi 甜品房车</h1>${van}</div>
      <div class="options">${button('start','开始游戏')}
      ${button('locked','🔒 无限模式','',true)}
      ${button('book','收藏图鉴')}${button('settings','设置')}</div>`;
  },
  map: () => `<div class="cockpit map-back" inert>${cockpitView()}</div>
    <div class="map-layer"><button class="map-dismiss" data-act="go" data-key="cockpit" aria-label="关闭地图"></button>
    <div class="onboard-map map">${townMap()}</div></div>`,
  bedroom() { return $('#bedroom').innerHTML; },
  cockpit: cockpitView,
  window:counter,
  store:supermarket,
  visit:destination
};
const exitGame=$('#exit-game');
let exitAnimations=[];
function pauseForExit() {
  exitAnimations=scene.getAnimations({subtree:true}).filter(a=>a.playState==='running');
  exitAnimations.forEach(a=>a.pause());
  exitGame.querySelector('[role=alert]').hidden=true;
  exitGame.showModal();
}
exitGame.addEventListener('close',()=>{
  for (const a of exitAnimations) if (a.playState==='paused') a.play();
  exitAnimations=[];
});
function toolbar() {
  const destination=$('#destination');
  destination.hidden=current==='lobby';
  if (destination.hidden) return '';
  const inside=rooms.includes(current) || current==='map';
  const [key,name]=parked();
  destination.textContent=inside?'去'+name:'回房车';
  destination.dataset.key=inside?(key==='store'?'store':'visit'):'cockpit';
  destination.disabled=inside && game.open;
  const location=name+(inside?'旁':'');
  return `<div class="controls"><button data-act="exit" aria-label="暂停并退出">×</button>
    <strong>${mimiStyles[equippedStyle()]?.icon || '📍'} ${location}</strong></div>`;
}
function render(message='') {
  const playing = current !== 'lobby';
  if (!playing) document.dispatchEvent(new Event('shopexit'));
  // A restored save or a rest can leave the counter between arrivals.
  if (current==='window' && fillEmptyCounter()) saveGame();
  updateClock();
  if(playing) weatherView();
  $('#money').textContent = playing ? '$'+game.cash : '';
  $('[data-act=bag]').hidden = !playing;
  $('header a').hidden = playing;
  $('.controls')?.remove();
  scene.insertAdjacentHTML('beforebegin', toolbar());
  const previous = scene.className;
  const openingMap = previous==='cockpit' && current==='map';
  const closingMap = previous==='map' && current==='cockpit';
  const waiting=scene.querySelector(':scope > .intro-stage.waiting');
  waiting?.remove();
  const cockpitItems = openingMap ? [...scene.children] : null;
  if (current !== 'window') fridgeOpen = false;
  if (current==='store' && previous!=='store') aisle=vanStory.shopping()?(game.story.aisle??0):0;
  if (previous !== current) {
    const turn = rooms.includes(previous) && rooms.includes(current);
    const fading = $('.outgoing');
    const opacity = fading?.classList.contains(current) ? 1 - Number(getComputedStyle(fading).opacity) : 1;
    fading?.remove();
    scene.getAnimations().forEach(animation => animation.cancel());
    if (!document.body.classList.contains('still') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (turn) {
        // Keep the new room opaque underneath so the frame never flashes through.
        const old = scene.cloneNode(true);
        old.removeAttribute('id');
        // Cloning a canvas copies its dimensions, not its painted pixels.
        if (previous==='window') paintBell(old);
        old.inert = true;
        old.style.translate = '';
        old.classList.add('outgoing');
        scene.after(old);
        const fade = old.animate([{opacity}, {opacity:0}], {
          duration:320, easing:'ease-in-out', fill:'forwards'
        });
        fade.onfinish = () => old.remove();
      } else if (!openingMap && !closingMap) {
        scene.animate([{opacity:0.35},{opacity:1}], {duration:220,easing:'ease-out'});
      }
    }
    scene.className = current;
  }
  studioResize.disconnect();
  scene.innerHTML = views[current]();
  if (openingMap) scene.querySelector('.map-back').replaceChildren(...cockpitItems);
  if(playing){
    decorateRoom(scene,current==='map'?'cockpit':current);
    addWeather(scene);
  }
  if (current==='bedroom') setHands(scene.querySelector('.clock-face'),game.time);
  if (current==='window' || current==='store') paintBell(scene);
  const tip=game?.bellIntro!=null?'':bellGuide.notice();
  const camper = scene.querySelector('.studio canvas');
  if (camper) mountCamper(camper);
  if (rooms.includes(current)) {
    scene.append($('#paws').content.cloneNode(true));
    for (const step of [-1,1]) {
      const destination = adjacentRoom(step);
      if (!destination) continue;
      scene.insertAdjacentHTML('beforeend', `<button class="turn ${step>0?'next':'prev'}" data-act="go"
        data-key="${destination}" aria-label="前往${roomNames[destination]}">${step>0?'›':'‹'}</button>`);
    }
  }
  if(waiting && playing && !game.story?.complete){
    scene.append(waiting);
    if(previous!==current)bellIntro.changeScene();
  }
  if (current === 'map') placeCamper(scene);
  // Entering the bedroom can finish the tutorial on this very frame.
  const guided=bellIntro.enter() || vanStory.enter();
  if(current==='bedroom' && (game.bellIntro!=null || game.story && !game.story.complete)){
    const monitor=scene.querySelector('.computer');
    const broken=document.createElement('div');
    broken.className='computer broken';
    broken.setAttribute('role','img');
    broken.setAttribute('aria-label','损坏的电脑');
    broken.append(monitor.querySelector('svg'));
    monitor.replaceWith(broken);
  }
  if (guided) return;
  if (camper && !message) message = '左右滑动旋转 · 上下调整视角';
  const guide = !playing?'':game.open?
    '营业中 · '+formatTime(shift().close)+' 打烊 · 超时每位 +'+timing.costs.miss+' 分钟':
    game.time<shift().open && rooms.includes(current)?'点柜台服务铃查看购买清单 · '+formatTime(shift().open)+' 自动营业，届时返回车内':'';
  if (game?.finished && !playing) message='第 '+timing.days+' 天结束 · 共服务 '+game.served+' 位顾客';
  const chat=current==='window' && !message && !tip ? bellGuide.chatter() : '';
  const hint=tip && !message.includes('存档') ? tip : message;
  if (playing && lowFuel() && !message && ['map','cockpit','visit','store'].includes(current)) {
    $('footer').textContent=fuelReminder()+(current==='map'?' · 点地图外关闭':'');
    return;
  }
  if (current==='map' && !message) {
    $('footer').textContent = (game.open?'营业中不能开车':'点击目的地出发')+' · 点地图外关闭';
    return;
  }
  $('footer').textContent = hint || chat || guide || ({lobby:'',bedroom:'左滑去营业窗口',cockpit:'右滑回营业窗口 · 点击导航打开地图',window:'左滑去驾驶区 · 右滑回卧室',store:'左右滑动换区 · 点服务铃按清单备货',visit:'回房车后点击导航打开地图'})[current];
}
function modal(title, content) {
  $('#bagTitle').textContent = title;
  $('#inventory').innerHTML = content;
  bag.showModal();
}
const slotName = (slot,saved) => saved?.name || '存档 0'+slot;
function showSlots(creating) {
  const names = [];
  const cards = slots.map(slot => {
    const saved = loadGame(slot);
    names.push(slotName(slot,saved));
    const stop = stops.find(place => place[0] === saved?.stop) || stops[0];
    const info = saved
      ? `<span>${stop[2]}</span><b>第 ${Number(saved.day)} 天</b><div>${shifts[saved.mode].label} · ${formatTime(saved.time)}<br> $${Number(saved.cash)}</div>`
      : '<span>＋</span><b>空存档</b>';
    const label = creating ? (saved ? '覆盖' : '创建') : (saved ? '读取' : '暂无进度');
    const edit = saved ? button(creating?'rename-new':'rename','<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-label="重命名"><path d="M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4"/></svg>',slot) : '';
    return `<div class="slot">${button(creating ? 'create' : 'resume',
      '<small></small>'+info+'<strong>'+label+'</strong>',slot,!creating && !saved)}${edit}</div>`;
  }).join('');
  modal(creating ? '选择新存档位置' : '存档库',
    '<div class="save-slots">'+cards+'</div>'+(creating?'':button('start','返回')));
  bag.querySelectorAll('.slot small').forEach((el,i)=>{el.textContent=el.title=names[i];});
}

function nameSlot(slot, creating, returnToNew) {
  const saved=loadGame(slot);
  const overwrite=creating && saved;
  modal(creating ? (overwrite?'覆盖存档 0'+slot+'？':'创建新存档') : '修改存档名',
    `<form id="slot-name">
      <label>存档名称<input autocomplete="off" placeholder="存档 0${slot}"></label>
      <small>中文最多 5 个字，英文最多 20 个字符</small>
      <div role="alert"></div>
      ${overwrite?'<p>这个位置的旧进度将被替换，无法恢复。</p>':''}
      <button>${overwrite?'确认覆盖':creating?'创建':'保存'}</button>
    </form>`);
  const form=$('#slot-name'), input=form.querySelector('input'), error=form.querySelector('[role=alert]');
  if (!creating) input.value=saved.name || '';
  input.focus();
  input.select();
  function validate() {
    const chars=Array.from(input.value.trim());
    const valid=chars.length<=20 && chars.filter(c=>/\p{Script=Han}/u.test(c)).length<=5;
    error.textContent=valid?'':'名称过长，请缩短后再保存';
    form.querySelector('button').disabled=!valid;
    return valid;
  }
  input.oninput=validate;
  form.onsubmit=e=>{
    e.preventDefault();
    if (!validate()) return;
    const name=input.value.trim();
    if (creating) {
      bag.close();
      return openSlot(slot,true,name);
    }
    saved.name=name;
    try { localStorage.setItem(saveKey(slot),JSON.stringify(saved)); }
    catch { error.textContent='保存失败，请检查存储空间'; return; }
    if (activeSlot===slot && game) game.name=name;
    showSlots(returnToNew);
  };
}

function openSlot(slot, creating, name='') {
  if (!slots.includes(slot)) return;
  const selected = creating ? freshGame(entryMode) : loadGame(slot);
  if (!selected) return showSlots(false);
  if (selected.finished) return modal('已通关','已完成 99 天经营。');
  if (phoneGame.enter(slot,creating,name)) return;
  activeSlot = slot;
  if (creating) { selected.name=name; selected.stop='repair'; selected.bellIntro='turn'; }
  game = selected;
  try { localStorage.setItem(saveKey('last'), String(slot)); } catch { /* Optional preference. */ }
  current = selected.bellIntro==='turn'?'bedroom':selected.bellIntro!=null?'window':'bedroom';
  if(game.story?.talk) current=game.story.talk.room;
  else if(game.story && !game.story.complete) current=game.story.room || 'window';
  if (creating) return wakeUp();
  if (stranded()) return rescueVan();
  saveGame();
  render();
}

// Touch browsers can move a nearby tap onto a button. Check the original contact.
let computerContact = null;
scene.addEventListener('pointerdown', event => {
  computerContact = document.elementFromPoint(event.clientX, event.clientY)?.closest('.computer');
});
function closeNavigation() {
  const layer = scene.querySelector('.map-layer');
  dismissWindow(layer, () => {
    if (current!=='map' || !layer.isConnected) return;
    current='cockpit';
    render();
  });
}
document.addEventListener('click', async event => {
  const control = event.target.closest('[data-act]');
  if (driving || (current==='map' && dismissals.has(scene.querySelector('.map-layer')))) return;
  if (!control) {
    if(game?.bellIntro==='ring' && scene.contains(event.target))return vanStory.allow(null);
    if (current==='map' && event.target.closest('main') === scene.parentElement &&
        !event.target.closest('.onboard-map,footer,button,a')) {
      if(vanStory.allow(null))closeNavigation();
    }
    return;
  }
  const {act: action,key} = control.dataset;
  if (exitGame.open && !['cancel-exit','confirm-exit'].includes(action)) return;
  if (!vanStory.allow(control)) return;
  if (bag.open && action!=='less') bag.close();
  if (action === 'sleep') return confirmRest();
  switch(action) {
    case 'exit': return pauseForExit();
    case 'cancel-exit': return exitGame.close();
    case 'confirm-exit':
      if (!exitGame.open) return;
      if (!saveGame()) {
        exitGame.querySelector('[role=alert]').hidden=false;
        return;
      }
      exitGame.close();
      current='lobby';
      return render();
    case 'start':
      return modal('开始游戏', '<div class="save-options">'+button('new','创建新存档')+(slots.some(slot=>loadGame(slot))?button('load','读取以往存档'):'')+'</div>');
    case 'new': return showSlots(true);
    case 'load': return showSlots(false);
    case 'create': return nameSlot(Number(key),true,true);
    case 'rename': case 'rename-new': return nameSlot(Number(key),false,action==='rename-new');
    case 'resume': return openSlot(Number(key),false);
    case 'drive': return requestTrip(key,control.closest('#town-app') || scene);
    case 'bell': return game.bellIntro==='ring'?bellIntro.advance():bellGuide.open();
    case 'buy-bell': return bellGuide.buy(key);
    case 'restock': return addToBasket();
    case 'buy': return addToBasket(key);
    case 'basket': return showBasket();
    case 'less':
      if (game.basket?.[key] && !--game.basket[key]) delete game.basket[key];
      saveGame();refreshMarket(key);return showBasket();
    case 'supplies':
      if (game.open) return;
      if (parked()[0]==='store') { current='store'; break; }
      current='map';
      render();
      return requestTrip('store');
    case 'make':
      if (needsMoreIngredients()) return;
      if(needsCrusher(game.tray)){
        $('footer').textContent='冰沙请点击碎冰机。';
        return;
      }
      return renderMadeDish();
    case 'fridge':
      toggleFridge(control);
      if(fridgeOpen)vanStory.openFridge();
      return;
    case 'serve': return deliver(control);
    case 'crush': return crushIce(control);
    case 'aisle': return switchAisle(Number(key));
    case 'open': {
      if(game.story && !game.story.inventory)fridgeOpen=false;
      const message = act('open');
      render(saveGame()?message:'存档不可用，进度仅本次有效。');
      scene.querySelector('.guest')?.classList.add('walking');
      return;
    }
    case 'closet': case 'drawers': case 'bedside': return roomStorage(action);
    case 'weather': return showForecast();
    case 'interior-shop': return interiorShop();
    case 'fitting': return dressMimi('试衣间');
    case 'mirror': return switchMirror(true);
    case 'computer':
      if (event.detail && computerContact !== control) return;
      if (!control.isConnected || control.closest('[inert]') || document.querySelector('dialog[open]')) return;
      return openComputer();
    case 'rest': case 'adjust': bellGuide.learn('clock'); return showRest(action==='rest');
    case 'tank': return chooseFuel(control);
    case 'part': case 'paint': case 'tire': return customize(action,Number(key));
    case 'visit': return showActivities(key);
    case 'activity': return performActivity(key);
    case 'go':
      if (current==='map' && key==='cockpit') return closeNavigation();
      if (game.open && ['store','visit'].includes(key)) return;
      current=key; break;
    case 'bag': {
      vanStory.backpack();
      const bagItems = Object.entries(ingredients).filter(([k])=>game.stock[k]).map(([k,[i,n]])=>`<p>${i} ${n} × ${game.stock[k]}</p>`).join('');
      return modal('我的背包', bagItems || '<div style="min-height:120px;display:grid;place-items:center;text-align:center">这里还什么都没有哦</div>');
    }
    case 'book': return modal('收藏图鉴',recipes.map(([i,n])=>`<p>${game?.found.includes(n)?i+' '+n:'🔒 尚未售出'}</p>`).join(''));
    case 'settings': return modal('设置','');
    default: {
      const target = action === 'add' ? control.querySelector('b').getBoundingClientRect() : null;
      const message = act(action,key);
      render(saveGame()?message:'存档不可用，进度仅本次有效。');
      if (target) {
        reachIngredient(target);
        fadePortion(key);
      }
      return;
    }
  }
  render();
});
render();
