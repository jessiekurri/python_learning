const desktop = document.querySelector('#computer-screen');
const screenFrame = desktop.querySelector('iframe');
const workspace = desktop.querySelector('#workspace');
const homeButton = desktop.querySelector('#os-home');
const wallpaperOptions = desktop.querySelectorAll('[data-view]');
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
  showApp('os-apps');
  desktop.showModal();
}
desktop.addEventListener('close', () => screenFrame.removeAttribute('src'));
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
desktop.querySelector('#os-reviews').onclick = () => {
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
};
desktop.querySelector('#os-map').onclick = () => {
  desktop.close();
  current = 'map';
  render();
};
