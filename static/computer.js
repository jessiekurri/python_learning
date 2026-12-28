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

function showApp(id) {
  homeButton.hidden = id === 'os-apps';
  workspace.hidden = id === 'os-games';
  screenFrame.hidden = !workspace.hidden;
  desktop.querySelector('#os-settings').hidden = workspace.hidden || id === 'wallpapers';
  for (const panel of workspace.children) panel.hidden = panel.id !== id;
  if (workspace.hidden) screenFrame.src = screenFrame.dataset.href;
  else screenFrame.removeAttribute('src');
}
function setWallpaper(view) {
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
