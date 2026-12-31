// A choice belongs to the following Mimi line. Checkpoints store only a scene key and line number.
const vanStory=(()=>{
  const ding=(text,target)=>['叮叮',text,null,target];
  const mimi=(choice,text)=>['咪咪',text,choice];
  const chapters={
    status:[
      ding('对了！先看看上面的信息吧！','.hud'),
      ding('日期和时间决定游戏进度。天气、季节会影响部分活动，采购和加油都要花钱哦！','.hud'),
      ding('有什么随身物品的话，可以在背包里找到！','[data-act=bag]')
    ],
    goal:[
      mimi('担心修车费','看来得找个地方修车了……可是我没有多少钱。'),
      ding('你看看这里！厨房、冰箱、营业柜台，一样都不少呢。'),
      mimi('试着猜猜','你的意思是……卖甜品？'),
      ding('你会做吗？'),
      mimi('自信回答','当然！我可是很擅长烘焙的！'),
      ding('那就这么决定啦！先赚点修车的钱吧！')
    ],
    cockpit:[
      ding('虽然房车出了故障，不过我们暂时还可以在附近活动。'),
      ding('记得看看油量！油不够的话，可是没办法出发的。','.fuel-dial'),
      ding('点击这里，就能看看附近有哪些地方了！','.navigator')
    ],
    map:[ding('先去超市吧！厨房里可没有多少食材。','[data-act=drive][data-key=store]')],
    store:[
      ding('这里应该能买到不少制作甜品需要的食材！'),
      mimi('从饮料开始','那就先做一些简单的饮料吧。'),
      ding('牛奶和草莓怎么样？')
    ],
    basket:[ding('别忘了去结账台付款！','[data-act=basket]')],
    paid:[ding('浏览和挑选商品不花时间。刚刚结账一共用了 '+timing.costs.checkout+' 分钟，食材已经入库啦！')],
    fridge:[ding('买来的食材可以在这里查看。打开冰箱看看吧！','.icebox')],
    cook:[
      ding('点击食材，就可以把它们放进制作区域。','.countertop'),
      mimi('跃跃欲试','这个我熟悉！'),
      ding('牛奶和草莓各一份就能做草莓奶昔。你也可以试试别的搭配！')
    ],
    made:[ding('完成啦！'),mimi('试试设备','看来这里的设备还挺好用的嘛。')],
    failure:[
      ding('……你确定这是给客人吃的吗？'),
      mimi('急忙解释','失误！这是失误！'),
      ding('不需要的东西可以扔进这里。丢弃后不会返还食材哦。','[data-act=trash]')
    ],
    prepare:[
      ding('准备好了吗？今天可是我们第一天营业！'),
      ding('最好提前准备足够的食材，营业期间可不能开车出去采购。')
    ],
    customer:[
      ['顾客','',null,'.guest'],
      ding('有客人来了！点击他的订单，就能查看需要制作的料理。手上有合适的成品就能直接交付！','.guest'),
      ding('客人不会一直等下去，记得留意他们的耐心值！','.guest meter')
    ],
    earned:[
      ['顾客','谢谢！'],
      mimi('感到惊喜','真的赚到钱了！'),
      ding('距离修好房车又近了一点！')
    ],
    group:[
      ding('同时有好几位客人的话，也可以自己决定先接待谁！'),
      ding('默认先看最早到的订单。点其他订单可切换食谱，有成品时会直接交付。'),
      ding('现实时间和游戏里的时间都会消耗客人的耐心哦！')
    ],
    bedroom:[
      mimi('发现床铺','居然还有床！看来暂时只能住在这里了。'),
      ding('至少不用担心没地方睡觉啦！','.bed')
    ],
    clock:[
      ding('想休息的话，可以拨动时钟的指针，决定自己什么时候起来。'),
      ding('每次调整 10 分钟，确认后时间才会推进。营业中休息可能错过顾客，收到差评哦！')
    ],
    evening:[
      mimi('想起家乡','不知道什么时候才能回家……'),
      ding('慢慢来吧！今天不是已经赚到钱了吗？'),
      mimi('给自己打气','也是。明天继续努力！')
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
    s.talk={id,index:chapters[id][0][2]?-1:0,room:current};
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
      script[0][1]='你好！我想要一份'+dishes.join('和一份')+'。';
    }
    const host=id==='clock'||id==='evening'?restPicker:scene;
    highlight(script[index]?.[3]);
    // Leave the pause control available, and preserve already-inert drawers and map layers.
    for(const el of [...host.children,$('main header')]){
      if(el.inert || el.classList.contains('intro-stage'))continue;
      el.inert=true;
      el.dataset.storyLock='';
    }
    bellIntro.dialogue(script,index,next,host);
    if(id==='prepare' && !index)$('footer').textContent='成功制作料理 · '+recipes[state().firstDish][1];
  }
  function next(){
    const s=state();
    const {id}=s.talk;
    if(++s.talk.index<chapters[id].length){
      saveGame();
      return draw();
    }
    document.querySelectorAll('[data-story-lock]').forEach(el=>{
      el.inert=false;
      delete el.dataset.storyLock;
    });
    document.querySelectorAll('.intro-stage').forEach(el=>el.remove());
    bellIntro.leaveDialogue();
    highlight();
    s.read.push(id);
    delete s.talk;
    saveGame();
    finish(id);
  }

  function finish(id){
    const s=state();
    const lesson={status:'status',goal:'goal',cockpit:'cockpit',map:'map',paid:'store',cook:'kitchen',
      failure:'trash',customer:'orders',group:'patience',clock:'clock'};
    if(lesson[id])bellGuide.learn(lesson[id]);
    if(id==='clock'){ $('footer').textContent='拨动指针，选好起床时间再确认。'; return; }
    if(id==='evening')return confirmRest();
    if(id==='prepare' && !game.open && game.time<shift().open){
      modal('营业准备',stockPlan());
    }

    if(id==='customer'){
      bellGuide.data().tips=true;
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
    if(s.inventory)return;
    s.inventory=true;
    saveGame();
    enter();
  }
  function onRest(){
    if(!state() || !restPicker.open)return;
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
  function enter(){
    const s=state();
    if(!s){
      highlight();
      return false;
    }
    if(s.talk){
      if(['clock','evening'].includes(s.talk.id) && !restPicker.open){
        showRest(true);
        if(s.wake)previewRest(s.wake);
      }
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
    if(!read('goal'))return point('[data-act=bag]','打开右上角的背包，看看随身物品。');
    if(current==='bedroom' && start('bedroom'))return true;
    if(current==='cockpit' && start('cockpit'))return true;
    if(current==='map' && start('map'))return true;
    if(current==='store'){
      if(start('store'))return true;
      if(done('shop') && start('paid'))return true;
      if(!done('shop'))return point(basketCost()?'[data-act=basket]':'.rack [data-key=milk],.rack [data-key=berry]',
        basketCost()?'点结账台付款，也可以继续选购。':'推荐牛奶和草莓，左右滑动切换货架，也可以自由选购。');
      if(!s.complete)return point('#destination','回房车后，切换到营业窗口。');
    }
    if(current==='window'){
      if(game.made===-1 && start('failure'))return true;
      if(done('make') && start('made'))return true;
      if(done('serve') && start('earned'))return true;
      if(game.queue.length){
        if(start('customer'))return true;
        if(game.queue.length>1 && start('group'))return true;
      }
      if(game.made===-1 && !s.complete)return point('[data-act=trash]','点垃圾桶丢弃失败的料理。');
      if(done('shop') && !read('cook') && !s.complete){
        if(!s.inventory && start('fridge'))return true;
        if(!s.inventory)return point('.icebox','点冰箱查看库存。');
        if(start('cook'))return true;
      }
      if(done('make') && !game.open && game.time<shift().open && start('prepare'))return true;
    }
    if(s.complete)return false;
    if(checkComplete())return true;
    if(!game.open && (!done('drive') || !done('shop'))){
      if(current==='window')return point('#scene .turn.next','向左滑到驾驶区，打开地图去超市。');
      if(current==='cockpit')return point('.navigator','点击导航屏幕，查看小镇地图。');
      if(current==='map')return point('#scene [data-act=drive][data-key=store]','剩余 '+game.fuel+' L · 选择超市，查看时间与耗油量。');
    }
    if(current==='window'){
      if(!done('make') && read('cook'))return point('[data-act=make]','草莓奶昔 · 牛奶 × 1 ＋ 草莓 × 1，也可以制作其他料理。');
      if(!game.open && game.time<shift().open && done('make'))return point('[data-act=open]','食材备齐后点击营业，点叮叮可查看购买清单。');
      if(!game.open && game.time>=shift().close)return point('#scene .turn.prev','今天打烊啦，向右滑回卧室休息。');
    }
    if(current==='bedroom' && (!s.usedClock || game.day===1))return point('.bed','点击床上的「睡觉」，拨动指针调整起床时间。');
    return false;
  }
  function goals(){
    const s=state(),b=bellGuide.data();
    return [
      [b.done.includes('window'),'切换房车场景'],
      [b.seen.includes('ding'),'认识叮叮'],
      [s.read.includes('goal'),'查看状态栏与背包'],
      [b.done.includes('drive'),'使用地图移动房车'],
      [b.done.includes('shop'),'购买食材并结账'],
      [s.inventory,'打开冰箱查看库存'],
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
      list.map(([ok,label])=>'<div class="bell-step">'+(ok?'✓ ':'○ ')+label+'</div>').join('')+'</section>';
  }
  function checkComplete(){
    const s=state();
    if(!goals().every(([done])=>done))return false;
    s.complete=true;
    bellGuide.learn('outfit');
    saveGame();
    return point(null,'基础教程完成！已解锁叮叮的装饰。');
  }
  return {begin,setFirstOrder,openFridge,enter,active,start,backpack,onRest,beforeSleep,tasks};
})();
