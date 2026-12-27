const rating = document.querySelector('#rating');
const warning = document.querySelector('#error');
const dialog = document.querySelector('dialog');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function checkRating() {
  const high = rating.validity.rangeOverflow;
  warning.hidden = !high;
  rating.setAttribute('aria-invalid', String(high));
  if (high && !reduced.matches) {
    rating.animate([0, -4, 4, -3, 3, 0].map(x => ({
      transform: 'translateX(' + x + 'px)'
    })), 320);
  }
}
rating.addEventListener('input', checkRating);
rating.addEventListener('invalid', event => {
  if (rating.validity.rangeOverflow) {
    event.preventDefault();
    rating.focus();
    checkRating();
  }
});
checkRating();

function showEffects(happy) {
  const layer = document.querySelector('#effects');
  const count = reduced.matches ? 15 : 100;
  for (let i = 0; i < count; i++) {
    const icon = document.createElement('span');
    const burst = happy && i % 3 === 0;
    icon.textContent = happy ? (burst ? '🎆' : '🎈') : '😭';
    icon.style.left = Math.random() * 96 + '%';
    icon.style.fontSize = (burst ? 54 : 24) + Math.random() * 30 + 'px';
    layer.append(icon);
    if (reduced.matches || burst) {
      icon.style.top = Math.random() * 90 + '%';
    } else {
      icon.style.top = happy ? '105%' : '-80px';
    }
    const frames = reduced.matches ? [{opacity: 1}, {opacity: 0}]
      : burst ? [{transform:'scale(0)'}, {transform:'scale(1.4)'}, {opacity:0}]
      : [{transform:'translateY(0)'}, {transform:happy ? 'translateY(-125vh)' : 'translateY(125vh)'}];
    icon.animate(frames, {
      delay: reduced.matches ? 0 : Math.random() * 2200,
      duration: reduced.matches ? 1500 : burst ? 1100 : 2000 + Math.random() * 900,
      fill: 'both'
    }).onfinish = () => icon.remove();
  }
}

// Keep the fifth click pending across form submissions until the dialog closes.
const clickKey = 'calculatorClicks';
const savedClicks = sessionStorage.getItem(clickKey);
let clicks = savedClicks === 'done' ? 5 : Number(savedClicks);

dialog.addEventListener('close', () => {
  sessionStorage.setItem(clickKey, 'done');
  if (/^[1-5]$/.test(dialog.returnValue)) showEffects(dialog.returnValue === '5');
});

document.addEventListener('click', event => {
  // A label can forward a second, synthetic click to its input.
  if (!event.detail || clicks >= 5) return;
  clicks += 1;
  sessionStorage.setItem(clickKey, clicks);
  if (clicks === 5) dialog.showModal();
});

if (savedClicks === '5') dialog.showModal();
