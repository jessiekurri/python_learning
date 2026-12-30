// Clockwise parking spots in the same coordinate space as the illustrated road.
const stops = [
  ['store','超市','🏪',180,153,'C245 165 311 82 450 122'],
  ['fashion','服装店','👗',450,122,'C570 164 633 69 723 150','试戴蝴蝶结','🎀'],
  ['repair','修车店','🔧',723,150,'C773 186 709 249 789 301','检查车况','轮胎和车灯一切正常。'],
  ['garage','改装店','🛠️',789,301,'C862 372 789 455 710 449','预览新车漆','🎨 蜜桃粉 · 奶油黄 · 薄荷绿'],
  ['fuel','加油站','⛽',710,449,'C583 444 548 505 450 478','查看油箱'],
  ['books','书店','📚',450,478,'C319 453 301 508 183 453','翻开甜品手册','芒果和冰块各一份，就能做出芒果冰沙。'],
  ['bank','银行','🏦',183,453,'C72 402 159 359 111 301','查询余额'],
  ['market','集市','🎪',111,301,'C48 226 108 141 180 153','逛逛摊位','🐿️ 松鼠正在摆摊，空气里都是烤栗子的香味。']
];
const parked = () => stops.find(s=>s[0]===game.stop) || stops[0];
const position = (x,y) => ({left:x/9+'%',top:y/5.4+'%'});
let driving = false;

function townArtwork() {
  const road = 'M180 153 '+stops.map(s=>s[5]).join(' ');
  const trees = [[50,135],[245,71],[290,79],[570,74],[820,170],[842,200],[239,269],[266,250],[653,265],[687,280],[54,393],[291,489],[595,395],[812,431]];
  return `<svg viewBox="0 0 900 540" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <pattern id="waves" width="64" height="32" patternUnits="userSpaceOnUse"><path d="M4 14q8 7 16 0q8 7 16 0" fill="none" stroke="#b1f3fb" stroke-width="3"/></pattern>
      <pattern id="grass" width="73" height="65" patternUnits="userSpaceOnUse"><circle cx="23" cy="35" r="3" fill="#fff5b2"/><path d="M50 10l4 5 4-5" fill="none" stroke="#8cc863" stroke-width="4"/></pattern>
      <g id="tree"><ellipse rx="20" ry="8" fill="#659c65" opacity=".45"/><path d="M0 0V-28" stroke="#915939" stroke-width="8"/><path d="M0-65Q-39-16 0-15Q39-16 0-65" fill="#51af72" stroke="#34895b" stroke-width="3"/><path d="M0-58Q-20-25-4-29Z" fill="#a3df69"/></g>
      <path id="island" d="M22 139Q43 15 200 27Q355 10 504 21Q820 -10 863 117Q884 190 849 232Q936 373 822 473Q740 537 594 504Q445 553 300 510Q59 547 32 397Q18 339 44 287Q2 241 22 139Z"/>
      <path id="route" d="${road}"/>
    </defs>
    <rect width="900" height="540" fill="url(#waves)"/>
    <use href="#island" fill="#b6e382" stroke="#ffe2a1" stroke-width="20"/>
    <use href="#island" fill="url(#grass)"/>
    <path d="M286 278C300 192 426 211 467 231S597 204 611 277S517 367 456 339S269 376 286 278" fill="#69d4dd" stroke="#fff2bb" stroke-width="10"/>
    ${trees.map(([x,y])=>`<use href="#tree" x="${x}" y="${y}"/>`).join('')}
    <g fill="none" stroke-linecap="round">
      <use href="#route" stroke="#bc8959" stroke-width="43"/>
      <use href="#route" stroke="#fff1bf" stroke-width="38"/>
      <use href="#route" stroke="#e5b477" stroke-width="28"/>
      <use href="#route" stroke="#fff7d9" stroke-width="4" stroke-dasharray="12 15"/>
    </g>
    ${stops.map(([,,,x,y])=>`<circle cx="${x}" cy="${y}" r="11" fill="#fff4be" stroke="#96583c" stroke-width="4"/>`).join('')}
  </svg>`;
}

