// node tests/desktop.cjs URL [webkit|chrome]
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=process.argv[3]==='webkit'?await webkit.launch():await chromium.launch({channel:'chrome'});
  try {
    for(const width of [320,1100]) {
      const mobile=width===320;
      const p=await browser.newPage({viewport:{width,height:800},isMobile:mobile,hasTouch:mobile});
      p.setDefaultTimeout(4500);
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      const click=s=>mobile?p.tap(s):p.click(s);
      await p.goto(process.argv[2]);
      for(const action of ['start','new','create']) await click('[data-act='+action+']');
      await click('#slot-name button');
      await p.waitForSelector('#night',{state:'hidden'});
      const box=await p.locator('#scene').boundingBox();
      await click('.computer');
      await click('#os-settings');
      await p.waitForTimeout(350);
      const picker=p.locator('#wallpapers');
      const before=await picker.boundingBox();
      const handle=await p.locator('#wall-handle').boundingBox();
      await p.mouse.move(handle.x+44,handle.y+12);
      await p.mouse.down();
      await p.mouse.move(0,0,{steps:4});
      await p.mouse.up();
      assert.ok((await picker.boundingBox()).y<before.y);
      await p.mouse.move(handle.x+44,(await picker.boundingBox()).y+14);
      await p.mouse.down();
      await p.mouse.move(width,800,{steps:5});
      await p.mouse.up();
      const colors=new Set();
      for(const view of ['grid','sky','mint','lemon','day','sea','stars','berry']) {
        await click('#wallpapers [data-view='+view+']');
        assert.equal(await p.locator('#workspace').getAttribute('data-view'),view);
        assert.ok(await picker.isVisible() && await p.isVisible('#os-apps'));
        await p.waitForTimeout(310);
        colors.add(await p.locator('#computer-screen').evaluate(el=>getComputedStyle(el).borderColor));
      }
      assert.equal(colors.size,8);
      assert.ok(await picker.evaluate(el=>el.scrollWidth<=el.clientWidth));
      assert.notEqual(await p.evaluate(()=>game.wallpaper),'berry');
      await click('#wall-close');
      assert.equal(await p.evaluate(()=>loadGame().wallpaper),'berry');
      await click('#os-reviews');
      await p.waitForSelector('#opinions');
      await click('#os-home');
      await click('#os-games');
      await p.waitForSelector('#computer-screen iframe');
      await click('#os-home');
      await click('#os-map');
      await p.waitForSelector('#town-app');
      assert.equal(await p.evaluate(()=>current),'bedroom');
      assert.equal(await p.locator('#town-app button').count(),8);
      assert.equal(await p.locator('#town-app .controls,#town-app [data-act]:not([data-act=drive])').count(),0);
      assert.ok(await p.locator('#town-app').evaluate(el=>{
        const r=el.getBoundingClientRect();
        return [...el.querySelectorAll('button')].every(b=>{
          const s=b.getBoundingClientRect();
          return s.left>=r.left && s.right<=r.right && s.top>=r.top && s.bottom<=r.bottom;
        });
      }));
      await click('#os-home');
      await p.waitForSelector('#os-apps');
      await click('#os-map');
      assert.ok(await p.isVisible('#town-app #camper .truck'));
      assert.equal(await p.locator('#town-app .pin').count(),8);
      const mapStyle = el=>['.truck','.pin button','.lake'].map(selector=>{
        const node=el.querySelector(selector), css=getComputedStyle(node);
        return [node.innerHTML.replace(/\d+分 · \d+L/,'旅行时间与油量'),css.background,css.fontSize,css.border,css.padding,css.color];
      });
      assert.equal(await p.locator('#town-app [data-key=store] small').innerText(),'0分 · 0L');
      const computerMap=await p.locator('#town-app').evaluate(mapStyle);
      await click('#town-app [data-key=books]');
      await p.waitForSelector('#scene.visit');
      assert.equal(await p.evaluate(()=>game.stop),'books');
      await click('.controls [data-key=cockpit]');
      for(const key of await p.evaluate(()=>stops.map(s=>s[0]))) {
        await p.evaluate(k=>{game.stop=k;render();},key);
        await click('.controls [data-act=go]');
        assert.equal(await p.locator('.controls [data-key=map]').count(),0);
        assert.deepEqual(await p.locator('#scene').boundingBox(),box);
        await click('.controls [data-key=cockpit]');
        await p.waitForSelector('#scene.cockpit');
      }
      await click('.navigator');
      await p.waitForSelector('#scene.map');
      assert.equal(await p.locator('#scene [data-key=store] small').innerText(),'10分 · 1L');
      assert.deepEqual(await p.locator('#scene').evaluate(mapStyle),computerMap);
      await click('#scene [data-key=store]');
      await p.waitForSelector('#scene.store');
      assert.deepEqual(errors,[]);
      console.log(process.argv[3],width,'passed');
      await p.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
