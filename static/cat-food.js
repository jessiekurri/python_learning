(() => {
  const player = document.querySelector('#cat-player');
  const base = new URL('cats/', document.currentScript.src);
  const clips = [1779, 15262, 9949, 26374, 14184, 32471, 26370, 26381];
  const key = 'catFoodPlaylist';
  let previous;
  let remaining = [];
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    previous = saved?.previous;
    remaining = clips.filter(id => saved?.remaining?.includes(id));
  } catch {
    // Without session storage, shuffle for this visit only.
  }

  function playNext() {
    if (!remaining.length) remaining = [...clips];
    const options = remaining.filter(id => id !== previous);
    const next = options[Math.floor(Math.random() * options.length)];
    remaining = remaining.filter(id => id !== next);
    previous = next;
    try {
      sessionStorage.setItem(key, JSON.stringify({ previous, remaining }));
    } catch {
      // Playback can continue in memory.
    }
    player.src = new URL(next + '.mp4', base).href;
    player.play().catch(() => { player.controls = true; });
  }

  player.addEventListener('ended', playNext);
  playNext();
})();
