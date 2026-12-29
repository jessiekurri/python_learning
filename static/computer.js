const desktop = document.querySelector('#computer-screen');
const screenFrame = desktop.querySelector('iframe');
const workspace = desktop.querySelector('#workspace');
const homeButton = desktop.querySelector('#os-home');
const wallpaperOptions = desktop.querySelectorAll('[data-view]');
const osSearch = desktop.querySelector('#os-search');
const search = desktop.querySelector('#os-search-input');
const searchResults = desktop.querySelector('#os-search-results');
const searchEmpty = desktop.querySelector('#os-search-empty');
const adminCommand = 'jessie';
const normalize = text => text.toLowerCase().normalize('NFD')
  .replace(/\p{M}/gu, '').replace(/[-\s]+/g, ' ').trim();
const osAppCatalog = [
  {id:'os-reviews', icon:'🐶', name:'动物点评', keywords:'点评 评价 评论 顾客 reviews opinions', run:openReviews},
  {id:'os-map', icon:'🗺️', name:'小镇地图', keywords:'地图 导航 map town', run:openMap},
  {id:'os-games', icon:'🎮', name:'游戏大厅', keywords:'游戏 小游戏 积分 商城 games arcade points', run:() => showApp('os-games')},
  {id:'os-settings', icon:'⚙︎', name:'桌面设置', keywords:'设置 壁纸 主题 wallpaper settings', run:() => showApp('wallpapers')}
].map(app => ({...app, text:normalize(app.name + ' ' + app.keywords)}));
let activeResult = 0;
const fitScreen = new ResizeObserver(([entry]) => {
  const frame = entry.target.getBoundingClientRect();
  desktop.style.width = frame.width+'px';
  desktop.style.height = frame.height+'px';
});
fitScreen.observe(document.querySelector('main'));

function desktopMotion() {
  return desktop.open && !document.body.classList.contains('still') &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function showApp(id) {
  const games = id === 'os-games';
  homeButton.hidden = id === 'os-apps';
  desktop.querySelector('#os-settings').hidden = games || id === 'wallpapers';
  if (games) {
    screenFrame.src = screenFrame.dataset.href;
    return;
  }
  screenFrame.hidden = true;
  screenFrame.removeAttribute('src');
  workspace.inert = false;
  for (const panel of workspace.children) panel.hidden = panel.id !== id;
  if (desktopMotion()) desktop.querySelector('#'+id).animate(
    [{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}],
    {duration:300,easing:'ease-out'});
}
screenFrame.addEventListener('load', () => {
  if (!desktop.open || !screenFrame.hasAttribute('src')) return;
  try {
    screenFrame.contentWindow.addEventListener('keydown', handleDesktopKeydown, true);
  } catch { /* Same-origin expected; ignore if blocked. */ }
  workspace.inert = true;
  screenFrame.hidden = false;
  if (desktopMotion()) screenFrame.animate([{opacity:0},{opacity:1}],{duration:320});
});
function setWallpaper(view) {
  if (desktopMotion() && workspace.dataset.view !== view) {
    const old = getComputedStyle(workspace);
    workspace.style.setProperty('--previous-wallpaper',old.backgroundImage);
    workspace.style.setProperty('--previous-size',old.backgroundSize);
    workspace.animate([{opacity:1},{opacity:0}],{
      pseudoElement:'::before',duration:440,easing:'ease-in-out'
    });
  }
  workspace.dataset.view = view;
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
    openSearch();
    return;
  }
  if (event.key === 'Escape' && !osSearch.hidden) {
    event.preventDefault();
    event.stopPropagation();
    closeSearch();
  }
}
document.addEventListener('keydown', handleDesktopKeydown, true);
document.addEventListener('openadmin', () => {
  const panel = document.getElementById('admin-panel');
  const tab = document.getElementById('admin-tab');
  if (desktop.open && panel && tab) desktop.append(panel, tab);
}, true);
desktop.addEventListener('close', () => {
  closeSearch();
  screenFrame.removeAttribute('src');
  const panel = document.getElementById('admin-panel');
  const tab = document.getElementById('admin-tab');
  if (panel && tab && panel.parentElement === desktop) document.body.append(panel, tab);
});
desktop.querySelector('#os-search-open').onclick = openSearch;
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
homeButton.onclick = () => showApp('os-apps');
desktop.querySelector('#os-games').onclick = () => showApp('os-games');
desktop.querySelector('#os-settings').onclick = () => showApp('wallpapers');
for (const option of wallpaperOptions) {
  option.onclick = () => {
    game.wallpaper = option.dataset.view;
    setWallpaper(game.wallpaper);
    saveGame();
    showApp('os-apps');
  };
}
function openReviews() {
  desktop.querySelector('#business').textContent = '接待 '+game.served+' 位 · 售出 '+game.found.length+' 种 · '+(game.order==='waiting'?'暂无订单':recipe()[1]);
  const comments = desktop.querySelector('#comments');
  comments.textContent = game.reviews?.length ? '' : '还没有点评，等顾客尝过甜品再来看看吧！';
  const notes = ['好吃到舔爪爪！','甜度刚好，下次还来！','想再打包一份！','今天的小确幸～','一口就爱上了！'];
  for (const {guest,dish,day} of game.reviews || []) {
    const card = document.createElement('article');
    const name = document.createElement('b');
    name.textContent = guests[guest].join(' ')+' · 第 '+day+' 天';
    card.append(name,recipes[dish][0]+' '+recipes[dish][1]+'，'+notes[guest]);
    comments.append(card);
  }
  showApp('opinions');
  comments.parentElement.scrollTop = 0;
}
function openMap() {
  desktop.close();
  current = 'map';
  render();
}
desktop.querySelector('#os-reviews').onclick = openReviews;
desktop.querySelector('#os-map').onclick = openMap;
