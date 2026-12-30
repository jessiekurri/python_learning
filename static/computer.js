const desktop = document.querySelector('#computer-screen');
const screenFrame = desktop.querySelector('iframe');
const workspace = desktop.querySelector('#workspace');
const appWindow = desktop.querySelector('#app-window');
const wallpaperOptions = desktop.querySelectorAll('[data-view]');
const osSearch = desktop.querySelector('#os-search');
const search = desktop.querySelector('#os-search-input');
const searchResults = desktop.querySelector('#os-search-results');
const searchEmpty = desktop.querySelector('#os-search-empty');
const adminCommand = 'jessie';
const normalize = text => text.toLowerCase().normalize('NFD')
  .replace(/\p{M}/gu, '').replace(/[-\s]+/g, ' ').trim();
const osAppCatalog = [
  {id:'os-reviews', icon:'🐱', name:'动物点评', keywords:'点评 评价 评论 顾客 reviews opinions', run:openReviews},
  {id:'os-map', icon:'🗺️', name:'小镇地图', keywords:'地图 导航 map town', run:openMap},
  {id:'os-games', icon:'🎮', name:'游戏大厅', keywords:'游戏 小游戏 积分 商城 games arcade points', run:() => showApp('os-games')},
  {id:'os-settings', icon:'⚙︎', name:'桌面设置', keywords:'设置 壁纸 主题 wallpaper settings', run:openWallpaperPicker}
].map(app => ({...app, text:normalize(app.name + ' ' + app.keywords)}));
let activeResult = 0;
const fitScreen = new ResizeObserver(([entry]) => {
  const frame = entry.target.getBoundingClientRect();
  desktop.style.width = frame.width * .93+'px';
  desktop.style.height = frame.height * .9+'px';
});
fitScreen.observe(document.querySelector('main'));