function trip(key,origin=game.stop) {
  const size=stops.length;
  const forward=(stops.findIndex(s=>s[0]===key)-stops.findIndex(s=>s[0]===origin)+size)%size;
  const direction=forward===size/2?(game.direction||1):forward<size/2?1:-1;
  const distance=Math.min(forward,size-forward);
  return {direction,fuel:distance*fuelRules.perStop,minutes:distance*timing.costs.stop};
}
function townMap() {
  return `${townArtwork()}<div class="lake">晴风小镇<br><small class="map-fuel">⛽ ${game.fuel} / ${tankCapacity} L${fuelMeter()}</small></div>
  ${stops.map(([key,name,icon,x,y])=>`<div class="pin" style="left:${x/9}%;top:${y/5.4}%">
    ${button('drive',`<span>${icon}</span>${name}<small>${trip(key).minutes}分 · ${trip(key).fuel}L</small>`,key,game.open)}</div>`).join('')}
  <div id="camper" aria-hidden="true">${van}</div>`;
}

function placeCamper(surface) {
  const [,,,x,y] = parked();
  Object.assign(surface.querySelector('#camper').style,position(x,y));
  surface.querySelector('#camper').style.transform='scaleX('+(-(game.direction||1))+')';
  const [roof,body,base]=game.trim.panels.map(paintColor);
  surface.querySelector('#camper .truck').style.background = `linear-gradient(${roof} 18%,${body} 18% 55%,${base} 55%)`;
}

async function drive(key, surface = scene) {
  if (game.open || driving) return;
  const {direction,minutes,fuel}=trip(key);
  if (fuel>game.fuel) return;
  const from = stops.indexOf(parked());
  const to = stops.findIndex(s=>s[0]===key);
  const path = surface.querySelector('#route');
  const marker = surface.querySelector('#camper');
  const total = path.getTotalLength();
  // Use actual segment lengths only to animate the selected station route.
  const ruler = path.cloneNode();
  let start = 0, end = 0;
  for (let i=0;i<Math.max(from,to);i++) {
    const [,,,x,y,curve] = stops[i];
    ruler.setAttribute('d',`M${x} ${y} ${curve}`);
    const length = ruler.getTotalLength();
    if (i<from) start += length;
    if (i<to) end += length;
  }
  let delta = end-start;
  if (delta && Math.sign(delta)!==direction) delta+=direction*total;
  driving = true;
  if (surface === scene) $('footer').textContent = '正在前往'+stops[to][1]+'…';
  if (delta && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const frames = Array.from({length:81},(_,i)=>{
      const {x,y} = path.getPointAtLength((start+delta*i/80+total)%total);
      return position(x,y);
    });
    try {
      if (direction!==(game.direction||1)) {
        await marker.animate([{transform:'scaleX('+direction+')'},{transform:'scaleX('+(-direction)+')'}],
          {duration:300,easing:'ease-in-out',fill:'forwards'}).finished;
      }
      await marker.animate(frames,{duration:520+Math.abs(delta),easing:'ease-in-out',fill:'forwards'}).finished;
    } catch (error) {
      driving = false;
      if (error.name === 'AbortError') return;
      throw error;
    }
  }
  driving = false;
  if (surface !== scene) {
    if (!marker.isConnected || !desktop.open || surface.hidden) return;
    desktop.close();
  }
  if (fuel) {
    bellGuide.finish('drive');
    game.fuel=Math.max(0,game.fuel-fuel);
  }
  if (minutes) game.direction=direction;
  game.stop = key;
  current = key==='store'?'store':'visit';
  advanceTime(minutes);
  if (!game.finished && stranded()) return rescueVan();
  render(saveGame()?'':'停车位置未保存。');
}
