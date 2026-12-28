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
  const resumeKey = 'jessies-shop.paused-cat-ad';
  let pending = null;
  let enabled = true;

  function syncAds() {
    enabled = localStorage.getItem(adsKey) !== 'false';
    if (toggle) toggle.checked = enabled;
    if (!enabled) {
      hide();
      pending = null;
      sessionStorage.removeItem(resumeKey);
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

  function suspend() {
    if (ad.hidden) return;
    video.pause();
    pending = {clip: last, time: video.currentTime};
    sessionStorage.setItem(resumeKey, JSON.stringify(pending));
    ad.hidden = true;
  }

  function hide() {
    video.pause();
    ad.hidden = true;
  }

  function show() {
    const options = clips.filter(id => String(id) !== last);
    last = String(options[Math.floor(Math.random() * options.length)]);
    sessionStorage.setItem('catLast', last);
    playClip(0);
  }

  function playClip(time) {
    video.src = new URL('cats/' + last + '.mp4', scriptUrl).href;
    if (time > 0) video.currentTime = time;
    skip.hidden = true;
    countdown.hidden = false;
    countdown.textContent = 'Loading…';
    video.muted = true;
    ad.hidden = false;
    playVideo();
  }

  function playVideo() {
    video.play().catch(error => {
      if (error.name !== 'AbortError') hide();
    });
  }

  ad.querySelector('a').addEventListener('click', event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    suspend();
  });

  function resumeClip() {
    if (!pending || document.hidden) return;
    const {clip, time} = pending;
    pending = null;
    sessionStorage.removeItem(resumeKey);
    last = clip;
    playClip(time);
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
    if (document.hidden) return;
    if (pending) return resumeClip();
    if (document.querySelector('dialog[open]')) {
      if (!ad.hidden && !video.paused) video.pause();
      return;
    }
    if (!ad.hidden && video.paused) {
      return playVideo();
    }
    if (ad.hasAttribute('data-resume-only')) return;
    remaining -= elapsed;
    if (remaining <= 0 && ad.hidden) {
      remaining = interval;
      show();
    }
  }

  setInterval(tick, 250);
  document.addEventListener('visibilitychange', () => {
    previous = performance.now();
    if (document.hidden) suspend();
    else resumeClip();
  });
  window.addEventListener('pagehide', () => {
    suspend();
    pending = null; // A cached page must read the latest progress on pageshow.
    sessionStorage.setItem('catRemaining30', remaining);
  });
  window.addEventListener('pageshow', () => {
    previous = performance.now();
    remaining = Number(sessionStorage.getItem('catRemaining30') ?? interval);
    last = sessionStorage.getItem('catLast');
    syncAds();
    pending = JSON.parse(sessionStorage.getItem(resumeKey));
    resumeClip();
  });
})();
