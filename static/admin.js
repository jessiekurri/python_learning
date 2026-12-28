function initAdminPanel() {
  const byId = id => document.getElementById(id);
  const panel = byId('admin-panel');
  const grip = byId('admin-grip');
  const tab = byId('admin-tab');
  const usd = byId('admin-usd');
  const points = byId('admin-points');
  const status = byId('admin-status');
  const key = 'jessies-shop.game-points.v2';
  const clamp = (value, max) => Math.max(0, Math.min(value, max));
  const layoutKey = 'jessies-shop.admin-layout';
  let drag, slide, dockingSide;

  function scores() {
    return JSON.parse(localStorage.getItem(key)) ?? {
      points: Number(localStorage.getItem('jessies-shop.game-points.v1')), redeemed: []
    };
  }

  function refresh() {
    try {
      if (document.activeElement !== usd) usd.value = (shopState.read().cents / 100).toFixed(2);
      if (document.activeElement !== points) points.value = scores().points;
    } catch {
      status.textContent = 'Browser storage unavailable.';
    }
  }

  function editor(form, input, scale, save, message) {
    form.onsubmit = event => {
      event.preventDefault();
      const amount = input.valueAsNumber;
      const value = Math.round(amount * scale);
      if (!Number.isSafeInteger(value) || value < 0 || value / scale !== amount) {
        status.textContent = 'Enter a valid nonnegative amount.';
        return;
      }
      try {
        save(value);
        input.value = scale === 100 ? amount.toFixed(2) : amount;
        status.textContent = message;
      } catch {
        status.textContent = 'Could not save to browser storage.';
      }
    };
  }
  editor(byId('admin-wallet'), usd, 100, cents =>
    shopState.save({...shopState.read(), cents}), 'Wallet updated.');
  editor(byId('admin-score'), points, 1, value => {
    localStorage.setItem(key, JSON.stringify({...scores(), points:value}));
    window.dispatchEvent(new Event('adminpoints'));
  }, 'Points updated.');

  function move(x,y) {
    panel.style.left = clamp(x, innerWidth - panel.offsetWidth) + 'px';
    panel.style.top = clamp(y, innerHeight - panel.offsetHeight) + 'px';
  }
  function showTab(side, top) {
    panel.hidden = true;
    tab.hidden = false;
    tab.dataset.side = side;
    tab.style.left = side === 'left' ? '0' : 'auto';
    tab.style.right = side === 'right' ? '0' : 'auto';
    tab.style.top = clamp(top, innerHeight - tab.offsetHeight) + 'px';
  }
  function dock(side) {
    if (slide) return;
    const top = panel.offsetTop;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      showTab(side, top);
      return;
    }
    const dx = side === 'left' ? -panel.offsetLeft - panel.offsetWidth - 32
      : innerWidth - panel.offsetLeft + 32;
    dockingSide = side;
    panel.inert = true;
    slide = panel.animate([{transform:'translateX(0)'}, {transform:'translateX(' + dx + 'px)'}],
      {duration:360, easing:'cubic-bezier(.4,0,.2,1)'});
    slide.onfinish = () => {
      showTab(side, top);
      panel.inert = false;
      slide = dockingSide = null;
    };
  }

  window.addEventListener('pagehide', () => {
    if (panel.hidden && tab.hidden) return;
    const side = dockingSide || (tab.hidden ? null : tab.dataset.side);
    const top = panel.hidden ? tab.offsetTop : panel.offsetTop;
    sessionStorage.setItem(layoutKey, JSON.stringify({side, top, left:panel.offsetLeft}));
    slide?.cancel();
    slide = dockingSide = drag = null;
    panel.inert = false;
  });
  function restoreLayout() {
    panel.hidden = tab.hidden = true;
    const saved = JSON.parse(sessionStorage.getItem(layoutKey));
    if (!saved) return;
    refresh();
    if (saved.side) return showTab(saved.side, saved.top);
    panel.hidden = false;
    move(saved.left, saved.top);
    if (document.body.hasAttribute('data-game-room')) {
      dock(panel.offsetLeft + panel.offsetWidth / 2 <= innerWidth / 2 ? 'left' : 'right');
    }
  }
  restoreLayout();
  window.addEventListener('pageshow', event => {
    if (event.persisted) restoreLayout();
  });

  for (const button of grip.querySelectorAll('[data-side]')) {
    button.onclick = () => dock(button.dataset.side);
  }
  tab.onclick = () => {
    panel.hidden = false;
    move(tab.dataset.side === 'left' ? 8 : innerWidth - panel.offsetWidth - 8, tab.offsetTop);
    tab.hidden = true;
  };
  grip.onpointerdown = event => {
    if (event.button !== 0 || event.target.closest('button') || drag) return;
    event.preventDefault();
    drag = {id:event.pointerId, x:event.clientX - panel.offsetLeft, y:event.clientY - panel.offsetTop};
    grip.setPointerCapture(event.pointerId);
  };
  grip.onpointermove = event => {
    if (event.pointerId === drag?.id) move(event.clientX - drag.x, event.clientY - drag.y);
  };
  grip.onpointerup = event => {
    if (event.pointerId !== drag?.id) return;
    const x = event.clientX - drag.x;
    move(x, event.clientY - drag.y);
    if (x < -24) dock('left');
    else if (x + panel.offsetWidth > innerWidth + 24) dock('right');
  };
  grip.onlostpointercapture = () => { drag = null; };
  window.addEventListener('resize', () => {
    if (!panel.hidden) move(panel.offsetLeft, panel.offsetTop);
    if (!tab.hidden) tab.style.top = clamp(tab.offsetTop, innerHeight - tab.offsetHeight) + 'px';
  });
  byId('admin-close').onclick = () => {
    panel.hidden = tab.hidden = true;
    sessionStorage.removeItem(layoutKey);
  };
  document.addEventListener('keydown', event => {
    const search = event.target;
    if (search.id !== 'product-search') return;
    if (slide || event.key !== 'Enter' || event.isComposing || search.value !== 'jessie') return;
    event.preventDefault();
    search.value = '';
    search.dispatchEvent(new Event('input', {bubbles:true}));
    search.blur();
    panel.hidden = false;
    tab.hidden = true;
    status.textContent = 'This browser only';
    refresh();
    move(20, (innerHeight - panel.offsetHeight) / 2);
  });
  for (const event of ['storage','shopchange','gamepoints']) {
    window.addEventListener(event, () => {
      if (!panel.hidden || !tab.hidden) refresh();
    });
  }
}
