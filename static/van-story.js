// Checkpoints store only a scene key and line number.
const vanStory=(()=>{
  const ding=(text,target)=>['叮叮',text,target];
  const mimi=text=>['咪咪',text];
  const chapters={
    status:[
      ding('对了！先看看上面的信息吧！','.hud'),
      ding('日期和时间决定游戏进度。天气、季节会影响部分活动，采购和加油都要花钱哦！','.hud'),
      ding('有什么随身物品的话，可以在背包里找到！','[data-act=bag]')
    ],
    goal:[
      mimi('看来得找个地方修车了……可是我没有带钱。'),
      ding('你看看这里！厨房、冰箱、营业柜台，一样都不少呢。如果你会做甜品的话，我们可以试试呢！'),
      mimi('我之前怎么没想到！烘焙可是我最擅长的事情！'),
      ding('那就这么决定啦！先赚点修车的钱吧！')
    ],
    cockpit:[
      ding('虽然房车出了故障，不过我们暂时还可以在附近活动。'),
      ding('记得看看油量！油不够的话，可是没办法出发的。','.fuel-dial'),
      ding('点击这里，就能看看附近有哪些地方了！','.navigator')
    ],
    map:[ding('先去超市吧！厨房里可没有多少食材。','[data-act=drive][data-key=store]')],
    store:[ding('这里的食材挺充足的……第一杯就做草莓奶昔吧！先拿一盒牛奶。','[data-act=buy][data-key=milk]')],
    fruit:[ding('现在去『水果区』拿上草莓吧！','[data-act=aisle][data-key="1"]')],
    offer:[
      mimi('唔……好像不太够，我回去再拿一点……'),
      ding('但这样好像太麻烦了……我来帮你吧！')
    ],
    assist:[ding('点我一下！我记得你要买什么，也记得你已经拿了什么。','[data-act=restock]')],
    basket:[
      mimi('咦？这么快就拿齐啦？'),
      ding('那当然！不过我可没法帮你付钱','[data-act=basket]')
    ],
    paid:[ding('浏览和挑选商品不花时间。刚刚结账一共用了 '+timing.costs.checkout+' 分钟，食材已经入库啦！')],
    fridge:[ding('买来的食材可以在这里查看。需要冷藏的食品也可以在冰箱里找到。','.icebox .door,.fridge-toggle')],
    cook:[
      ding('点击食材，就可以把它们放进制作区域。'),
      mimi('这个我熟悉！'),
      ding('牛奶和草莓各放一份就可以做出草莓奶昔。你也可以试试别的搭配！','[data-act=add][data-key=milk]')
    ],
    made:[ding('完成啦！'),mimi('看来这里的设备还挺好用的嘛。')],
    failure:[
      ding('……你确定这是给客人吃的吗？'),
      mimi('失误！这是失误！'),
      ding('不需要的东西可以扔进这里。丢弃后不会返还食材哦。','[data-act=trash]')
    ],
    prepare:[
      ding('准备好了吗？今天可是我们第一天营业！'),
      ding('最好提前准备足够的食材，营业期间可不能开车出去采购。')
    ],
    customer:[
      ['顾客',''],
      ding('客人不会一直等下去，记得留意他们的耐心值！','.guest meter'),
      ding('有客人来了！点击他的订单，就能查看需要制作的料理。手上有合适的成品就能直接交付！','[data-act=serve]')
    ],
    group:[
      ding('同时有好几位客人的话，也可以自己决定先接待谁！'),
      ding('默认先看最早到的订单。点其他订单可切换食谱，有成品时会直接交付。'),
      ding('现实时间和游戏里的时间都会消耗客人的耐心哦！')
    ],
    bedroom:[
      mimi('呼……刚才忙着做甜品还没觉得，一看到床，爪子都抬不起来了……'),
      ding('辛苦啦，咪咪！先躺下歇歇吧。','.bed')
    ],
    clock:[
      ding('想休息的话，可以拨动时钟的指针，决定自己什么时候起来。'),
      ding('每次调整 10 分钟，确认后时间才会推进。营业中休息可能错过顾客，收到差评哦！')
    ],
    evening:[
      mimi('不知道什么时候才能回家……'),
      ding('慢慢来吧！今天不是已经赚到钱了吗？'),
      mimi('也是，明天继续努力！')
    ]
  };

  function state(){
    return current==='lobby'?null:game?.story;
  }
  function active(){
    return !!state()?.talk;
  }
  function start(id){
    const s=state();
    if(!s || s.talk || s.read.includes(id))return false;
    s.talk={id,index:0,room:current};
    saveGame();
    draw();
    return true;
  }
  function highlight(selector){
    document.querySelectorAll('.story-focus').forEach(el=>el.classList.remove('story-focus'));
    if(selector) document.querySelectorAll(selector).forEach(el=>el.classList.add('story-focus'));
  }
  function draw(){
    const {id,index}=state().talk;
    const script=chapters[id];
    if(id==='customer'){
      const dishes=game.queue[0].items.map(i=>recipes[i][1]);
      script[0][1]=dishes.length===1 && dishes[0]==='草莓奶昔'?'你好！请给我一杯草莓奶昔。':
        '你好！我想要一份'+dishes.join('和一份')+'。';
    }
    const host=id==='evening'?night:id==='clock'?restPicker:scene;
    if(host===night && !night.open){
      restPicker.close();
      night.showModal();
    }
    unlock();
    highlight(script[index]?.[2]);
    // Only the final instruction can hand off to a real control.
    const ready=index===script.length-1 && host===scene &&
      document.querySelector('main .story-focus[data-act]:not(:disabled)');
    for(const el of [...host.children,$('main header')])lockExceptTarget(el,ready);
    bellIntro.dialogue(script,index,next,host);
    if(ready){
      host.querySelector('.intro-stage').classList.add('has-action');
      $('footer').textContent='直接点击亮起的按钮，也可以点击对话继续。';
    }
    if(id==='prepare' && !index)$('footer').textContent='成功制作料理 · '+recipes[state().firstDish][1];
  }
  function unlock(){
    document.querySelectorAll('[data-story-lock]').forEach(el=>{
      el.inert=false;
      delete el.dataset.storyLock;
    });
  }
  function lockExceptTarget(el,ready){
    if(el.inert || el.classList.contains('intro-stage'))return;
    if(ready && el.matches('.story-focus[data-act]'))return;
    if(ready && el.querySelector('.story-focus[data-act]')){
      for(const child of el.children)lockExceptTarget(child,ready);
      return;
    }
    el.inert=true;
    el.dataset.storyLock='';
  }
  // Keep tapping the scene to read on. A lit button continues through the normal action handler.
  document.addEventListener('click',event=>{
    if(!active() || !scene.querySelector('.intro-stage.has-action') || event.defaultPrevented)return;
    if(event.target.closest('.story-focus[data-act]')){
      next(true);
    }else if(scene.contains(event.target) && !event.target.closest('.intro-stage')){
      event.stopPropagation();
      next();
    }
  },true);
  function next(direct=false){
    const s=state();
    const {id}=s.talk;
    if(++s.talk.index<chapters[id].length){
      saveGame();
      return draw();
    }
    unlock();
    bellIntro.holdDialogue();
    highlight();
    s.read.push(id);
    delete s.talk;
    saveGame();
    finish(id,direct);
    // Keep the last line during a handoff. End ordinary reading only at a real break.
    if(active() || id==='offer' || shopping())return;
    if(!direct)bellIntro.fadeDialogue();
    else scene.removeAttribute('data-dialogue');
  }

  function finish(id,direct){
    const s=state();
    const lesson={status:'status',goal:'goal',cockpit:'cockpit',map:'map',paid:'store',cook:'kitchen',
      failure:'trash',customer:'orders',group:'patience',clock:'clock'};
    if(lesson[id])bellGuide.learn(lesson[id]);
    if(id==='clock'){ $('footer').textContent='拨动指针，选好起床时间再确认。'; return; }
    if(id==='evening'){
      const minutes=wakeTarget(s.wake)-game.time;
      delete s.wake;
      s.usedClock=true;
      return wakeUp(minutes);
    }
    if(id==='prepare' && !game.open && game.time<shift().open){
      modal('营业准备',stockPlan());
    }

    if(id==='offer')return showMarketBell();
    if(id==='customer'){
      bellGuide.data().tips=true;
      // Delivery renders the new queue after animating the existing guest.
      if(direct)return saveGame();
      saveGame();
      return render();
    }
    saveGame();
    if(!enter() && !bag.open)$('footer').textContent=id==='made'?'成功制作料理！':'点柜台上的叮叮，查看任务和教程。';
  }

  function point(selector,text){
    highlight(selector);
    $('footer').textContent=text;
    return true;
  }
  function backpack(){
    const s=state();
    if(!s || !s.read.includes('status') || s.read.includes('goal'))return;
    bag.addEventListener('close',()=>{
      if(state()===s)start('goal');
    },{once:true});
  }
  function openFridge(){
    const s=state();
    if(!s || !bellGuide.data().done.includes('shop'))return;
    for(const el of scene.querySelectorAll('.cold-shelves [data-act=add]')){
      const k=el.dataset.key;
      el.querySelector('small').textContent=ingredients[k][1]+' × '+availableStock(k);
    }
    if(s.inventory)return guide();
    s.inventory=true;
    bellGuide.learn('cold');
    saveGame();
    enter();
  }
  function onRest(){
    if(!state()?.read.includes('bedroom') || !restPicker.open)return;
    start('clock');
  }
  function beforeSleep(){
    const s=state();
    if(!s || !restPicker.classList.contains('in-bed'))return false;
    const overnight=wakeTarget(targetTime)>=dayMinutes+shift().start;
    if(overnight && game.served && !s.read.includes('evening')){
      s.wake=targetTime;
      return start('evening');
    }
    delete s.wake;
    s.usedClock=true;
    saveGame();
    return false;
  }
  function setFirstOrder(dish){
    const s=state();
    if(!s || s.firstDish!=null)return;
    if(game.cursor){
      s.pendingDish ??= dish;
      return;
    }
    delete s.pendingDish;
    s.firstDish=dish;
    // Replace just the first ticket, preserving its guest, patience and arrival.
    const first=game.plan[0];
    for(const id of first.items)for(const k of recipes[id][3])game.demand[k]--;
    first.items=[dish];
    for(const k of recipes[dish][3])game.demand[k]++;
  }
  function begin(){
    game.story={read:[]};
    saveGame();
  }
  function shopping(){
    const s=state();
    return current==='store' && s && !s.complete && !s.read.includes('paid') && !bellGuide.data().done.includes('shop');
  }
  function shoppingStep(){
    const s=state(),items=game.basket||{};
    if(s.restocked)return 'basket';
    if(!items.milk)return 'milk';
    if(!items.berry)return 'fruit';
    return s.read.includes('offer')?'assist':'offer';
  }
  function marketBellVisible(){
    return !shopping() || state().read.includes('offer');
  }
  let busyMarket;
  async function afterMotion(animation){
    const market=scene.querySelector('.market');
    busyMarket=market;
    if(animation)await animation.finished.catch(()=>{});
    if(busyMarket!==market || !market.isConnected)return;
    busyMarket=null;
    enter();
  }
  function showMarketBell(){
    const bell=scene.querySelector('[data-act=restock]');
    bell.classList.remove('awaiting-offer');
    $('footer').textContent='叮叮来帮忙啦！';
    if(document.body.classList.contains('still') || matchMedia('(prefers-reduced-motion: reduce)').matches)return enter();
    bell.querySelector('strong').animate([{opacity:0},{opacity:1}],{delay:470,duration:330,fill:'backwards'});
    const bounce=bell.querySelector('.bell-model').animate([
      'translate(38px,12px) scale(0)','translateY(-17px) scale(1.1)','translateY(0) scale(1,.86)',
      'rotate(-12deg)','rotate(9deg)','rotate(-5deg)','rotate(3deg)','none'
    ].map(transform=>({transform})),{duration:850,easing:'ease-out'});
    return afterMotion(bounce);
  }
  function purchased(key){
    if(!shopping())return;
    if(!key)state().restocked=true;
    saveGame();
    highlight();
    enter();
  }
  // Selling out early also advances the clock to closing time.
  const firstShiftOver=()=>game.day>1 || (!game.open && game.time>=shift().close);
  function enter(){
    scene.removeAttribute('data-guided');
    const s=state();
    if(!s){
      highlight();
      return false;
    }
    // Resume saves made during shortened or removed scenes.
    if(s.talk && !chapters[s.talk.id])delete s.talk;
    if(!s.complete && !firstShiftOver() && ['bedroom','clock','evening'].includes(s.talk?.id)){
      delete s.talk;
      delete s.wake;
      saveGame();
    }
    if(s.talk){
      const script=chapters[s.talk.id];
      s.talk.index=Math.max(0,Math.min(s.talk.index,script.length-1));
      if(s.talk.id==='clock' && !restPicker.open)showRest(true);
      draw();
      return true;
    }
    const read=id=>s.read.includes(id);
    const done=id=>bellGuide.data().done.includes(id);
    if(!s.complete && s.room!==current){
      s.room=current;
      saveGame();
    }
    highlight();
    if(!read('status'))return start('status');
    if(!read('goal'))return guide();
    if(current==='cockpit' && start('cockpit'))return true;
    if(current==='map' && read('cockpit') && start('map'))return true;
    if(current==='store' && read('map')){
      if(start('store'))return true;
      if(done('shop') && start('paid'))return true;
      if(shopping()){
        if(s.aisle!==aisle){s.aisle=aisle;saveGame();}
        const id=shoppingStep();
        if(id!=='milk' && start(id))return true;
      }
    }
    if(current==='window' && read('paid')){
      if(!s.inventory && start('fridge'))return true;
      if(!s.inventory)return guide();
      if(start('cook'))return true;
      if(game.made===-1 && start('failure'))return true;
      if(done('make') && start('made'))return true;
      if(read('made') && start('prepare'))return true;
      if(read('prepare') && game.queue.length && start('customer'))return true;
      if(read('customer') && game.queue.length>1 && start('group'))return true;
    }
    if(!s.complete && current==='bedroom' && firstShiftOver() && start('bedroom'))return true;
    if(s.complete)return false;
    if(checkComplete())return true;
    return guide();
  }

  // The same rule drives the hint, click validation and both kinds of swipe.
  function instruction(){
    if(current==='lobby' || !game)return;
    const step=(target,text,allowed=target)=>({target,text,allowed});
    if(game.bellIntro==='turn')return step('.turn.next','向左滑动或点右侧箭头，去营业柜台看看。');
    if(game.bellIntro==='ring')return step('.call-bell','点击柜台上的服务铃。');
    const s=state();
    if(!s || s.complete || s.talk)return;
    const read=id=>s.read.includes(id);
    if(!read('goal'))return step('[data-act=bag]','打开右上角的背包，看看随身物品。');
    if(current==='visit')return step('#destination','先回房车，继续新手教程。');
    if(current==='store' && !read('map'))return step('#destination','先回驾驶区学习使用地图。');
    if(current==='map')return step('[data-act=drive][data-key=store]','剩余 '+game.fuel+' L · 点超市，再确认出发。');
    if(current==='store'){
      if(read('paid') && recipes.some(r=>canMake(game.stock,r[3])))
        return step('#destination','点「回房车」，再去营业窗口。');
      if(shopping()){
        const id=shoppingStep();
        if(id==='basket')return step('[data-act=basket]','点结账台核对总价，再确认结账。','[data-act=basket],[data-act=checkout]');
        if(id==='assist')return step('[data-act=restock]','点击叮叮，让它帮你一键备货。');
        const index=id==='milk'?0:1;
        if(index!==aisle)return step('[data-act=aisle][data-key="'+index+'"]','切换到'+aisles[index][0]+'。');
        if(id==='milk')return step('[data-act=buy][data-key=milk]','先点一次牛奶，放进购物篮。');
        return step('[data-act=buy][data-key=berry]','点一次草莓，放进购物篮。');
      }
      const buy='[data-act=buy],[data-act=aisle],[data-act=restock],[data-act=basket],[data-act=less],[data-act=checkout]';
      if(basketCost())return step('[data-act=basket]','可以继续选购，选好后点结账台付款。',buy);
      return step('.rack button:first-child','选购食材，再到结账台付款。推荐牛奶和草莓。',buy);
    }
    if(current==='cockpit'){
      if(!read('paid'))return step('.navigator','点击导航屏幕，打开小镇地图。');
      return step('.turn.prev','向右滑动或点左侧箭头，回营业窗口。');
    }
    if(current==='bedroom'){
      if(!firstShiftOver())return step('.turn.next','向左滑动或点右侧箭头，回营业窗口。');
      return step('.bed','点击床上的「睡觉」，拨动指针睡到明天。','.bed,[data-act=sleep]');
    }
    if(current!=='window')return;
    if(!read('paid'))return step('.turn.next','向左滑动或点右侧箭头，去驾驶区。');
    if(!s.inventory)return step('.icebox .door','点冰箱查看冷藏食材。','[data-act=fridge]');
    if(game.made===-1)return step('[data-act=trash]','点垃圾桶丢弃失败的料理。');
    const kitchen='[data-act=add],[data-act=undo],[data-act=fridge],[data-act=make],[data-act=crush],[data-act=plate],[data-act=trash]';
    if(game.time>=shift().close)
      return step('.turn.prev','向右滑动或点左侧箭头，去卧室休息。','.turn.prev,'+kitchen+',[data-act=serve]');
    if(game.open && bellGuide.data().done.includes('serve'))
      return step('[data-act=serve]','继续接待顾客，打烊后回卧室休息。','.turn.prev,'+kitchen+',[data-act=serve]');
    const hasDish=game.made!==null || game.plates.some(i=>i!==null);
    if(!game.open && !hasDish && !recipes.some(r=>canMake(game.stock,r[3])))
      return step('[data-act=supplies]','食材不够了，点「去超市」补货。');
    if(!read('made') || (!game.open && !hasDish)){
      if(game.tray.length>=2)return step('[data-act=make]','点制作完成料理，或点碗放回食材。',kitchen);
      const recipe=recipes.find(r=>canMake(game.stock,r[3]) && game.tray.every(k=>r[3].includes(k)));
      if(!recipe)return step('[data-act=undo]','点碗放回食材，或继续尝试搭配。',kitchen);
      const key=recipe[3].find(k=>!game.tray.includes(k));
      const target=!fridgeOpen && aisles[0][2].includes(key)?'.icebox .door':'[data-act=add][data-key='+key+']';
      return step(target,recipe[1]+' · '+recipe[3].map(k=>ingredients[k][1]).join(' ＋ ')+'，也可以自由搭配。',kitchen);
    }
    if(!game.open)return step('[data-act=open]','点击「营业」，迎接第一位顾客。');
    const ready=game.queue.find(q=>q.left.some(i=>game.made===i || game.plates.includes(i)));
    if(ready)return step('[data-act=serve][data-key="'+ready.guest+'"]','点击对应的顾客订单，交付做好的料理。');
    return step('[data-act=serve]','点击订单查看食谱，做好料理后交给顾客。',kitchen+',[data-act=serve]');
  }
  function guide(){
    const rule=instruction();
    // Keep the story framing while the player navigates. Free cooking and
    // service need the full kitchen, including controls other than the hint.
    const guided=rule && rooms.includes(current) &&
      (current!=='window' || !state().read.includes('cook') || rule.target.startsWith('.turn'));
    scene.toggleAttribute('data-guided',!!guided);
    return rule?point(rule.target,rule.text):false;
  }
  function allow(control){
    if(control?.matches('[data-act=bell],[data-act=exit],[data-act=cancel-exit],[data-act=confirm-exit]'))return true;
    if(busyMarket?.isConnected)return false;
    const rule=instruction();
    if(!rule || control?.matches(rule.allowed))return true;
    const earlyBed=current==='bedroom' && control?.matches('[data-act=rest]') && !firstShiftOver();
    if(earlyBed)$('footer').textContent='现在还不能睡觉哦';
    else point(rule.target,rule.text);
    for(const el of [$('footer'),earlyBed?control:document.querySelector(rule.target)]){
      if(!el)continue;
      if(el.getAnimations().some(a=>a.id==='tutorial-nudge'))continue;
      el.animate([0,-4,4,-3,3,0].map(x=>({transform:'translateX('+x+'px)'})),
        {duration:320,id:'tutorial-nudge',composite:'add'});
    }
    return false;
  }
  function goals(){
    const s=state(),b=bellGuide.data();
    return [
      [b.done.includes('window'),'切换房车场景'],
      [b.seen.includes('ding'),'认识叮叮'],
      [s.read.includes('goal'),'查看状态栏与背包'],
      [b.done.includes('drive'),'使用地图移动房车'],
      [b.done.includes('shop'),'选牛奶和草莓，请叮叮备货并结账'],
      [s.inventory,'打开冰箱查看冷藏食材'],
      [b.done.includes('make'),'成功制作料理'],
      [b.done.includes('serve'),'完成一份顾客订单'],
      [s.usedClock && game.day>1,'使用床头时钟并结束第一天']
    ];
  }
  function tasks(){
    const s=state(),list=goals(),count=list.filter(([ok])=>ok).length;
    const main=s.read.includes('goal')?'<section><h3>主线 · 攒钱修车</h3>'+
      (list[4][0]?'✓':'○')+' 采购食材　'+(list[7][0]?'✓':'○')+' 首次营业<p>积攒维修费 · 余额 $'+game.cash+'</p></section>':'';
    const daily=game.open && !bellGuide.data().servedToday?
      '<section><h3>今日首单 · 0 / 1</h3>第 '+game.day+' 天 '+formatTime(shift().close)+' 截止 · 剩余 '+Math.ceil(shift().close-game.time)+' 分钟</section>':'';
    return main+daily+'<section><h3>基础操作 · '+count+' / '+list.length+'</h3>'+
      '<progress aria-label="新手任务进度" max="'+list.length+'" value="'+count+'"></progress>'+
      (count<list.length?'<p>下一步 · '+(instruction()?.text||list.find(([ok])=>!ok)[1])+'</p>':'')+
      list.map(([ok,label])=>'<div class="bell-step">'+(ok?'✓ ':'○ ')+label+'</div>').join('')+'</section>';
  }
  function checkComplete(){
    const s=state();
    if(!s.read.includes('clock') || !goals().every(([done])=>done))return false;
    s.complete=true;
    bellGuide.learn('outfit');
    saveGame();
    return point(null,'基础教程完成！已解锁叮叮的装饰。');
  }
  return {shopping,marketBellVisible,purchased,allow,begin,setFirstOrder,openFridge,enter,active,start,backpack,onRest,beforeSleep,tasks};
})();