function desktopMotion() {
  return desktop.open && !document.body.classList.contains('still') &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches;
}
const townApp = desktop.querySelector('#town-app');
const picker = desktop.querySelector('#wallpapers');
const handle = desktop.querySelector('#wall-handle');
function revealApp(panel) {
  if (desktopMotion()) panel.animate(
    [{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}],
    {duration:300,easing:'ease-out'});
}
function clearTownApp() {
  townApp.querySelector('#camper')?.getAnimations().forEach(animation=>animation.cancel());
  townApp.replaceChildren();
}
// Keep the content mounted until the last frame, including the game iframe.
const dismissals = new Map();
function cancelDismiss(panel) {
  dismissals.get(panel)?.cancel();
  dismissals.delete(panel);
}
function dismissWindow(panel, close) {
  if (dismissals.has(panel)) return;
  if (document.body.classList.contains('still') || matchMedia('(prefers-reduced-motion: reduce)').matches) return close();
  const opacity = getComputedStyle(panel).opacity;
  if (panel === desktop) {
    desktop.style.setProperty('--fade-start',opacity);
    desktop.classList.add('powering-off');
  }
  const animation = panel.animate(
    [{opacity,scale:'1'}, {opacity:0,scale:panel.classList.contains('map-layer')?'1':'.96'}],
    {duration:190,easing:'ease-in',fill:'forwards'});
  dismissals.set(panel,animation);
  animation.onfinish = () => {
    if (dismissals.get(panel) !== animation) return;
    cancelDismiss(panel);
    close();
  };
}
function showApp(id) {
  cancelDismiss(appWindow);
  if (id !== 'town-app') clearTownApp();
  closeWallpaperPicker();
  const games = id === 'os-games';
  const home = id === 'os-apps';
  const changed = appWindow.dataset.app !== id;
  appWindow.hidden = home;
  appWindow.dataset.app = id;
  townApp.hidden = id !== 'town-app';
  desktop.querySelector('#opinions').hidden = id !== 'opinions';
  if (!games) {
    screenFrame.hidden = true;
    screenFrame.removeAttribute('src');
  }
  if (home || !changed) return;
  desktop.querySelector('#app-title').textContent = {
    opinions:'动物点评', 'town-app':'小镇地图', 'os-games':'游戏大厅'
  }[id];
  resetAppWindow();
  if (games) screenFrame.src = screenFrame.dataset.href;
  revealApp(appWindow);
}
screenFrame.addEventListener('load', () => {
  if (!desktop.open || !screenFrame.hasAttribute('src')) return;
  try {
    screenFrame.contentWindow.addEventListener('keydown', handleDesktopKeydown, true);
  } catch { /* Same-origin expected; ignore if blocked. */ }
  screenFrame.hidden = false;
  revealApp(screenFrame);
});
function setWallpaper(view) {
  if (desktopMotion() && workspace.dataset.view !== view) {
    const old = getComputedStyle(workspace);
    workspace.style.setProperty('--previous-wallpaper',old.backgroundImage);
    workspace.style.setProperty('--previous-color',old.backgroundColor);
    workspace.style.setProperty('--previous-size',old.backgroundSize);
    workspace.animate([{opacity:1},{opacity:0}],{
      pseudoElement:'::before',duration:440,easing:'ease-in-out'
    });
  }
  workspace.dataset.view = view;
  desktop.dataset.theme = view;
  for (const option of wallpaperOptions) {
    option.setAttribute('aria-pressed',String(option.dataset.view === view));
  }
}
function openComputer() {
  setWallpaper(game.wallpaper === 'meadow' ? 'day' : game.wallpaper || 'grid');
  desktop.querySelector('#os-time').textContent = document.querySelector('#clock').textContent;
  closeSearch();
  showApp('os-apps');
  desktop.showModal();
  const panel = document.getElementById('admin-panel');
  const tab = document.getElementById('admin-tab');
  if (panel && tab && (!panel.hidden || !tab.hidden)) desktop.append(panel, tab);
}
function closeSearch() {
  if (osSearch.hidden) return;
  osSearch.hidden = true;
  search.value = '';
}
function renderSearchResults() {
  const query = normalize(search.value);
  const terms = query ? query.split(' ') : [];
  const matches = osAppCatalog.filter(app => terms.every(term => app.text.includes(term)));
  activeResult = Math.min(activeResult, Math.max(0, matches.length - 1));
  searchResults.textContent = '';
  for (const [index, app] of matches.entries()) {
    const button = document.createElement('button');
    button.type = 'button';
    button.role = 'option';
    button.setAttribute('aria-selected', String(index === activeResult));
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = app.icon;
    button.append(icon, app.name);
    button.onclick = () => {
      closeSearch();
      app.run();
    };
    searchResults.append(button);
  }
  searchEmpty.hidden = matches.length > 0;
  return matches;
}
function openSearch() {
  if (!desktop.open) return;
  osSearch.hidden = false;
  activeResult = 0;
  renderSearchResults();
  search.focus();
  search.select();
}
function handleDesktopKeydown(event) {
  if (!desktop.open) return;
  if (event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey &&
      event.key.toLowerCase() === 'f') {
    event.preventDefault();
    event.stopPropagation();
    if (osSearch.hidden) openSearch();
    else closeSearch();
    return;
  }
  if (event.key === 'Escape' && !osSearch.hidden) {
    event.preventDefault();
    event.stopPropagation();
    closeSearch();
  } else if (event.key === 'Escape' && !picker.hidden) {
    event.preventDefault();
    closeWallpaperPicker();
  }
}
document.addEventListener('keydown', handleDesktopKeydown, true);
document.addEventListener('openadmin', () => {
  const panel = document.getElementById('admin-panel');
  const tab = document.getElementById('admin-tab');
  if (desktop.open && panel && tab) desktop.append(panel, tab);
}, true);
function dismissDesktop(event) {
  event.preventDefault();
  dismissWindow(desktop, () => desktop.close());
}
desktop.querySelector('.os-bar').onsubmit = dismissDesktop;
desktop.addEventListener('cancel', dismissDesktop);
desktop.addEventListener('close', () => {
  desktop.classList.remove('powering-off');
  desktop.style.removeProperty('--fade-start');
  cancelDismiss(desktop);
  cancelDismiss(appWindow);
  clearTownApp();
  closeWallpaperPicker();
  closeSearch();
  screenFrame.removeAttribute('src');
  const panel = document.getElementById('admin-panel');
  const tab = document.getElementById('admin-tab');
  if (panel && tab && panel.parentElement === desktop) document.body.append(panel, tab);
});
osSearch.onclick = event => {
  if (event.target === osSearch) closeSearch();
};
search.addEventListener('input', () => {
  activeResult = 0;
  renderSearchResults();
});
search.addEventListener('keydown', event => {
  if (event.isComposing) return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    const matches = renderSearchResults();
    if (!matches.length) return;
    event.preventDefault();
    const step = event.key === 'ArrowDown' ? 1 : -1;
    activeResult = (activeResult + step + matches.length) % matches.length;
    renderSearchResults();
    return;
  }
  if (event.key !== 'Enter') return;
  if (search.value === adminCommand) {
    event.preventDefault();
    search.blur();
    search.value = '';
    closeSearch();
    document.dispatchEvent(new Event('openadmin'));
    return;
  }
  const matches = renderSearchResults();
  if (matches[activeResult]) {
    event.preventDefault();
    closeSearch();
    matches[activeResult].run();
  }
});
desktop.querySelector('#app-close').onclick = () => dismissWindow(appWindow, () => showApp('os-apps'));
for (const app of osAppCatalog) desktop.querySelector('#'+app.id).onclick = app.run;

