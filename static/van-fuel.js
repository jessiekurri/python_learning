const tankCapacity = 30;
const fuelPrice = 1;

function pumpDesk() {
  return `<div class="pump-desk">
    <div class="fuel-level">当前油量　${game.fuel} / ${tankCapacity} L
      <meter min="0" max="${tankCapacity}" value="${game.fuel}"></meter>
    </div>
    <div class="quote">$${fuelPrice.toFixed(2)} / L<br>加油 ${timing.costs.fuel} 分钟</div>
  </div>`;
}

function previewFuel(pin) {
  const quote = scene.querySelector('.quote');
  const remaining = tankCapacity - game.fuel;
  const litres = Math.min(remaining, Math.floor(game.cash / fuelPrice));
  if (!remaining || !litres) {
    quote.textContent = remaining ? '余额不足，无法加油。' : '目前油箱已满。';
    return;
  }
  pin.disabled = true;
  const studio = pin.parentElement;
  studio.insertAdjacentHTML('beforeend', `<svg class="hose" aria-hidden="true">
    <path stroke="#483645" stroke-width="9"/><path stroke="#ffcc52" stroke-width="4" stroke-dasharray="9 9"/>
  </svg>`);
  const hose = studio.querySelector('.hose');
  positionHose(pin);
  quote.innerHTML = `<div class="pump-preview">
    <div class="pump-flow">⛽<progress max="1" value="0"></progress></div>
    <output></output></div>
    <div class="pump-actions"><button class="cancel-fuel">取消</button>
    <button class="confirm-fuel" hidden>确认 · ${timing.costs.fuel} 分钟</button></div>`;
  const bar = quote.querySelector('progress');
  const output = quote.querySelector('output');
  const confirm = quote.querySelector('.confirm-fuel');
  const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.min(3500,1200+litres*150);
  const start = performance.now();
  // Only the preview changes during pumping. Leaving the scene discards this quote.
  function animate(now) {
    if (!bar.isConnected) return;
    const fraction = duration ? Math.min(1, Math.max(0,(now-start)/duration)) : 1;
    const amount = litres * fraction;
    bar.value = fraction;
    output.textContent = '+'+amount.toFixed(2)+' L × $'+fuelPrice.toFixed(2)+' = $'+(amount*fuelPrice).toFixed(2);
    if (fraction < 1) return requestAnimationFrame(animate);
    hose.remove();
    confirm.hidden = false;
    $('footer').textContent = '确认后才会扣款并更新油量';
  }
  quote.querySelector('.cancel-fuel').onclick = () => render('已取消，油量和余额不变。');
  confirm.onclick = () => {
    const cost = litres * fuelPrice;
    if (!confirm.isConnected || confirm.hidden || game.cash < cost || game.fuel+litres > tankCapacity) return;
    confirm.disabled = true;
    game.cash -= cost;
    game.fuel += litres;
    advanceTime(timing.costs.fuel);
    render(saveGame() ? '加油完成 · 已加 '+litres+' L，支付 $'+cost : '进度仅本次有效。');
  };
  requestAnimationFrame(animate);
}

function positionHose(pin) {
  const hose = pin.parentElement.querySelector('.hose');
  if (!hose) return;
  const x=pin.offsetLeft, y=pin.offsetTop;
  const w=hose.clientWidth, h=hose.clientHeight;
  const edge=x<w/2 ? 0 : w;
  for (const path of hose.children) {
    path.setAttribute('d',`M${edge} ${h} Q${edge} ${y} ${x} ${y}`);
  }
}
