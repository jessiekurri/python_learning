const catScriptUrl = document.currentScript.src || new URL("/static/cats.js", document.baseURI);
function initCatAd() {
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
  const atStart = () => document.body.classList.contains('on-start');
  let frame;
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

  function clearFrame() {
    frame?.remove();
    frame = null;
  }

  function captureFrame() {
    if (frame) return frame.src;
    if (!video.videoWidth || video.readyState < 2) return;
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 640 / video.videoWidth, 420 / video.videoHeight);
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.9);
  }

  function updateSkip() {
    if (frame) return;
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
    try {
      sessionStorage.setItem(resumeKey, JSON.stringify({
        ...pending, image: captureFrame(), label: countdown.textContent, canSkip: !skip.hidden
      }));
    } catch {
      // Local file previews or full storage may prevent saving a video frame.
      sessionStorage.setItem(resumeKey, JSON.stringify(pending));
    }
  }

  function hide() {
    clearFrame();
    video.pause();
    ad.hidden = true;
  }

  function show() {
    const options = clips.filter(id => String(id) !== last);
    last = String(options[Math.floor(Math.random() * options.length)]);
    sessionStorage.setItem('catLast', last);
    playClip(0);
  }

  function playClip(time, saved) {
    clearFrame();
    video.src = new URL('cats/' + last + '.mp4', catScriptUrl).href;
    if (time > 0) video.currentTime = time;
    skip.hidden = true;
    countdown.hidden = false;
    countdown.textContent = 'Loading…';
    if (saved?.image) {
      frame = new Image();
      frame.className = 'resume-frame';
      frame.decoding = 'sync';
      frame.alt = '';
      frame.src = saved.image;
      ad.append(frame);
      skip.hidden = !saved.canSkip;
      countdown.hidden = saved.canSkip;
      countdown.textContent = saved.label;
    }
    video.muted = true;
    ad.hidden = false;
    playVideo();
  }

  function playVideo() {
    video.play().catch(error => {
      if (error.name !== 'AbortError') hide();
    });
  }

  function resumeClip() {
    if (!pending || document.hidden || atStart()) return;
    const saved = pending;
    pending = null;
    sessionStorage.removeItem(resumeKey);
    last = saved.clip;
    playClip(saved.time, saved);
  }

  ad.addEventListener('click', event => event.stopPropagation());
  skip.addEventListener('click', () => {
    if (!skip.hidden) hide();
  });
  video.addEventListener('playing', () => {
    if (!frame) return updateSkip();
    const current = frame;
    const reveal = () => {
      if (current !== frame || video.paused) return;
      clearFrame();
      updateSkip();
    };
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(reveal);
    else requestAnimationFrame(() => requestAnimationFrame(reveal));
  });
  video.addEventListener('durationchange', updateSkip);
  video.addEventListener('timeupdate', updateSkip);
  video.addEventListener('ended', hide);
  video.addEventListener('error', hide);

  function tick() {
    if (!enabled || atStart()) return;
    const now = performance.now();
    const elapsed = now - previous;
    previous = now;
    if (document.hidden) return;
    if (pending) return resumeClip();
    if (ad.hidden && document.querySelector('dialog[open]')) return;
    if (!ad.hidden && video.paused) {
      return playVideo();
    }
    remaining -= elapsed;
    if (remaining <= 0 && ad.hidden) {
      remaining = interval;
      show();
    }
  }

  // Keep the same video element and playback position for in-page exits.
  document.addEventListener('shopexit', () => video.pause());
  document.addEventListener('shopenter', () => {
    previous = performance.now();
    if (pending) resumeClip();
    else if (!ad.hidden) playVideo();
  });
  setInterval(tick, 250);
  document.addEventListener('visibilitychange', () => {
    previous = performance.now();
    if (!document.hidden) resumeClip();
  });
  window.addEventListener('pagehide', () => {
    suspend();
    pending = null; // A cached page must read the latest progress on pageshow.
    sessionStorage.setItem('catRemaining30', remaining);
  });
  function restoreAd() {
    previous = performance.now();
    remaining = Number(sessionStorage.getItem('catRemaining30') ?? interval);
    last = sessionStorage.getItem('catLast');
    syncAds();
    pending = JSON.parse(sessionStorage.getItem(resumeKey));
    if (pending && !atStart()) resumeClip();
    else hide();
  }
  restoreAd();
  window.addEventListener('pageshow', event => {
    if (event.persisted) restoreAd();
  });
}
