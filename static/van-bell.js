// All progress belongs to the active camper save. The dialog itself is transient.
const bellGuide=(()=>{
  const panel=document.querySelector('#bell-guide');
  const lessons={
    status:['房车','状态栏与背包','顶部显示日期、时间、季节、天气和余额。点击背包查看随身物品。','点击背包查看物品。'],
    goal:['经营','攒钱修车','先采购食材、制作甜品并完成营业，用赚到的钱修理房车。','先去采购食材。'],
    trash:['料理','丢弃料理','点击垃圾桶丢弃失败产物或不需要的料理，不返还食材。','点击垃圾桶丢弃。'],
    ding:['房车','认识叮叮','点击营业柜台上的叮叮，打开「任务一览」查看进度和下一步，或在「教程图鉴」复习操作。','点击叮叮查看任务与教程。'],
    room:['房车','切换视角','左右滑动或点箭头，在卧室、营业窗口和驾驶区之间切换。','左右滑动到营业窗口找我吧！'],
    clock:['房车','时间与休息','拨动床头闹钟，短针调小时、长针调分钟。闹钟只能调到当天，上床最晚睡到次日。跨过营业时间会错过顾客。行动前先看标出的耗时。','拨动指针，确认前看看会错过几位顾客。'],
    window:['经营','查看购买清单','点柜台上的服务铃，再选购买清单。核对库存与预计需求，先买够几份甜品的原料。','点我看清单，食材充足就可以直接营业。'],
    map:['出行','小镇地图','在驾驶区点导航，或在电脑打开小镇地图。每站 '+timing.costs.stop+' 分钟，每站消耗 '+fuelRules.perStop+' L，同地点不耗油。营业时不能开车。','点地图目的地，先看分钟数和耗油量。'],
    store:['出行','采购食材','可以自由挑选各区食材。拿齐牛奶和草莓后，点叮叮一键备货，会扣除库存和购物篮中已有的份数，按整包补齐缺口。挑选不扣钱、不耗时，确认结账后才付款入库。结账用时 '+timing.costs.checkout+' 分钟。','左右滑动换区，点服务铃可一键备货。'],
    cold:['料理','查看库存','制作区摆着买来的食材。打开左侧冰箱查看牛奶、冰块等冷藏食材的剩余份数。','打开冰箱查看冷藏食材。'],
    kitchen:['料理','制作与装盘','牛奶和草莓各一份可以做草莓奶昔。打开冰箱拿冷藏食材，点水果或罐子放入碗中。点碗可退回最后一份。冰沙点碎冰机，其他料理点制作。点订单直接交付，空托盘可暂存成品。','做好后点订单交付，或点空托盘暂存。'],
    orders:['经营','接待与交付','点铃查食谱，默认显示最早到达的顾客。点订单切换目标，可直接交付刚做好的餐品或托盘里的餐品。整单完成才结算制作耗时和收入。柜台最多同时接待 3 位顾客，满员时按顺序补位。','点我查食谱，点订单切换或交付。'],
    patience:['经营','耐心与打烊','行动耗时会消耗耐心，每 '+timing.patientSeconds+' 秒现实时间也扣 1 分钟耐心。超时额外消耗 '+timing.costs.miss+' 分钟。打烊时未完成和未入座的顾客各记一次差评。打开服务铃暂停。','留意顾客耐心条，点铃查看时会暂停。'],
    outfit:['装饰','服务铃装饰','在服装店买专属装饰。点铃打开装饰页即可佩戴或摘下，不影响 Mimi 的穿搭。','在服装店购买服务铃装饰。'],
    lowFuel:['出行','低油量与救援','油量不足时优先前往加油站。若无法抵达，救援会收取 $'+fuelRules.rescueCost+'，耗时 '+fuelRules.rescueMinutes+' 分钟，送至加油站并补到 '+fuelRules.rescueLitres+' L。余额不足的部分记为银行欠款。','油量不足，请及时加油。'],
    fuel:['出行','加油','点闪烁的油箱查看报价，确认才扣费并加油，耗时 '+timing.costs.fuel+' 分钟。','点油箱查看油量和报价。'],
    fashion:['出行','服装店','点选购饰品打开商品柜。购买会扣钱并消耗 '+timing.costs.fashion+' 分钟，换装免费。','点选购饰品查看服饰。'],
    books:['出行','书店','可在柜台阅读当天报纸，消耗 '+timing.costs.books+' 分钟。','点柜台阅读今天的报纸。'],
    bank:['出行','银行','借款和还款每次 100 美元，分别需要 '+timing.costs.bank+' 分钟。余额足够才能还款。','在柜台查看欠款和可用操作。'],
    repair:['出行','修车','选择维修程度前先看耗时，别错过开店时间。','点检查车况选择维修项目。'],
    market:['出行','集市','点柜台选择聊天、听故事或参加活动，每次行动耗时不同。','点活动查看需要的时间。'],
    cockpit:['房车','驾驶区','仪表盘显示剩余油量。点导航打开地图，点地点出发。','点导航查看小镇地图。'],
    garage:['出行','改装房车','双指拖动查看车身，选择部位后再选择颜色，也可以更换轮胎。','先选车身部位，再挑颜色。']
  };
  const steps=[
    ['window','切换到营业窗口','左右滑动切换房间'],
    ['map','打开小镇地图','点驾驶区导航或电脑上的地图'],
    ['drive','移动房车','在地图选择另一个地点'],
    ['shop','购买食材','超市选好食材后完成一次结账'],
    ['make','制作甜品','按食谱搭配，成功制作一份料理'],
    ['serve','交付订单','点顾客交付成品，完成一整单']
  ];
  const ornaments={
    bow:['🎀','樱桃结',5], leaf:['🌱','小嫩芽',6], crown:[`<svg aria-hidden="true" width="1.2em" height="1em" viewBox="0 0 36 30">
      <path fill="#ffd128" stroke="#df9418" stroke-linejoin="round" d="M4 22 1 3 11 13 18 1 25 13 35 3 32 22ZM4 25H32V29H4Z"/>
      <path fill="#d82438" d="m8 17 2-3 2 3-2 3zm7 0 3-4 3 4-3 4zm9 0 2-3 2 3-2 3z"/>
    </svg>`,'蜂蜜皇冠',9]
  };
  const data=()=>game.bell??={seen:[],done:[],owned:[],wear:'',tips:false};
  function finish(id) {
    const b=data();
    if (!b.done.includes(id)) b.done.push(id);
  }
  function learn(id) {
    const b=data();
    if (!lessons[id] || b.seen.includes(id)) return '';
    b.seen.push(id);
    saveGame();
    return '🛎️ '+lessons[id][3];
  }
  function notice() {
    if (current==='lobby') return '';
    const firstWarning=lowFuel() && learn('lowFuel');
    if (firstWarning) return firstWarning;
    if ((current==='window' || current==='map') && !data().done.includes(current)) {
      finish(current);
      saveGame();
    }
    if (!locked() && current==='visit' && parked()[0]==='fashion') learn('outfit');
    if (current==='window') {
      if (!data().seen.includes('window')) return learn('window');
      if (game.queue.length) {
        const first=learn('orders');
        const rules=learn('patience');
        return first || rules;
      }
      if(game.story && !game.story.inventory)return '';
      return learn('kitchen');
    }
    return learn(({bedroom:'room',cockpit:'cockpit',map:'map',store:'store',visit:parked()[0]})[current]);
  }
  function tasks() {
    if(game.story)return vanStory.tasks();
    const pending=steps.filter(([id])=>!data().done.includes(id));
    const progress=steps.length-pending.length;
    const daily=game.open && !data().servedToday;
    return `<section><h3>新手任务 · ${progress} / ${steps.length}</h3>
      <progress aria-label="新手任务进度" max="${steps.length}" value="${progress}"></progress>
      ${pending.length?'<p>下一步 · '+pending[0][2]+'</p>':'<p>已完成！服务铃会继续陪你营业。</p>'}
      ${steps.map(([id,title,hint])=>`<div class="bell-step">${data().done.includes(id)?'✓':'○'} ${title}<small>${hint}</small></div>`).join('')}</section>
      ${daily?`<section><h3>今日首单 · 0 / 1</h3>完成一位顾客的全部料理<br>第 ${game.day} 天 ${formatTime(shift().close)} 截止 · 剩余 ${shift().close-game.time} 分钟<p>点食谱，按当前顾客的订单备餐。</p></section>`:''}`;
  }
  function tutorials() {
    if(game.story?.inventory)learn('cold');
    const groups=new Map();
    for (const id of data().seen) {
      if (!lessons[id]) continue;
      const [category,title,body]=lessons[id];
      if (!groups.has(category)) groups.set(category,[]);
      groups.get(category).push(`<details><summary>${title}</summary><p>${body}</p></details>`);
    }
    return [...groups].map(([name,list])=>'<section><h3>'+name+'</h3>'+list.join('')+'</section>').join('');
  }
  function cookbook() {
    const q=hintedOrder();
    return (q?`<section><h3>${guests[q.guest].join(' ')} 的订单</h3>${orderTicket()}
      <p>点柜台订单切换食谱。刚做好的餐品和托盘里的餐品都能直接交付，整单完成后结算制作时间。</p>
      <button data-guide="toggle">${data().tips?'收起柜台食谱':'显示柜台食谱'}</button></section>`:'')+
      '<section><h3>全部食谱 · 每份制作时间</h3>'+recipes.map(([icon,name,,needs,time])=>
        `<div class="bell-step">${icon} ${name} · ${time} 分钟<small>${needs.map(k=>ingredients[k][1]).join(' ＋ ')}</small></div>`).join('')+'</section>';
  }
  const locked=()=>game.story && !game.story.complete;
  function wardrobe(shop=false) {
    if(locked())return '<section><h3>服务铃专属</h3><p>完成基础操作教程后解锁装饰。</p></section>';
    const b=data();
    const rows=Object.entries(ornaments).filter(([id])=>shop || b.owned.includes(id)).map(([id,[icon,name,cost]])=>{
      const own=b.owned.includes(id);
      const control=shop?button('buy-bell',own?'已拥有':'$'+cost+' · '+timing.costs.fashion+'分',id,own||game.cash<cost):
        `<button data-wear="${id}">${id===b.wear?'摘下':'佩戴'}</button>`;
      return `<div class="bell-item">${icon} ${name} ${control}</div>`;
    });
    const preview=shop?'':'<div class="bell-fit"><canvas class="turntable" tabindex="0" width="400" height="400" aria-label="服务铃，拖动或按方向键旋转"></canvas><small>左右拖动旋转 · 上下调整视角</small></div>';
    return '<section><h3>服务铃专属</h3>'+preview+(rows.join('')||'<p>去服装店购买第一件装饰吧。</p>')+'</section>';
  }
  function buy(id) {
    if (locked() || game.open || current!=='visit' || parked()[0]!=='fashion' ||
        !Object.hasOwn(ornaments,id) || data().owned.includes(id)) return;
    const [,name,price]=ornaments[id];
    if (game.cash<price) return;
    game.cash-=price;
    data().owned.push(id);
    advanceTime(timing.costs.fashion);
    render(saveGame()?'已购买'+name+'，点柜台服务铃佩戴。':'存档不可用');
  }
  function model() {
    return `<span class="bell-model" aria-hidden="true"><canvas width="240" height="190"></canvas>
      <i></i><i></i><b>${ornaments[data().wear]?.[0]||''}</b></span>`;
  }
  function marketBell() {
    return `<button class="call-bell${vanStory.marketBellVisible()?'':' awaiting-offer'}" data-act="restock" aria-label="服务铃，按购买清单一键备货">${model()}<strong>一键备货</strong></button>`;
  }
  function counterBell() {
    return `<button class="call-bell" data-act="bell" aria-label="服务铃，购买清单与食谱">${model()}<span>服务铃</span></button>`;
  }
  const tabs={tasks:'任务一览',lessons:'教程图鉴',list:'购买清单',recipes:'食谱',style:'装饰',interior:'房车布置'};
  function page(id) {
    if (id==='toggle') {
      data().tips=!data().tips;
      id='recipes';
    } else if (id==='recipes') data().tips=true;
    if (id==='recipes') {
      learn('kitchen');
      if (game.queue.length) { learn('orders'); learn('patience'); }
    }
    const views={tasks,lessons:tutorials,list:stockPlan,recipes:cookbook,style:wardrobe,interior:()=>'<div class="decor-editor"></div>'};
    panel.querySelector('nav').innerHTML=Object.entries(tabs).map(([key,name])=>
      `<button data-guide="${key}" aria-pressed="${id===key}">${name}</button>`).join('');
    const content=panel.querySelector('article');
    content.innerHTML=views[id]();
    content.scrollTop=0;
    panel.querySelector('.bell-preview').innerHTML=model();
    paintBell(panel);
    if(id==='interior') editInterior(content.querySelector('.decor-editor'));
    if(id==='style' && !locked()) turntable(content.querySelector('.turntable'),false,data().wear);
    saveGame();
  }
  function chatter() {
    const line={bow:'这只蝴蝶结像草莓糖！',leaf:'铃铛也发芽啦？',crown:'今天是国王值班呀！'}[data().wear];
    const q=game.queue.find(order=>[0,1,2].includes(order.guest));
    if (!line || !q || data().chatDay===game.day) return '';
    data().chatDay=game.day;
    saveGame();
    return guests[q.guest][0]+'「'+line+'」';
  }
  let suspended=[];
  function open() {
    if (current!=='window' || panel.open) return;
    page(game.queue.length?'recipes':'tasks');
    suspended=scene.getAnimations({subtree:true}).filter(a=>a.playState==='running');
    suspended.forEach(a=>a.pause());
    panel.showModal();
  }
  panel.addEventListener('click',event=>{
    const el=event.target.closest('button');
    if (el?.dataset.guide) page(el.dataset.guide);
    const id=el?.dataset.wear;
    if (id && data().owned.includes(id)) {
      data().wear=data().wear===id?'':id;
      page('style');
    }
  });
  panel.addEventListener('close',()=>{
    suspended.forEach(a=>{if (a.playState==='paused') a.play();});
    suspended=[];
    if (current!=='window') return;
    decorateRoom(scene,'window');
    const strip=scene.querySelector('.recipe-strip');
    strip.innerHTML=recipeStrip();
    paintBell(strip);
    for (const el of scene.querySelectorAll('[data-act=add]')) {
      el.classList.toggle('wanted',!!needed(el.dataset.key));
    }
    scene.querySelector('.icebox').classList.toggle('wanted',aisles[0][2].some(needed));
  });
  return {data,finish,learn,notice,chatter,wardrobe,buy,counterBell,marketBell,open,paused:()=>panel.open};
})();

