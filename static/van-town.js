let aisle = 0;
function guestCard(order) {
  const {guest,left,items,patience,initial}=order;
  const [face,name]=guests[guest];
  const price=items.reduce((sum,i)=>sum+recipes[i][2],0);
  const totalTime=items.reduce((sum,i)=>sum+recipes[i][4],0);
  const label=Object.entries(counts(left)).map(([i,n])=>recipes[i][0]+recipes[i][1]+(n>1?'×'+n:'')).join('<br>');
  return `<div class="guest">
    <button class="${patience<initial*timing.warning?'urgent':''}" data-act="serve" data-key="${guest}" aria-pressed="${order===hintedOrder()}">
      <strong>${label}</strong><big>${face}</big>
      <small>${name} ${items.length-left.length}/${items.length} $${price} ${totalTime}分</small>
      <meter min="0" max="${initial}" low="${initial*timing.warning}" optimum="${initial}" value="${patience}" aria-label="剩余耐心"></meter>
    </button></div>`;
}
function counter() {
  const prep=!game.queue.length;
  const s=shift();
  let display='';
  if (game.time<s.open) {
    display=(shortage()?'备货不足 · 仍可营业<br>'+button('supplies','去超市')+' ':'食材充足<br>')+
      button('open',game.story && !game.story.complete?'开始营业':'营业');
  } else display=game.open?'请先制作第一份料理':'今日已打烊 · 明天见！';
  const outside = prep ? `<div class="bubble">${display}</div>` :
    `<div class="line">${game.queue.map(guestCard).join('')}</div>`;
  return `<div class="awning"></div><div class="outside">${outside}</div>${kitchen()}`;
}

function supermarket() {
  const [name,subtitle,keys] = aisles[aisle];
  return `<div class="market bay${aisle}">
    <div class="aisle-tabs">${aisles.map(([label],i)=>button('aisle',label,i,i===aisle)).join('')}</div>
    <div class="shop-sign"><small>✦　${subtitle}　✦</small>${name}</div>
    <div class="rack ${keys.length===8?'wide':''}">${keys.map(key=>{
      const [icon,label,cost] = ingredients[key];
      return button('buy',`<big>${icon}</big><b>${label} $${cost} · ${packSize(key)}份</b><small>${stockLabel(key)}</small>`,key);
    }).join('')}</div>
    <div class="market-actions">${bellGuide.marketBell()}${button('basket',basketLabel())}</div></div>`;
}

function destination() {
  const [key,,,,,,label] = parked();
  if(['garage','repair','fuel'].includes(key)) return workshop(key);
  if(key==='fashion') return `<div class="boutique">${$('#boutique').innerHTML}${button('visit',label)}</div>`;
  if(key==='books') return `<div class="bookshop">${$('#bookshop').innerHTML}${button('visit',label)}</div>`;
  if(key==='market') return `<div class="town-fair">${$('#town-fair').innerHTML}${button('visit',label)}</div>`;
  if(key==='bank') return `<div class="bank-room">${$('#bank-room').innerHTML}
    ${button('visit','还款','repay')}${button('visit','贷款','bank')}</div>`;
}

function updateClock() {
  const playing = current !== 'lobby';
  const time = game?.time || 0;
  document.body.classList.toggle('afternoon',playing && time>=shift().close && time<timing.dusk);
  document.body.classList.toggle('evening',playing && (time%1440 >= timing.dusk || time%1440 < timing.dawn));
  $('.hud').hidden = !playing;
  $('#clock').textContent = playing ? '第 '+game.day+' 天　'+formatTime(time) : '';
  $('#os-time').textContent=$('#clock').textContent;
  if (playing && !townApp.hidden) townApp.querySelectorAll('button').forEach(b=>b.disabled=game.open);
}