function openWallpaperPicker() {
  if (!picker.hidden) return;
  picker.style.left = picker.style.top = '';
  picker.hidden = false;
  revealApp(picker);
}
function closeWallpaperPicker() {
  cancelDismiss(picker);
  if (picker.hidden) return;
  picker.hidden = true;
  game.wallpaper = workspace.dataset.view;
  saveGame();
}
desktop.querySelector('#wall-close').onclick = () => dismissWindow(picker, closeWallpaperPicker);
for (const option of wallpaperOptions) option.onclick = () => setWallpaper(option.dataset.view);

function placePicker(x,y) {
  picker.style.left = Math.max(0,Math.min(x,workspace.clientWidth-picker.offsetWidth))+'px';
  picker.style.top = Math.max(0,Math.min(y,workspace.clientHeight-picker.offsetHeight))+'px';
}
let wallDrag;
handle.onpointerdown = event => {
  if (!event.isPrimary || event.button || event.target.closest('button')) return;
  handle.setPointerCapture(event.pointerId);
  wallDrag = {id:event.pointerId,x:event.clientX-picker.offsetLeft,y:event.clientY-picker.offsetTop};
};
handle.onpointermove = event => {
  if (wallDrag?.id === event.pointerId) placePicker(event.clientX-wallDrag.x,event.clientY-wallDrag.y);
};
handle.onlostpointercapture = () => { wallDrag = null; };
new ResizeObserver(() => {
  if (!picker.hidden && picker.style.left) placePicker(picker.offsetLeft,picker.offsetTop);
}).observe(workspace);
function openReviews() {
  desktop.querySelector('#business').textContent = '接待 '+game.served+' 位 · 售出 '+game.found.length+' 种 · '+(game.queue.length?game.queue.length+' 单待完成':'暂无订单');
  const comments = desktop.querySelector('#comments');
  comments.textContent = game.reviews?.length ? '' : '还没有点评，等顾客尝过甜品再来看看吧！';
  const notes = ['好吃到舔爪爪！','甜度刚好，下次还来！','想再打包一份！','今天的小确幸～','一口就爱上了！'];
  for (const review of game.reviews || []) {
    const {guest,dish,day,bad}=review;
    const card = document.createElement('article');
    const name = document.createElement('b');
    name.textContent = guests[guest].join(' ')+' · 第 '+day+' 天';
    card.append(name,recipes[dish][0]+' '+recipes[dish][1]+'，'+(bad?'等了好久，只好先走了。':notes[guest]));
    const form=document.createElement('form');
    const input=document.createElement('input');
    input.placeholder='回复顾客';
    input.value=review.reply||'';
    input.required=true;
    const send=document.createElement('button');
    send.textContent=review.reply?'修改 · 0分':'发送 · '+timing.costs.reply+'分';
    form.append(input,send);
    form.onsubmit=event=>{
      event.preventDefault();
      const text=input.value.trim();
      if (!text || !game.reviews.includes(review)) return;
      const first=!review.reply;
      review.reply=text;
      if (first) advanceTime(timing.costs.reply);
      send.textContent='已保存 · 修改免费';
      saveGame();
      render();
    };
    card.append(form);
    comments.append(card);
  }
  showApp('opinions');
  comments.parentElement.scrollTop = 0;
}
function openMap() {
  if (!townApp.hidden) return;
  bellGuide.finish('map');
  bellGuide.learn('map');
  townApp.innerHTML = townMap();
  addWeather(townApp);
  placeCamper(townApp);
  showApp('town-app');
}

