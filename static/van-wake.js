const night = $('#night');
night.addEventListener('cancel', event => {
  if (night.classList.contains('waking')) event.preventDefault();
});

async function wakeUp(hour) {
  if (night.classList.contains('waking')) return;
  if (hour && game.day >= 99) {
    night.close();
    return render(act('sleep',hour));
  }
  const ceiling = night.querySelector('.ceiling');
  const alarm = night.querySelector('.alarm');
  const motion = !document.body.classList.contains('still') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const closed = 'ellipse(80% 0% at 50% 50%)';
  const open = 'ellipse(80% 80% at 50% 50%)';
  night.classList.add('waking');
  alarm.inert = true;
  ceiling.style.clipPath = closed;
  if (!night.open) night.showModal();
  if (motion && hour) {
    await ceiling.animate([{clipPath:open},{clipPath:closed}],{duration:440,easing:'ease-in'}).finished;
  }
  const greeting = hour ? act('sleep',hour) : '';
  render(saveGame() ? (game.tutorial ? '' : greeting) : '存档不可用，进度仅本次有效。');
  night.classList.add('morning');
  ceiling.style.clipPath = open;
  if (motion) {
    await ceiling.animate([{clipPath:closed},{clipPath:open}],{
      delay:320,duration:860,fill:'backwards',easing:'ease-in-out'
    }).finished;
    night.classList.add('rising');
    await ceiling.animate([{transform:'none'},{transform:'translateY(-20%) scale(1.08)'}],
      {delay:800,duration:740,easing:'ease-in-out'}).finished;
  }
  night.close();
  night.classList.remove('waking','morning','rising');
  ceiling.style.clipPath = '';
  alarm.inert = false;
}
