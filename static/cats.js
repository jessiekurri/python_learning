(() => {
  const scriptUrl = document.currentScript.src;
  const ad = document.querySelector('#cat-ad');
  const video = ad.querySelector('video');
  const clips = [1779, 15262, 9949, 26374, 14184, 32471, 26370, 26381];
  const interval = 30000;
  let remaining = Number(sessionStorage.getItem('catRemaining30') ?? interval);
  let last = sessionStorage.getItem('catLast');
  let previous = performance.now();
  const skip = ad.querySelector('button');

  const countdown = ad.querySelector('span');

  const toggle = document.querySelector('#admin-ads');
  const adsKey = 'jessies-shop.show-ads';
  let enabled = true;

  function syncAds() {
    enabled = localStorage.getItem(adsKey) !== 'false';
    if (toggle) toggle.checked = enabled;
    if (!enabled) {
      hide();
      remaining = interval;
      sessionStorage.removeItem('catRemaining30');
    }
    previous = performance.now();
  }

  toggle?.addEventListener('change', () => {
    const status = document.querySelector('#admin-status');
    try {
      localStorage.setItem(adsKey, String(toggle.checked));
      syncAds();
      status.textContent = enabled ? 'Ads enabled.' : 'Ads disabled.';
    } catch {
      toggle.checked = enabled;
      status.textContent = 'Could not save ad settings.';
    }
  });
  window.addEventListener('storage', event => {
    if (event.key === adsKey || event.key === null) syncAds();
  });
  syncAds();

  function updateSkip() {
    const wait = video.duration - video.currentTime - 5;
    skip.hidden = !Number.isFinite(wait) || wait > 0;
    countdown.hidden = !skip.hidden;
    countdown.textContent = Number.isFinite(wait) && wait > 0
      ? 'Skip in ' + Math.ceil(wait) + 's'
      : 'Loading…';
  }

  function hide() {
    video.pause();
    ad.hidden = true;
  }

  function show() {
    const options = clips.filter(id => String(id) !== last);
    last = String(options[Math.floor(Math.random() * options.length)]);
    sessionStorage.setItem('catLast', last);
    video.src = new URL('cats/' + last + '.mp4', scriptUrl).href;
    skip.hidden = true;
    countdown.hidden = false;
    countdown.textContent = 'Loading…';
    video.muted = true;
    ad.hidden = false;
    video.play().catch(hide);
  }

  ad.addEventListener('click', event => event.stopPropagation());
  skip.addEventListener('click', () => {
    if (!skip.hidden) hide();
  });
  video.addEventListener('durationchange', updateSkip);
  video.addEventListener('timeupdate', updateSkip);
  video.addEventListener('ended', hide);
  video.addEventListener('error', hide);

  function tick() {
    if (!enabled) return;
    const now = performance.now();
    const elapsed = now - previous;
    previous = now;
    if (document.hidden || document.querySelector('dialog[open]')) {
      if (!ad.hidden) hide();
      return;
    }
    if (!ad.hidden && video.paused) return;
    remaining -= elapsed;
    if (remaining <= 0 && ad.hidden) {
      remaining = interval;
      show();
    }
  }

  setInterval(tick, 250);
  document.addEventListener('visibilitychange', () => {
    previous = performance.now();
    if (document.hidden) hide();
  });
  window.addEventListener('pagehide', () => {
    hide();
    sessionStorage.setItem('catRemaining30', remaining);
  });
  window.addEventListener('pageshow', () => {
    previous = performance.now();
    remaining = Number(sessionStorage.getItem('catRemaining30') ?? interval);
    last = sessionStorage.getItem('catLast');
    syncAds();
  });
})();
