// node tests/time.cjs URL [chrome|webkit]
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=process.argv[3]==='webkit'?await webkit.launch():await chromium.launch({channel:'chrome'});
  try {
    for (const width of [320,1100]) {
      const p=await browser.newPage({viewport:{width,height:800},hasTouch:width===320,isMobile:width===320,reducedMotion:'reduce'});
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
      await p.waitForSelector('#scene.bedroom');
      assert.equal(await p.evaluate(()=>game.mode),'easy');
      await click('header [data-key=lobby]');
      await act('start');await act('load');
      await act('rename');
      assert.equal(await name.inputValue(),'一二三四五');
      await name.fill('abcdefghijklmnopqrst');
      await click('#slot-name button');
      await act('resume');
      assert.equal(await p.evaluate(()=>game.name),'abcdefghijklmnopqrst');
      // The lower rim must stay under the pointer while :active is applied.
      const alarm=p.locator('.nightstand [data-act=adjust]');
      const face=await alarm.boundingBox();
      const x=face.x+face.width/2, y=face.y+face.height*.94;
      if (width===320) await p.touchscreen.tap(x,y);
      else {
        await p.mouse.move(x,y);
        await p.mouse.down();
        assert.deepEqual(await alarm.boundingBox(),face);
        await p.mouse.up();
      }
      assert.ok(await p.isVisible('#rest-picker:not(.in-bed)'));
      const dial=await p.locator('#dial').boundingBox();
      for(const [angle,r,delta,time] of [[215,.21,30,490],[60,.36,60,500]]){
        const point=a=>[dial.x+dial.width*(.5+r*Math.sin(a*Math.PI/180)),dial.y+dial.height*(.5-r*Math.cos(a*Math.PI/180))];
        await p.mouse.move(...point(angle));await p.mouse.down();
        await p.mouse.move(...point(angle+delta),{steps:8});await p.mouse.up();
        assert.equal(await p.evaluate(()=>targetTime),time);
      }
      await act('sleep');
      assert.equal(await p.evaluate(()=>game.time),500);
      await click('header [data-key=lobby]');
      await click('header a');
      await click('nav a[href$="#normal"]');
      await act('start');await act('new');
      assert.equal(await p.locator('#mode').count(),0);
      assert.match(await p.locator('.save-slots [data-act=create][data-key="4"]').innerText(),/覆盖/);
      assert.match(await p.locator('.save-slots [data-act=create][data-key="5"]').innerText(),/空存档/);
      await act('create');await click('#slot-name button');
      await p.waitForSelector('#scene.bedroom');
      const box=await p.locator('#scene').boundingBox();
      const state=()=>p.evaluate(()=>game);
      await p.waitForTimeout(1150);
      assert.equal((await state()).time,420);
      assert.deepEqual(await p.evaluate(()=>['easy.1','normal.1','5'].map(k=>JSON.parse(localStorage.getItem('mimi.van.'+k))?.mode)),['easy','normal','night']);
      await act('forecast');await click('#bag form button');
      await click('.controls [data-key=store]');
      await click('[data-act=buy][data-key=milk]');
      await click('[data-act=buy][data-key=milk]');
      assert.equal((await state()).time,420);
      assert.deepEqual(await p.evaluate(()=>['easy.1','normal.1','5'].map(k=>JSON.parse(localStorage.getItem('mimi.van.'+k))?.mode)),['easy','normal','night']);
      await act('basket');await act('checkout');
      let g=await state();
      assert.deepEqual([g.cash,g.time,g.stock.milk],[24,430,2]);
      await click('.controls [data-key=cockpit]');
      await click('.navigator');
      await click('#scene [data-key=market]');
      assert.equal((await state()).time,440);
      await act('visit');await click('[data-key=social]');
      assert.equal((await state()).time,445);
      await p.evaluate(()=>{game.stop='fuel';game.fuel=27;render()});
      await click('.tank-pin');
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
      assert.ok(await p.isDisabled('.controls [data-act=go]'));
      assert.deepEqual(await p.locator('#scene').boundingBox(),box);
      await p.evaluate(()=>{current='bedroom';game.queue[0].patience=10;game.reviews=[{guest:1,dish:0,day:1}];render()});
      await click('.computer');await click('#os-reviews');
      await p.fill('#comments input','谢谢你！');
      assert.equal((await state()).time,600);
      await click('#comments form button');
      assert.equal((await state()).time,605);
      await p.fill('#comments input','下次见！');await click('#comments form button');
      assert.equal((await state()).time,605);
      await click('#os-home');await click('#os-map');
      assert.equal(await p.locator('#town-app button:disabled').count(),8);
      await click('#os-home');await click('#os-games');
      const f=p.frameLocator('#computer-screen iframe');
      await f.locator('[data-game=mole]').click();
      assert.match(await f.locator('#play-time').innerText(),/30/);
      await click('#os-home');
      await click('.os-bar button[aria-label="关闭电脑"]');
      await p.evaluate(()=>{
        game=freshGame(entryMode);
        current='bedroom';
        render();
      });
      await act('rest');
      await p.evaluate(()=>previewRest(2*1440+500));
      assert.match(await p.innerText('#wake-target'),/第 3 天 08:20/);
      await act('sleep');
      assert.deepEqual(await p.evaluate(()=>[game.day,game.time,loadGame().day]),[3,500,3]);
      assert.ok(await p.evaluate(()=>game.reviews.length>=60));
      await act('adjust');
      await p.locator('#dial').press('End');
      assert.match(await p.innerText('#wake-target'),/第 99 天/);
      assert.match(await p.innerText('#rest-summary'),/不能再睡了！/);
      await act('sleep');
      assert.deepEqual(await p.evaluate(()=>[game.day,game.time,loadGame().day]),[99,420,99]);
      await act('rest');
      assert.equal(await p.innerText('#bagTitle'),'不能再睡了！');
      await click('#bag form button');
      const result=await p.evaluate(()=>{
        const check=(v,m)=>{if(!v) throw Error(m)};
        for(const [mode,s] of Object.entries(shifts)) {
          for(let i=0;i<200;i++){
            const g=freshGame(mode);
            check(g.plan.length>=s.count[0]&&g.plan.length<=s.count[1],'count');
            const demand=emptyStock();
            g.plan.forEach((q,j)=>{
              const gap=q.at-g.plan[j-1]?.at;
              check(!j || gap>=5&&gap<=15,'gap '+gap);
              check(q.at>=s.open && q.at+q.initial<=s.close,'shift');
              check(!g.plan[j+3]||q.at+q.initial<=g.plan[j+3].at,'capacity');
              check(s.patience.some(([a,b])=>q.initial>=a&&q.initial<=b),'patience');
              q.items.forEach(d=>recipes[d][3].forEach(k=>demand[k]++));
            });
            check(Object.keys(demand).every(k=>g.demand[k]===demand[k]),'demand');
          }
        }
        check(saveGame() && JSON.stringify(loadGame())===JSON.stringify(game),'normal reload');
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
        game.plan=[{guest:1,items:[0],at:610,initial:8}];
        advanceTime(195);
        check(game.queue[0].patience===3,'crossed arrival');
        advanceTime(3);
        check(game.time===623 && game.missed===1,'penalty');
        game.day=99;advanceTime(1000,{rest:true});
        return [game.finished,current,game.day];
      });
      assert.deepEqual(result,[true,'lobby',99]);
      assert.deepEqual(errors,[]);
      console.log(process.argv[3],width,'passed');
      await p.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