const basketCost=()=>Object.entries(game.basket||{}).reduce((sum,[k,n])=>sum+n*ingredients[k][2],0);
const shortage=()=>Object.keys(game.demand).some(k=>game.stock[k]<game.demand[k]);
// Keep the list approximate. The bell covers underestimates and keeps any forecast buffer.
function suggestedPacks(key, minimum=0) {
  const missing=Math.max(minimum,estimate(game.demand[key]))-game.stock[key];
  return Math.max(0,Math.ceil(missing/packSize(key))-(game.basket?.[key]||0));
}
function stockPlan() {
  const s=shift();
  const rows=Object.entries(game.demand).filter(([,n])=>n).map(([k,n])=>{
    const amount=estimate(n);
    const packs=suggestedPacks(k);
    return `<div><span>${ingredients[k][0]} ${ingredients[k][1]}<small>库存 ${game.stock[k]} · 约需 ${amount} 份</small></span>
      <b>${packs?'约点 '+packs+' 次':'已备足'}</b></div>`;
  });
  const count=game.plan.length;
  const guestsLabel=count<=10?count:'约 '+estimate(count);
  return `<h3>今日备货 · ${guestsLabel} 位顾客</h3><p>${s.label}模式 · ${formatTime(s.open)}–${formatTime(s.close)} 营业</p>
    <p>每点一次买一包，建议次数已扣除库存和购物篮</p><p>需求为估算值，建议按预算比预计需求多买一些。</p><div class="supplies">${rows.join('')}</div>
    <p>今天错过 ${game.missed} 位 · ${formatTime(s.end)} 休息</p>`;
}
function flyToCheckout(key,index) {
  if (document.body.classList.contains('still') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const source=scene.querySelector(`[data-act=buy][data-key="${key}"] big`) ||
    scene.querySelector('.call-bell .bell-model');
  const target=scene.querySelector('[data-act=basket]');
  const from=source.getBoundingClientRect(),to=target.getBoundingClientRect();
  const frame=scene.getBoundingClientRect();
  const x=from.left+from.width/2, y=from.top+from.height/2;
  const dx=to.left+to.width/2-x, dy=to.top+to.height/2-y;
  const icon=document.createElement('span');
  icon.className='flying-ingredient';
  icon.setAttribute('aria-hidden','true');
  icon.textContent=ingredients[key][0];
  icon.style.left=x-frame.left+'px';
  icon.style.top=y-frame.top+'px';
  scene.append(icon);
  const arc=icon.animate([
    {transform:'scale(.7)',opacity:0},
    {transform:`translate(${dx*.32}px,${dy*.25-45-index%3*9}px) scale(1.15)`,opacity:1,offset:.32},
    {transform:`translate(${dx}px,${dy}px) scale(.4)`,opacity:.9}
  ],{duration:540,delay:index*55,easing:'ease-in',fill:'backwards'});
  arc.onfinish=arc.oncancel=()=>icon.remove();
  return arc;
}
function addToBasket(key) {
  // Until checkout unlocks, reserve the cost of the required shopping list.
  if(key && vanStory.shopping() && !suggestedPacks(key,game.demand[key])){
    const reserve=Object.keys(game.demand).reduce((sum,k)=>sum+suggestedPacks(k,game.demand[k])*ingredients[k][2],0);
    if(basketCost()+reserve+ingredients[key][2]>game.cash){
      $('footer').textContent='先留够一键备货的钱哦。';
      return;
    }
  }
  const keys=key?[key]:Object.keys(game.demand);
  let total=0,icons=0;
  for (const k of keys) {
    const packs=key?1:suggestedPacks(k,game.demand[k]);
    if (!packs) continue;
    for (let i=0;i<packs;i++) act('buy',k);
    total+=packs;
    refreshMarket(k);
    flyToCheckout(k,icons++);
  }
  if (!total && !vanStory.shopping()) {
    $('footer').textContent='已按今日需求备齐，无需重复加购。';
    return;
  }
  $('footer').textContent=key?ingredients[key][1]+'已加入购物篮，结账后入库':
    `已按清单加入 ${total} 包 · 请到结账台确认`;
  if(vanStory.shopping())vanStory.purchased(key);
  else saveGame();
}
const stockLabel=key=>`库存 ${game.stock[key]} · ＋${(game.basket?.[key]||0)*packSize(key)}份`;
const basketLabel=()=>`🛒 结账台 · $${basketCost()} · ${timing.costs.checkout} 分钟`;
function refreshMarket(key) {
  const label=scene.querySelector(`.rack [data-key="${key}"] small`);
  if (label) label.textContent=stockLabel(key);
  scene.querySelector('[data-act=basket]').textContent=basketLabel();
}
function showBasket() {
  const cost=basketCost();
  const rows=Object.entries(game.basket||{}).map(([k,n])=>
    `<div>${ingredients[k][1]} × ${n}（${n*packSize(k)}份） $${n*ingredients[k][2]} ${vanStory.shopping()?'':button('less','−',k)}</div>`);
  if (!bag.open) modal('购物篮','<div class="basket-list" tabindex="0" aria-label="已选商品"></div><p></p>'+
    button('checkout','确认结账 · '+timing.costs.checkout+' 分钟'));
  $('#bagTitle').textContent='购物篮 · $'+cost;
  const list=$('.basket-list');
  const offset=list.scrollTop;
  list.innerHTML=rows.join('')||'还没有选食材';
  list.scrollTop=offset;
  list.nextElementSibling.textContent=cost>game.cash?'余额不足':'余额 $'+game.cash;
  $('#inventory [data-act=checkout]').disabled=!cost || cost>game.cash;
}
const activities={
  repair:[['light','轻度维修'],['medium','中度维修'],['heavy','重度维修']],
  bank:[['bank','借款 $100'],['repay','还款 $100']],
  books:[['books','阅读报纸']],
  market:[['social','与松鼠聊天'],['story','听集市故事'],['charity','参加慈善义卖']]
};
const activityTime=key=>timing.costs[key==='repay'?'bank':key];
function showActivities(service) {
  const key=parked()[0];
  if(key==='fashion') return dressMimi('服装店');
  const intro=key==='bank'?'未还 $'+(game.debt||0):parked()[6];
  modal(parked()[1],'<p>'+intro+'</p>'+activities[key].filter(([action])=>key!=='bank'||!service||action===service).map(([action,label])=>
    button('activity',(action==='repay' && game.debt?'还款 $'+Math.min(100,game.debt):label)+' · '+activityTime(action)+' 分钟',action,
      action==='repay'&&(!game.debt||game.cash<Math.min(100,game.debt)))).join(' '));
}
function performActivity(key) {
  if (game.open || current!=='visit') return;
  const entry=activities[parked()[0]]?.find(([k])=>k===key);
  if (!entry) return;
  let note=entry[1]+'完成';
  if (key==='bank') {game.cash+=100;game.debt=(game.debt||0)+100;}
  if (key==='repay') {
    if (!game.debt || game.cash<Math.min(100,game.debt)) return;
    const payment=Math.min(100,game.debt);
    game.cash-=payment;game.debt-=payment;
    note='已还款 $'+payment;
  }
  if (key==='books') note='小镇日报：今天集市有慈善义卖。';
  if (key==='social') note='🐿️ 下次记得给我留一份团子！';
  if (key==='story') note='🐿️ 第一届集市，整条街只有一辆卖糖果的房车。';
  advanceTime(activityTime(key));
  render(saveGame()?note:'存档不可用');
}
