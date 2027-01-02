// node tests/bell.cjs URL [chrome|webkit]
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=process.argv[3]==='webkit'?await webkit.launch():await chromium.launch({channel:'chrome'});
  try {
    for (const width of [320,1068]) {
      const mobile=width===320;
      const p=await browser.newPage({viewport:{width,height:740},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
      p.setDefaultTimeout(4000);
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto(process.argv[2]);
      const click=s=>mobile?p.tap(s):p.click(s);
      const act=a=>click('[data-act="'+a+'"]');
      const tab=t=>click('[data-guide="'+t+'"]');
      const close=async()=>{await click('#bell-guide form button');await p.waitForTimeout(70);};
      await p.evaluate(()=>{game=freshGame(entryMode);current='bedroom';render();});
      assert.match(await p.innerText('footer'),/滑动/);
      const box=await p.locator('#scene').boundingBox();
      await p.evaluate(()=>{current='window';render();});
      assert.deepEqual(await p.locator('#scene').boundingBox(),box);
      assert.equal(await p.locator('[data-act=forecast]').count(),0);
      await act('bell');
      await tab('lessons');
      assert.match(await p.innerText('#bell-guide article'),/切换视角/);
      assert.doesNotMatch(await p.innerText('#bell-guide article'),/采购食材/);
      await tab('style');
      assert.match(await p.innerText('#bell-guide article'),/去服装店购买/);
      await tab('list');
      assert.ok(await p.locator('#bell-guide .supplies div').count()>0);
      assert.match(await p.innerText('#bell-guide article'),/比预计需求多买/);
      await close();
      await p.evaluate(()=>{current='map';render();});
      assert.match(await p.innerText('[data-act=drive][data-key=fashion]'),/10分 · 1L/);
      await click('[data-act=drive][data-key=fashion]');
      await click('.confirm-trip');
      await p.waitForSelector('#scene.visit');
      await act('visit');
      const [cash,t]=await p.evaluate(()=>[game.cash,game.time]);
      await click('[data-act=buy-bell][data-key=bow]');
      assert.deepEqual(await p.evaluate(()=>[game.cash,game.time]),[cash-5,t+5]);
      await p.evaluate(()=>{game=loadGame();current='window';render();});
      await act('bell');await tab('style');await click('[data-wear=bow]');
      assert.deepEqual(await p.evaluate(()=>[loadGame().bell.wear,game.time,!!game.wearing]),['bow',t+5,false]);
      await close();
      assert.equal(await p.innerText('.call-bell b'),'🎀');
      await act('bell');await tab('style');await click('[data-wear=bow]');
      assert.equal(await p.evaluate(()=>loadGame().bell.wear),'');
      await close();

      await p.evaluate(()=>{current='map';render();});
      await click('[data-act=drive][data-key=store]');
      await click('.confirm-trip');
      await p.waitForSelector('#scene.store');
      await click('[data-act=buy][data-key=milk]');await act('basket');await act('checkout');
      await p.evaluate(()=>{
        game.stock.mango=game.stock.ice=1;game.plan=[0,1].map(guest=>({guest,items:[guest],at:600,initial:20}));
        current='window';render();
      });
      await act('open');
      assert.equal(await p.locator('.recipe-strip .ticket').count(),0);
      await act('bell');
      assert.match(await p.innerText('#bell-guide .ticket'),/草莓奶昔/);
      assert.ok(await p.evaluate(()=>{
        const before=JSON.stringify(game.queue),t=game.time;
        for(let n=0;n<25;n++) realSecond();
        advanceTime(10);
        return before===JSON.stringify(game.queue)&&t===game.time;
      }));
      await tab('tasks');
      assert.match(await p.innerText('#bell-guide article'),/剩余 360 分钟/);
      await close();
      await click('[data-act=serve][data-key="1"]');
      assert.match(await p.innerText('.recipe-strip'),/芒果冰沙/);
      await click('[data-act=add][data-key=mango]');await click('.door');await click('[data-act=add][data-key=ice]');
      await act('crush');await p.waitForFunction(()=>game.made===1);await click('[data-act=plate][data-key="0"]');
      await click('[data-act=serve][data-key="1"]');
      assert.equal(await p.evaluate(()=>game.served),1);
      await act('bell');await tab('tasks');
      assert.match(await p.innerText('#bell-guide article'),/6 \/ 6/);
      await close();
      assert.deepEqual(errors,[]);
      console.log(process.argv[3],width,'passed');
      await p.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
