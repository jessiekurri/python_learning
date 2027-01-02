const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    for(const mobile of [true,false]){
      const p=await browser.newPage({viewport:{width:mobile?375:1068,height:740},hasTouch:mobile,isMobile:mobile});
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      p.setDefaultTimeout(3500);
      await p.goto(process.argv[2]);
      await p.evaluate(()=>openSlot(1,true,'测试'));
      const f=mobile?p.frameLocator('#phone-game'):p;
      const click=async sel=>{
        if(!mobile)return f.locator(sel).click();
        const box=await p.locator('#phone-game').boundingBox();
        const [x,y]=await f.locator(sel).evaluate(el=>{
          const r=el.getBoundingClientRect();
          return [(r.left+r.width/2)/innerWidth,(r.top+r.height/2)/innerHeight];
        });
        await p.touchscreen.tap(box.x+(1-y)*box.width,box.y+x*box.height);
      };
      await f.locator('#scene.bedroom').waitFor();
      await f.locator('#night').waitFor({state:'hidden'});
      assert.ok(await f.locator('.computer.broken').evaluate(el=>{
        const [frame,screen]=Array.from(el.querySelectorAll('rect'),r=>r.getBoundingClientRect());
        const gaps=[screen.left-frame.left,frame.right-screen.right,screen.top-frame.top,frame.bottom-screen.bottom];
        return Math.max(...gaps)-Math.min(...gaps)<0.1 && el.querySelector('.monitor-cracks').getBoundingClientRect().width>0;
      }));
      await f.locator('.intro-chime').waitFor();
      assert.equal(await f.locator('.intro-chime').innerText(),'叮叮！');
      assert.equal(await f.locator('.intro-stage').count(),0);
      assert.ok(await f.locator('.turn.next.intro-target').isVisible());
      const frame=await f.locator('#scene').boundingBox();
      await p.waitForTimeout(350);
      if(mobile){
        const client=await p.context().newCDPSession(p);
        const touch=(type,y)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:180,y}]:[]});
        await touch('touchStart',370);
        await touch('touchMove',270);
        await touch('touchEnd');
      }else await click('#scene .turn');
      await f.locator('.intro-line').waitFor();
      assert.equal(await f.locator('.intro-choice').count(),0);
      assert.equal(await f.locator('#scene .turn:visible, #destination:visible, .plating button:visible').count(),0);
      assert.ok(await f.locator('main:has(#scene)').evaluate(el=>el.getAnimations().some(a=>a.id==='story-fade')));
      await f.locator('main:has(#scene)').evaluate(el=>el.getAnimations().find(a=>a.id==='story-fade')?.finished);
      assert.equal(await f.locator('.intro-line strong').innerText(),'咪咪');
      assert.match(await f.locator('.intro-line').innerText(),/刚刚是什么声音/);
      await click('.intro-next');
      await click('#scene .call-bell');
      assert.ok(await f.locator('#scene .bell-model canvas').isVisible());
      assert.equal(await f.locator('.call-bell.intro-target,.call-bell:focus').count(),0);
      assert.match(await f.locator('.intro-line').innerText(),/终于停下来了/);
      assert.equal(await f.locator('.intro-choice').count(),0);
      await p.waitForTimeout(350);
      if(process.env.PREVIEW)await p.screenshot({path:'/tmp/intro-'+mobile+'.png'});
      await click('.intro-next');
      assert.match(await f.locator('.intro-line').innerText(),/铃铛说话了/);
      assert.equal(await f.locator('.intro-choice').count(),0);
      if(!mobile){
        await p.reload();
        await p.evaluate(()=>openSlot(1,false));
        assert.match(await p.locator('.intro-line').innerText(),/铃铛说话了/);
      }
      for(const who of ['服务铃','咪咪','服务铃','叮叮']){
        await click('.intro-next');
        assert.equal(await f.locator('.intro-line strong').innerText(),who);
      }
      await click('.intro-next');
      for(let i=0;i<3;i++)await click('.intro-next');
      assert.deepEqual(await f.locator('#scene').boundingBox(),frame);
      assert.equal(await f.locator('#scene').getAttribute('data-dialogue'),null);
      await click('#scene .call-bell');
      await f.locator('#bell-guide[open]').waitFor();
      await click('[data-guide=lessons]');
      assert.match(await f.locator('#bell-guide').innerText(),/认识叮叮/);
      assert.match(await f.locator('#bell-guide').innerText(),/切换视角/);
      assert.deepEqual(errors,[]);
      console.log(mobile?'mobile passed':'desktop passed');
      await p.close();
    }
  }finally{await browser.close()}
})();
