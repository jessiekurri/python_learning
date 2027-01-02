// node tests/time.cjs URL [chrome|webkit]
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=process.argv[3]==='webkit'?await webkit.launch():await chromium.launch({channel:'chrome'});
  try {
    for (const width of [320,1100]) {
      let p=await browser.newPage({viewport:{width,height:800},hasTouch:width===320,isMobile:width===320,reducedMotion:'reduce'});
      const page=p;
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      p.setDefaultTimeout(3500);
      await p.goto(process.argv[2]+'#normal');
      const click=selector=>width===320?p.tap(selector):p.click(selector);
      const act=a=>click('[data-act='+a+']');
      await p.evaluate(()=>{
        localStorage.setItem('mimi.van.4', JSON.stringify(freshGame('normal')));
        localStorage.setItem('mimi.van.5', JSON.stringify(freshGame('night')));
      });
      await p.goto(process.argv[2]+(process.argv[2].includes('?')?'&':'?')+'easy');
      await act('start');
      assert.equal(await p.locator('[data-act=load]').count(),0);
      await act('new');
      assert.equal(await p.locator('#mode').count(),0);
      assert.equal(await p.locator('.save-slots .slot').count(),5);
      assert.match(await p.locator('.save-slots [data-act=create][data-key="4"]').innerText(),/空存档/);
      await act('create');
      const name=p.locator('#slot-name input');
      for(const invalid of ['一二三四五六','abcdefghijklmnopqrstu']){
        await name.fill(invalid);
        assert.ok(await p.isDisabled('#slot-name button'));
      }
      await name.fill('一二三四五');
      await click('#slot-name button');
      if (width===320) p=await require('./landscape.cjs')(page);
      else await require('./finish-intro.cjs')(p);
      await p.waitForSelector('#scene.bedroom');
      assert.equal(await p.evaluate(()=>game.mode),'easy');
      await act('exit');await act('confirm-exit');
      if(width===320){
        p=page;
        await page.waitForSelector('#phone-game',{state:'detached'});
        await page.setViewportSize({width,height:800});
      }
      await act('start');await act('load');
      await act('rename');
      assert.equal(await name.inputValue(),'一二三四五');
      await name.fill('abcdefghijklmnopqrst');
      await click('#slot-name button');
      await act('resume');
      if(width===320) p=await require('./landscape.cjs')(page);
      else await require('./finish-intro.cjs')(p);
      assert.equal(await p.evaluate(()=>game.name),'abcdefghijklmnopqrst');
      // The lower rim must stay under the pointer while :active is applied.
      const alarm=p.locator('.nightstand [data-act=adjust]');
      const face=await alarm.boundingBox();
      const x=face.x+face.width/2, y=face.y+face.height*.94;
      if (width===320) await page.touchscreen.tap(x,y);
      else {
        await page.mouse.move(x,y);
        await page.mouse.down();
        assert.deepEqual(await alarm.boundingBox(),face);
        await page.mouse.up();
      }
      assert.ok(await p.isVisible('#rest-picker:not(.in-bed)'));
      const dial=await p.locator('#dial').boundingBox();
      for(const [angle,r,delta,time] of [[215,.21,30,490],[60,.36,60,500]]){
        const point=a=>[dial.x+dial.width*(.5+r*Math.sin(a*Math.PI/180)),dial.y+dial.height*(.5-r*Math.cos(a*Math.PI/180))];
        await page.mouse.move(...point(angle));await page.mouse.down();
        await page.mouse.move(...point(angle+delta),{steps:8});await page.mouse.up();
        assert.equal(await p.evaluate(()=>targetTime),time);
      }
      await act('sleep');
      assert.equal(await p.evaluate(()=>game.time),500);
      await act('exit');await act('confirm-exit');
      if(width===320){
        p=page;
        await page.waitForSelector('#phone-game',{state:'detached'});
        await page.setViewportSize({width,height:800});
      }
      await click('header a');
      await click('nav a[href$="#normal"]');
      await act('start');await act('new');
      assert.equal(await p.locator('#mode').count(),0);
      assert.match(await p.locator('.save-slots [data-act=create][data-key="4"]').innerText(),/覆盖/);
      assert.match(await p.locator('.save-slots [data-act=create][data-key="5"]').innerText(),/空存档/);
      await act('create');await click('#slot-name button');
      if(width===320) p=await require('./landscape.cjs')(page);
      else await require('./finish-intro.cjs')(p);
      await p.waitForSelector('#scene.bedroom');
      const box=await p.locator('#scene').boundingBox();
      const state=()=>p.evaluate(()=>game);
      await p.waitForTimeout(1150);
      assert.equal((await state()).time,420);
      assert.deepEqual(await p.evaluate(()=>['easy.1','normal.1','5'].map(k=>JSON.parse(localStorage.getItem('mimi.van.'+k))?.mode)),['easy','normal','night']);
      await p.evaluate(()=>{current='window';render()});
      await act('bell');await click('[data-guide=list]');
      assert.ok(await p.isVisible('#bell-guide .supplies'));
      await click('#bell-guide form button');
      await click('header [data-key=store]');
      const startingCash=(await state()).cash;
      await click('[data-act=buy][data-key=milk]');
      await click('[data-act=buy][data-key=milk]');
      assert.equal((await state()).time,420);
      assert.deepEqual(await p.evaluate(()=>['easy.1','normal.1','5'].map(k=>JSON.parse(localStorage.getItem('mimi.van.'+k))?.mode)),['easy','normal','night']);
      await act('basket');
      assert.match(await p.innerText('.basket-list'),/牛奶 × 2（8份） \$6/);
      await act('checkout');
      let g=await state();
      assert.deepEqual([g.cash,g.time,g.stock.milk],[startingCash-6,430,8]);
      await click('header [data-key=cockpit]');
      await click('.navigator');
      await click('#scene [data-key=market]');
      await click('.confirm-trip');
      assert.equal((await state()).time,440);
      await act('visit');await click('[data-key=social]');
      assert.equal((await state()).time,445);
      await p.evaluate(()=>{game.stop='fuel';game.fuel=27;render()});
      await click('.tank-pin');
      await click('.fuel-picker [value="10"]');
      await click('.start-fuel');
      await click('.confirm-fuel');
      assert.equal((await state()).time,455);
      await p.evaluate(()=>{game.stop='repair';render()});
      await act('visit');await click('[data-key=light]');
      assert.equal((await state()).time,485);
      await p.evaluate(()=>{current='bedroom';render()});
      await act('rest');
      assert.ok(await p.isVisible('#rest-picker.in-bed'));
      await p.locator('#dial').press('ArrowRight');
      await act('sleep');
      assert.equal((await state()).time,505);
      await p.evaluate(()=>{current='window';render()});
      await act('open');
      assert.ok((await state()).open);
      assert.ok(await p.isDisabled('header [data-act=go]'));
      assert.deepEqual(await p.locator('#scene').boundingBox(),box);
      await p.evaluate(()=>{current='bedroom';game.queue[0].patience=10;game.plan.length=game.cursor;game.queue.length=1;game.reviews=[{guest:1,dish:0,day:1}];render()});
      await click('.computer');await click('#os-reviews');
      await p.fill('#comments input','谢谢你！');
      assert.equal((await state()).time,600);
      await click('#comments form button');
      assert.equal((await state()).time,605);
      await p.fill('#comments input','下次见！');await click('#comments form button');
      assert.equal((await state()).time,605);
      await click('#app-close');await click('#os-map');
      assert.equal(await p.locator('#town-app button:disabled').count(),8);
      await click('#app-close');await click('#os-games');
      const f=p.frameLocator('#computer-screen iframe');
      await f.locator('[data-game=mole]').click();
      assert.equal(await f.locator('#play-time').count(),0);
      await click('#app-close');
      await click('.os-bar button[aria-label="关闭电脑"]');
      await p.evaluate(()=>{
        game=freshGame(entryMode);
        current='bedroom';
        render();
      });
      await act('rest');
      const initialDial=await p.locator('#dial').boundingBox();
      assert.equal(await p.innerText('#rest-duration'),'0天0小时10分钟');
      await p.evaluate(()=>previewRest(2*1440+500));
      assert.match(await p.innerText('#wake-target'),/第 2 天 22:50/);
      assert.equal(await p.innerText('#rest-duration'),'1天15小时50分钟');
      assert.deepEqual(await p.locator('#dial').boundingBox(),initialDial);
      await p.evaluate(()=>previewRest(1440+500));
      const predicted=Number((await p.innerText('#rest-missed')).match(/\d+/)[0]);
      await act('sleep');
      assert.deepEqual(await p.evaluate(()=>[game.day,game.time,loadGame().day]),[2,500,2]);
      assert.equal((await state()).reviews.length,predicted);
      await p.evaluate(()=>{game.day=94;render();});
      await act('adjust');
      const position=await p.locator('#dial').boundingBox();
      await p.locator('#dial').press('End');
      assert.match(await p.innerText('#wake-target'),/第 94 天/);
      assert.deepEqual(await p.locator('#dial').boundingBox(),position);
      await click('#rest-picker form button');
      await p.evaluate(()=>{game.day=98;render();});
      await act('rest');
      await p.evaluate(()=>previewRest(4*1440+420));
      assert.match(await p.innerText('#wake-target'),/第 99 天/);
      await p.evaluate(()=>previewRest(1440+420));
      await act('sleep');
      assert.deepEqual(await p.evaluate(()=>[game.day,game.time,loadGame().day]),[99,420,99]);
      await act('rest');
      await act('sleep');
      assert.equal((await state()).time,430);
      await act('adjust');
      await p.locator('#dial').press('End');
      assert.match(await p.innerText('#rest-limit'),/不能再睡了！/);
      await click('#rest-picker form button');
      const result=await p.evaluate(()=>{
        const check=(v,m)=>{if(!v) throw Error(m)};
        check([0,1,2,3,4,5,6,7,8].map(estimate).join() === '0,1,1,5,5,5,5,5,10','stock estimates');
        for(const [mode,s] of Object.entries(shifts)) {
          const sizes=new Set();
          for(let i=0;i<200;i++){
            const g=freshGame(mode);
            const [low,high]=mode==='easy'?[3,5]:mode==='normal'?[5,10]:s.count;
            sizes.add(g.plan.length);
            const times=arrivalTimes(g,1,g.plan.length);
            check(times[0]===s.open && times.every((t,i)=>!i || t>times[i-1]),'separate arrival times');
            if(i===199)check(sizes.size>1,'random opening count');
            check(g.plan.length>=low && g.plan.length<=high,'opening day');
            if (i%2) {
              const preview=visitCount(g,2);
              g.day=2;
              planDay(g);
              check(g.plan.length===preview && preview>=s.count[0] && preview<=s.count[1],'second day');
            }
            if (mode!=='night') {
              const [min,max]=g.day===1?[low,high]:mode==='easy'?[10,20]:[20,30];
              check(g.cash===200,'fixed starting funds');
              check(g.plan.length>=min && g.plan.length<=max,'customer range');
              check(g.plan.every(q=>q.items.length>=1 && q.items.length<=2),'order size');
              check(new Set(g.plan.flatMap(q=>q.items)).size<=6,'daily menu');
              for (const units of [n=>n,estimate]) {
                const bill=Object.entries(g.demand).reduce((sum,[k,n])=>
                  sum+Math.ceil(units(n)/packSize(k))*ingredients[k][2],0);
                check(bill<=200,'shopping budget');
              }
            }
            check(g.plan.every(q=>q.at==null),'unscheduled before opening');
            scheduleVisits(g);
            const demand=emptyStock();
            g.plan.forEach((q,j)=>{
              const gap=q.at-g.plan[j-1]?.at;
              check(!j || gap>=0,'order');
              check(q.at>=s.open && q.at<s.close,'shift');
              check(s.patience.some(([a,b])=>q.initial>=a&&q.initial<=b),'patience');
              q.items.forEach(d=>recipes[d][3].forEach(k=>demand[k]++));
            });
            check(Object.keys(demand).every(k=>g.demand[k]===demand[k]),'demand');
          }
        }
        check(saveGame() && JSON.stringify(loadGame())===JSON.stringify(game),'normal reload');
        game=freshGame(entryMode);current='window';
        game.plan=[0,1,2,3,4].map(guest=>({guest,at:959,items:[0],initial:10}));
        advanceTime(539);
        check(game.queue.length===3 && game.cursor===3 && !game.missed,'counter full');
        removeOrder(game.queue[0]);
        advanceTime(.5);
        check(game.queue.length===3 && game.queue[2].guest===3 && game.queue[2].patience===10,'refill');
        game.queue[2].items=[0,1];
        game.queue[2].left=[1];
        advanceTime(.5);
        check(!game.open && !game.queue.length && game.missed===4,'close clears counter');
        const bad=game.reviews.filter(r=>r.bad).map(r=>r.guest).sort();
        check(bad.join(',')==='1,2,3,4','unfinished, partial and waiting orders');
        check(game.reviews.length===5 && game.reviews.some(r=>r.guest===0 && !r.bad),'served guest');
        advanceTime(1);
        check(game.missed===4 && game.reviews.length===5,'no duplicate review');
        game=freshGame('night');current='window';
        game.direction=-1;
        check(trip('fuel').direction===-1 && trip('fuel').minutes===40,'direction');
        const total=game.plan.length;
        advanceTime(540,{rest:true});
        check(game.open && game.time===1440 && game.missed+game.queue.length===game.cursor,'midnight');
        check(!saveGame() && loadGame().mode==='normal','isolate night');
        const snap=JSON.stringify(game);
        game=JSON.parse(snap);
        restoreDay(game);
        check(JSON.stringify(game)===snap,'reload');
        advanceTime(240,{rest:true});
        check(!game.open && game.missed===total,'missed');
        advanceTime(180);
        check(game.day===2&&game.time===900&&current==='bedroom','new day');
        game=freshGame();
        game.plan=[{guest:1,items:[0],at:610,initial:8},{guest:2,items:[1],at:650,initial:8}];
        advanceTime(195);
        check(game.queue[0].patience===3,'crossed arrival');
        advanceTime(3);
        check(game.time===650 && game.missed===1 && game.queue.length===1 &&
          game.queue[0].patience===8,'skip empty counter after timeout');
        game.day=99;advanceTime(1000,{rest:true});
        return [game.finished,current,game.day];
      });
      assert.deepEqual(result,[true,'lobby',99]);
      assert.deepEqual(errors,[]);
      console.log(process.argv[3],width,'passed');
      await page.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