// Revolve the bell profile and project its rings with a fixed, slightly elevated camera.
function paintBell(root) {
  const canvas=root.querySelector('.bell-model canvas');
  if (!canvas) return;
  const ctx=canvas.getContext('2d');
  if (paintBell.image) {ctx.drawImage(paintBell.image,0,0);return;}
  const profile=[
    [95,147,'#161923'],[96,139,'#272d38'],[91,130,'#484e5b'],[79,127,'#141722'],
    [83,122,'#49505e'],[80,114,'#e4edf4'],[74,108,'#778292'],
    [72,93,'#b9c5d4'],[66,77,'#cbd5df'],[54,62,'#e1e9f1'],[38,52,'#f2f7ff'],
    [18,47,'#e8eef6'],[11,45,'#292f38'],[11,32,'#8791a2'],
    [23,31,'#111520'],[24,23,'#313844'],[19,17,'#535b67'],[1,15,'#9ba6b3']
  ];
  const point=([r,y],a)=>[120+r*Math.cos(a),y+r*.23*Math.sin(a)];
  ctx.lineJoin='round';
  function polygon(points,fill,stroke,width) {
    ctx.beginPath();
    for (const p of points) ctx.lineTo(...p);
    ctx.closePath();
    ctx.fillStyle=fill;ctx.fill();
    ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();
  }
  const rings=profile.map(row=>Array.from({length:49},(_,i)=>point(row,i*Math.PI/24)));
  for (const outline of [true,false]) {
    for (let r=1;r<rings.length;r++) {
      const radius=profile[r][0],color=profile[r][2];
      const shade=ctx.createLinearGradient(120-radius,0,120+radius,0);
      for (const [t,c] of [[0,'#29354670'],[.24,'#ffffff55'],[.55,'#ffffff00'],[1,'#27314199']]) shade.addColorStop(t,c);
      for (const i of [24,0]) {
        const points=rings[r-1].slice(i,i+25).concat(rings[r].slice(i,i+25).reverse());
        if (outline) polygon(points,'#1b2029','#1b2029',9);
        else {
          polygon(points,color,color,1);
          if (!i) polygon(points,shade,shade,.6);
        }
      }
    }
  }
  ctx.fillStyle='#ffffff';
  ctx.beginPath();ctx.ellipse(85,74,13,5,-.7,0,2*Math.PI);ctx.fill();
  ctx.beginPath();ctx.arc(68,89,3,0,2*Math.PI);ctx.fill();
  paintBell.image=canvas;
}
