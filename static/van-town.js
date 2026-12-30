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
    display=(shortage()?'备货不足 · 仍可营业':'食材充足')+'<br>'+
      button('supplies','去超市')+' '+button('open','营业');
  } else if (game.open) {
    const next=game.plan[game.cursor]?.at??s.close;
    display=button('wait', (game.plan[game.cursor]?'等下一位':'等到打烊')+' · '+(next-game.time)+' 分钟');
  } else display='今日已打烊 · 明天见！';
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
      return button('buy',`<big>${icon}</big><b>${label} $${cost}</b><small>${stockLabel(key)}</small>`,key);
    }).join('')}</div>
    ${button('basket',basketLabel())}</div>`;
}

const storefronts = {
  bank:['MIMI BANK','🏛️','💰','🪙','🏧','#a7b9db']
};
function destination() {
  const [key,name,,,,,label] = parked();
  if(['garage','repair','fuel'].includes(key)) return workshop(key);
  if(key==='fashion') return `<div class="boutique">${$('#boutique').innerHTML}${button('visit',label)}</div>`;
  if(key==='books') return `<div class="bookshop">${$('#bookshop').innerHTML}${button('visit',label)}</div>`;
  if(key==='market') return `<div class="town-fair">${$('#town-fair').innerHTML}${button('visit',label)}</div>`;
  const [english,a,b,c,d,color] = storefronts[key];
  return `<div class="street ${key}" style="--paint:${color}">
    <div class="facade"><h2>${name}<small>${english}</small></h2>
    <div class="canopy"></div>
    <div class="showcase"><span>${a} ${b}</span><i></i><span>${c} ${d}</span></div>
    </div>${button('visit',label)}</div>`;
}

function updateClock() {
  const playing = current !== 'lobby';
  const time = game?.time || 0;
  document.body.classList.toggle('evening',playing && (time%1440 >= timing.dusk || time%1440 < timing.dawn));
  $('.hud').hidden = !playing;
  $('#clock').textContent = playing ? '第 '+game.day+' 天　'+formatTime(time) : '';
  $('#os-time').textContent=$('#clock').textContent;
  if (playing && !townApp.hidden) townApp.querySelectorAll('button').forEach(b=>b.disabled=game.open);
}

const basketCost=()=>Object.entries(game.basket||{}).reduce((sum,[k,n])=>sum+n*ingredients[k][2],0);
const shortage=()=>Object.keys(game.demand).some(k=>game.stock[k]<game.demand[k]);
function stockPlan() {
  const s=shift();
  const rows=Object.entries(game.demand).filter(([,n])=>n).map(([k,n])=>{
    const amount=estimate(n);
    return `<div>${ingredients[k][0]} ${ingredients[k][1]}<b>${game.stock[k]} / ${amount}</b></div>`;
  });
  return `<h3>今日备货 · 约 ${estimate(game.plan.length)} 位顾客</h3><p>${s.label}模式 · ${formatTime(s.open)}–${formatTime(s.close)} 营业</p>
    <p>库存 / 预计需求</p><div class="supplies">${rows.join('')}</div>
    <p>今天错过 ${game.missed} 位 · ${formatTime(s.end)} 休息</p>`;
}
const stockLabel=key=>`库存 ${game.stock[key]} · ＋${game.basket?.[key]||0}`;
const basketLabel=()=>`🛒 结账台 · $${basketCost()} · ${timing.costs.checkout} 分钟`;
function refreshMarket(key) {
  const label=scene.querySelector(`.rack [data-key="${key}"] small`);
  if (label) label.textContent=stockLabel(key);
  scene.querySelector('[data-act=basket]').textContent=basketLabel();
}
function showBasket() {
  const cost=basketCost();
  const rows=Object.entries(game.basket||{}).map(([k,n])=>
    `<div>${ingredients[k][1]} × ${n}　$${n*ingredients[k][2]} ${button('less','−',k)}</div>`);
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
  fashion:[['fashion','购买蝴蝶结 $5'],['wear','换装']],
  books:[['books','阅读报纸']],
  market:[['social','与松鼠聊天'],['story','听集市故事'],['charity','参加慈善义卖']]
};
const activityTime=key=>key==='wear'?0:timing.costs[key==='repay'?'bank':key];
function showActivities() {
  const key=parked()[0];
  const intro=key==='bank'?'未还 $'+(game.debt||0):key==='fashion'?(game.ribbon?'🎀 已拥有':'🎀 蝴蝶结'):parked()[6];
  modal(parked()[1],'<p>'+intro+'</p>'+activities[key].map(([action,label])=>
    button('activity',label+' · '+activityTime(action)+' 分钟',action,
      action==='repay'&&(!game.debt||game.cash<100) || action==='fashion'&&(game.ribbon||game.cash<5) || action==='wear'&&!game.ribbon)).join(' ')+(key==='fashion'?bellGuide.wardrobe(true):''));
}
function performActivity(key) {
  if (game.open || current!=='visit') return;
  const entry=activities[parked()[0]]?.find(([k])=>k===key);
  if (!entry) return;
  let note=entry[1]+'完成';
  if (key==='bank') {game.cash+=100;game.debt=(game.debt||0)+100;}
  if (key==='repay') {
    if (!game.debt || game.cash<100) return;
    game.cash-=100;game.debt-=100;
  }
  if (key==='fashion') {
    if (game.ribbon || game.cash<5) return;
    game.cash-=5;game.ribbon=true;
  }
  if (key==='wear') {game.wearing=!game.wearing; note=game.wearing?'戴上了蝴蝶结 🎀':'收起了蝴蝶结';}
  if (key==='books') note='小镇日报：今天集市有慈善义卖。';
  if (key==='social') note='🐿️ 下次记得给我留一份团子！';
  if (key==='story') note='🐿️ 第一届集市，整条街只有一辆卖糖果的房车。';
  advanceTime(activityTime(key));
  render(saveGame()?note:'存档不可用');
}
