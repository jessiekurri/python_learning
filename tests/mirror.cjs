const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    for(const width of [1068,320]){
      const mobile=width===320;
      const p=await browser.newPage({viewport:{width,height:740},isMobile:mobile,hasTouch:mobile});
      p.setDefaultTimeout(3000);
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto(process.argv[2]);
      const click=s=>mobile?p.tap(s):p.click(s);
      const wait=()=>p.waitForSelector('#mirror-view:not([data-busy])',{state:'attached'});
      const box=()=>p.locator('#scene').boundingBox();
      async function rotate(sel){
        const canvas=p.locator(sel);
        const before=await canvas.evaluate(c=>c.toDataURL());
        const {x,y,width:w,height:h}=await canvas.boundingBox();
        if(mobile){
          const client=await p.context().newCDPSession(p);
          for(const [type,t] of [['touchStart',.35],['touchMove',.55],['touchMove',.7],['touchEnd',0]]){
            await client.send('Input.dispatchTouchEvent',{type,touchPoints:t?[{x:x+w*t,y:y+h*t}]:[]});
          }
          await client.detach();
        } else {
          await p.mouse.move(x+w*.35,y+h*.4);
          await p.mouse.down();
          await p.mouse.move(x+w*.7,y+h*.6,{steps:4});
          await p.mouse.up();
        }
        await p.waitForTimeout(100);
        assert.ok(await canvas.evaluate((c,old)=>c.toDataURL()!==old,before));
      }
      await p.evaluate(()=>{game=freshGame();game.stop='fashion';current='bedroom';render()});
      const frame=await box();
      // Record actual rendered changes, independent of each model's starting pose.
      await p.evaluate(()=>{
        const bind=modelControls;
        modelControls=(canvas,surface,yaw,pitch,draw)=>bind(canvas,surface,yaw,pitch,(a,b)=>{
          canvas.delta=[a-yaw,b-pitch];
          draw(a,b);
        });
        game.stop='repair'; current='visit'; render();
      });
      async function wheel(selector){
        const canvas=p.locator(selector);
        await canvas.evaluate(c=>c.dispatchEvent(new WheelEvent('wheel',{
          deltaX:40,deltaY:15,bubbles:true,cancelable:true
        })));
        await p.waitForTimeout(550);
        return canvas.evaluate(c=>c.delta.map(v=>Number(v.toFixed(5))));
      }
      const reference=await wheel('.studio canvas');
      assert.ok(reference[0]<0 && reference[1]>0);
      await p.evaluate(()=>{game.stop='fashion'});

      for(const room of ['bedroom','visit']){
        await p.evaluate(r=>{current=r;game.wearing=r==='visit';render()},room);
        assert.deepEqual(await box(),frame);
        await click('.room-mirror');
        await wait();
        await p.waitForSelector('#mirror-view.revealed');
        if(process.env.PREVIEW && !mobile) await p.screenshot({path:'/tmp/'+room+'.png'});
        assert.deepEqual(await wheel('#mirror-view canvas'),reference);
        await rotate('#mirror-view canvas');
        await click('#mirror-view button');
        await wait();
        assert.equal(await p.evaluate(()=>current),room);
      }
      await p.evaluate(()=>{current='window';bellGuide.data().owned=['crown'];render()});
      await click('[data-act=bell]');
      await click('[data-guide=style]');
      await click('[data-wear=crown]');
      if(process.env.PREVIEW && !mobile) await p.screenshot({path:'/tmp/crown.png'});
      assert.deepEqual(await wheel('.bell-fit canvas'),reference);
      await rotate('.bell-fit canvas');
      assert.deepEqual(errors,[]);
      console.log(width,'passed');
      await p.close();
    }
  } finally {await browser.close()}
})();
