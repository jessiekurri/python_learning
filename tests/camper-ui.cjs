// node tests/camper-ui.cjs URL [chrome|webkit]
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=process.argv[3]==='webkit'?await webkit.launch():await chromium.launch({channel:'chrome'});
  try {
    for (const width of [320,1068]) {
      const mobile=width===320;
      const p=await browser.newPage({viewport:{width,height:740},hasTouch:mobile,isMobile:mobile,reducedMotion:'no-preference'});
      p.setDefaultTimeout(4000);
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto(process.argv[2]);
      const click=selector=>mobile?p.tap(selector):p.click(selector);
      const act=name=>click('[data-act="'+name+'"]');
      await p.evaluate(()=>{game=freshGame(entryMode);current='bedroom';render()});
      const frame=await p.locator('#scene').boundingBox();
      assert.equal(await p.locator('header [data-key=lobby]').count(),0);
      await click('#destination');
      assert.deepEqual(await p.locator('#scene').boundingBox(),frame);
      const product=p.locator('.rack button').first();
      const box=await product.boundingBox();
      const paint=()=>product.evaluate(el=>{
        const css=getComputedStyle(el);
        return [css.filter,css.background,css.boxShadow,css.transform];
      });
      const idle=await paint();
      assert.equal(idle[0],'none');
      assert.equal(await product.evaluate(el=>getComputedStyle(el).webkitTapHighlightColor),'rgba(0, 0, 0, 0)');
      if (!mobile) {
        await p.mouse.move(box.x+20,box.y+10);await p.mouse.down();
        assert.deepEqual(await paint(),idle);
        assert.deepEqual(await product.boundingBox(),box);
        await p.mouse.up();
      }
      for(let i=0;i<4;i++){
        if(mobile) await product.tap(); else await product.click();
        assert.deepEqual(await paint(),idle);
        assert.deepEqual(await product.boundingBox(),box);
      }
      assert.equal(await product.evaluate(el=>game.basket[el.dataset.key]),mobile?4:5);
      await act('basket');
      const size=await p.locator('#bag').boundingBox();
      await click('#bag form button');
      for (let i=0;i<3;i++) {
        if (i) await click('[data-act=aisle][data-key="'+i+'"]');
        await p.waitForTimeout(280);
        for (const item of await p.locator('.rack button').all()) {
          const before=await item.boundingBox();
          if (mobile) await item.tap();else await item.click();
          assert.deepEqual(await item.boundingBox(),before);
        }
      }
      await act('basket');
      assert.deepEqual(await p.locator('#bag').boundingBox(),size);
      assert.ok(await p.locator('.basket-list').evaluate(el=>el.scrollHeight>el.clientHeight));
      await p.locator('.basket-list').evaluate(el=>{el.scrollTop=el.scrollHeight;});
      await p.locator('[data-act=less]').last().click();
      assert.ok(await p.locator('.basket-list').evaluate(el=>el.scrollTop>0));
      assert.deepEqual(await p.locator('#bag').boundingBox(),size);
      await click('#bag form button');
      await p.evaluate(()=>{current='window';render()});
      assert.deepEqual(await p.locator('#scene').boundingBox(),frame);
      assert.equal(await p.innerText('[data-act=open]'),'营业');
      assert.equal(await p.innerText('[data-act=supplies]'),'去超市');
      await p.evaluate(()=>{Object.assign(game.stock,game.demand);render()});
      assert.equal(await p.locator('[data-act=supplies]').count(),0);
      assert.equal(await p.innerText('[data-act=open]'),'营业');
      assert.ok(await p.evaluate(()=>{
        current='bedroom';render();
        const canvas=document.querySelector('.outgoing .bell-model canvas');
        return canvas.getContext('2d').getImageData(120,110,1,1).data[3]===255;
      }));
      await p.evaluate(()=>{
        current='window';game.plan=[{guest:1,at:600,items:[0],initial:20}];
        act('open');render();
      });
      await act('exit');
      assert.ok(await p.isVisible('#exit-game'));
      const state=()=>p.evaluate(()=>[game.time,game.queue[0].waitSeconds,game.queue[0].patience]);
      const snapshot=await state();
      await p.evaluate(()=>{advanceTime(5);for(let i=0;i<16;i++) realSecond();});
      await p.waitForTimeout(1100);
      assert.deepEqual(await state(),snapshot);
      await act('cancel-exit');
      await p.evaluate(()=>{for(let i=0;i<10;i++) realSecond();});
      assert.ok((await state())[2]<snapshot[2]);
      await p.evaluate(()=>{game.cash=123;});
      await act('exit');await act('confirm-exit');
      await p.waitForSelector('#scene.lobby');
      assert.equal(await p.evaluate(()=>loadGame().cash),123);
      assert.deepEqual(errors,[]);
      console.log(process.argv[3],width,'passed');
      await p.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