// Only the embedded game frame may debit play time.
function accountPlay(source,key) {
  if (source!==screenFrame.contentWindow || !desktop.open || screenFrame.hidden || !Object.hasOwn(timing.arcade,key)) return;
  advanceTime(timing.arcade[key].minutes);
  saveGame();
  render();
}

// 窗口坐标始终相对桌面，最大化时保留原来的尺寸和位置。
const appBar = desktop.querySelector('#app-bar');
const sizeButton = desktop.querySelector('#app-size');
let windowBox, windowDrag;
function fitAppWindow() {
  if (appWindow.hidden || !workspace.clientWidth || !windowBox) return;
  const w = workspace.clientWidth, h = workspace.clientHeight;
  const box = appWindow.classList.contains('expanded') ? {x:0,y:0,w,h} : windowBox;
  box.w = Math.min(w, Math.max(Math.min(340,w*.86), box.w));
  box.h = Math.min(h, Math.max(Math.min(300,h*.8), box.h));
  box.x = Math.max(0, Math.min(w-box.w, box.x));
  box.y = Math.max(0, Math.min(h-box.h, box.y));
  Object.assign(appWindow.style, {
    left:box.x+'px',top:box.y+'px',width:box.w+'px',height:box.h+'px'
  });
}
function expandApp(full) {
  appWindow.classList.toggle('expanded',full);
  sizeButton.textContent = full ? '❐' : '□';
  sizeButton.setAttribute('aria-label', full ? '还原窗口' : '最大化');
  fitAppWindow();
}
function resetAppWindow() {
  const w = workspace.clientWidth, h = workspace.clientHeight;
  const width = w < 500 ? w*.92 : w*.76;
  windowBox = {x:w>=700?w-width-w*.04:(w-width)/2,y:h*.08,w:width,h:h*.84};
  appWindow.classList.remove('sizing');
  expandApp(false);
}
sizeButton.onclick = () => {
  appWindow.classList.toggle('sizing', desktopMotion());
  expandApp(!appWindow.classList.contains('expanded'));
};
new ResizeObserver(fitAppWindow).observe(workspace);
appWindow.addEventListener('pointerdown', e => {
  if (e.button || windowDrag || appWindow.classList.contains('expanded') || e.target.closest('button')) return;
  const edge = e.target.dataset.resize;
  if (!edge && !appBar.contains(e.target)) return;
  e.preventDefault();
  appWindow.classList.remove('sizing');
  appWindow.setPointerCapture(e.pointerId);
  windowDrag = {id:e.pointerId,x:e.clientX,y:e.clientY,edge,box:{...windowBox}};
  appWindow.classList.add('dragging');
});
appWindow.addEventListener('pointermove', e => {
  if (windowDrag?.id !== e.pointerId) return;
  const {x,y,edge,box} = windowDrag;
  const dx=e.clientX-x, dy=e.clientY-y;
  if (!edge) {
    windowBox.x=box.x+dx;
    windowBox.y=box.y+dy;
  } else {
    if (edge.includes('x')) windowBox.w=Math.min(workspace.clientWidth-box.x,box.w+dx);
    if (edge.includes('y')) windowBox.h=Math.min(workspace.clientHeight-box.y,box.h+dy);
  }
  fitAppWindow();
});
appWindow.addEventListener('lostpointercapture', e => {
  if (windowDrag?.id !== e.pointerId) return;
  windowDrag = null;
  appWindow.classList.remove('dragging');
});
