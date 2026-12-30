const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    for(const width of [1068,320]){
      const mobile=width===320;
      const p=await browser.newPage({viewport:{width,height:740},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      p.setDefaultTimeout(3500);
      await p.goto(process.argv[2]);
      const click=s=>mobile?p.tap(s):p.click(s);
      const tripTo=k=>click('[data-act=drive][data-key='+k+']');
      const state=()=>p.evaluate(()=>[game.stop,game.fuel,game.time,game.cash]);
      await p.evaluate(()=>{game=freshGame();current='bedroom';render()});
      const frame=await p.locator('#scene').boundingBox();
      assert.deepEqual(await state(),['store',100,420,200]);
      assert.deepEqual(await p.evaluate(()=>stops.map(([k])=>trip(k).fuel)),[0,1,2,3,4,3,2,1]);
      assert.deepEqual(await p.evaluate(()=>{
        delete game.tankCapacity;game.fuel=15;saveGame();
        game=loadGame();saveGame();
        return [game.fuel,loadGame().fuel];
      }),[50,50]);
      await p.evaluate(()=>{current='map';render()});
      await tripTo('fuel');
      assert.match(await p.innerText('#inventory'),/预计剩余 46 L/);
      await click('.cancel-trip');
      assert.deepEqual(await state(),['store',50,420,200]);
      await tripTo('fuel');await click('.confirm-trip');
      assert.deepEqual(await state(),['fuel',46,460,200]);
      assert.deepEqual(await p.locator('#scene').boundingBox(),frame);
      await click('.tank-pin');
      await click('.fuel-picker [value="10"]');await click('.fuel-picker [value="20"]');
      const amount=p.locator('.fuel-picker input');
      assert.equal(await amount.inputValue(),'30');
      await click('.fuel-picker [value=full]');assert.equal(await amount.inputValue(),'54');
      await amount.fill('55');assert.ok(await p.isDisabled('.start-fuel'));
      await amount.fill('3');await click('.start-fuel');
      await p.waitForSelector('.confirm-fuel');
      assert.deepEqual(await state(),['fuel',46,460,200]);
      await click('.cancel-fuel');
      await click('.tank-pin');await amount.fill('3');await click('.start-fuel');await click('.confirm-fuel');
      assert.deepEqual(await state(),['fuel',49,470,195.5]);
      await p.evaluate(()=>{game.cash=2;render()});
      await click('.tank-pin');await amount.fill('2');
      assert.ok(await p.isDisabled('.start-fuel'));
      await click('#bag form button');
      assert.deepEqual(await p.evaluate(()=>{
        current='map';game.stop='garage';game.cash=1;
        return [20,19,10,9,1].map(n=>{game.fuel=n;render();return scene.querySelector('.lake meter').dataset.level});
      }),['normal','low','low','critical','critical']);
      await tripTo('store');
      assert.match(await p.innerText('#bag'),/请先去加油站/);
      await click('#bag form button');
      assert.deepEqual(await state(),['garage',1,470,1]);
      await tripTo('repair');
      assert.match(await p.innerText('#bag'),/自动救援/);
      await click('.confirm-trip');
      await p.waitForSelector('#rescue[open]');
      await p.waitForSelector('#rescue',{state:'hidden'});
      assert.deepEqual(await state(),['fuel',20,540,0]);
      assert.deepEqual(await p.evaluate(()=>[current,loadGame().debt,game.bell.seen.includes('lowFuel')]),['cockpit',49,true]);
      await p.evaluate(()=>{game.stop='bank';current='visit';game.cash=49;performActivity('repay')});
      assert.deepEqual(await p.evaluate(()=>[game.cash,game.debt]),[0,0]);
      await p.evaluate(()=>{game.stop='fuel';game.fuel=0;render()});
      await click('.tank-pin');
      assert.match(await p.innerText('.quote'),/余额不足/);
      await p.evaluate(()=>{game.fuel=100;render()});
      await click('.tank-pin');
      assert.match(await p.innerText('.quote'),/已满/);
      assert.deepEqual(errors,[]);
      console.log(width,'fuel passed');
      await p.close();
    }
  } finally {await browser.close()}
})();
