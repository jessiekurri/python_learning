const dialog = document.querySelector('dialog');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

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

const clickKey = 'calculatorClicks';
const resumeKey = 'calculatorRatingResumeAt';
const cooldown = 10 * 60 * 1000;

dialog.addEventListener('close', () => {
  sessionStorage.setItem(clickKey, '0');
  sessionStorage.setItem(resumeKey, Date.now() + cooldown);
  if (/^[1-5]$/.test(dialog.returnValue)) showEffects(dialog.returnValue === '5');
});

function showPendingRating() {
  if (sessionStorage.getItem(clickKey) === '5' && !dialog.open) {
    dialog.returnValue = '';
    dialog.showModal();
  }
}

document.addEventListener('click', event => {
  if (!event.detail || dialog.open || Date.now() < Number(sessionStorage.getItem(resumeKey))) return;
  // The old one-time 'done' marker starts a fresh round.
  const clicks = Number(sessionStorage.getItem(clickKey)) || 0;
  if (clicks < 5) sessionStorage.setItem(clickKey, clicks + 1);
  showPendingRating();
});

window.addEventListener('pageshow', showPendingRating);
showPendingRating();
