// node tests/desktop.cjs URL [webkit|chrome]
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=process.argv[3]==='webkit'?await webkit.launch():await chromium.launch({channel:'chrome'});
  try {
    for(const width of [320,1100]) {
      const mobile=width===320;
      let p=await browser.newPage({viewport:{width,height:800},isMobile:mobile,hasTouch:mobile});
      const page=p;
      p.setDefaultTimeout(4500);
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      const click=s=>mobile?p.tap(s):p.click(s);
      await p.goto(process.argv[2]);
      for(const action of ['start','new','create']) await click('[data-act='+action+']');
      await click('#slot-name button');
      if (mobile) p=await require('./landscape.cjs')(page);
      else await require('./finish-intro.cjs')(p);
      await p.waitForSelector('#night',{state:'hidden'});
      const box=await p.locator('#scene').boundingBox();
      await click('.computer');
      await click('.os-bar [aria-label="关闭电脑"]');
      await p.waitForSelector('#computer-screen',{state:'hidden'});
      await click('.computer');
      await click('#os-settings');
      await p.waitForTimeout(350);
      const picker=p.locator('#wallpapers');
      const before=await picker.boundingBox();
      const handle=await p.locator('#wall-handle').boundingBox();
      await page.mouse.move(handle.x+44,handle.y+12);
      await page.mouse.down();
      await page.mouse.move(0,0,{steps:4});
      await page.mouse.up();
      assert.ok((await picker.boundingBox()).y<before.y);
      await page.mouse.move(handle.x+44,(await picker.boundingBox()).y+14);
      await page.mouse.down();
      await page.mouse.move(width,800,{steps:5});
      await page.mouse.up();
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
      await picker.waitFor({state:'hidden'});
      assert.equal(await p.evaluate(()=>loadGame().wallpaper),'berry');
      await click('#os-reviews');
      await p.waitForSelector('#opinions');
      await p.waitForTimeout(340);
      const bounds=selector=>p.locator(selector).boundingBox();
      const screen=await bounds('#computer-screen'), outer=await bounds('main:visible');
      assert.ok(screen.width<outer.width && screen.height<outer.height);
      const app=()=>bounds('#app-window');
      const drag=async(selector,dx,dy)=>{
        const r=await bounds(selector);
        const x=r.x+r.width*.75,y=r.y+r.height*.65;
        await page.mouse.move(x,y);
        await page.mouse.down();
        await page.mouse.move(x+dx,y+dy,{steps:4});
        await page.mouse.up();
      };
      const initial=await app();
      await drag('#app-bar',-8,10);
      const moved=await app();
      assert.ok(moved.x<initial.x && moved.y>initial.y);
      await drag('[data-resize=xy]',-12,-12);
      const resized=await app();
      assert.ok(resized.width<moved.width && resized.height<moved.height);
      await click('#app-size');
      await p.locator('#app-window').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));
      assert.ok((await app()).width>initial.width);
      await click('#app-size');
      await p.locator('#app-window').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));
      assert.deepEqual(await app(),resized);
      await p.evaluate(async()=>{
        const toggle=document.querySelector('#app-size');
        toggle.click();
        await new Promise(resolve=>setTimeout(resolve,80));
        toggle.click();
      });
      await p.waitForTimeout(330);
      assert.deepEqual(await app(),resized);
      await click('#app-close');
      await p.locator('#app-window').waitFor({state:'hidden'});
      await click('#os-games');
      await p.waitForSelector('#computer-screen iframe');
      await click('#app-close');
      await p.locator('#app-window').waitFor({state:'hidden'});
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
      await click('#app-close');
      await p.locator('#app-window').waitFor({state:'hidden'});
      await p.waitForSelector('#os-apps');
      await click('#os-map');
      assert.ok(await p.isVisible('#town-app #camper .truck'));
      assert.equal(await p.locator('#town-app .pin').count(),8);
      const mapStyle = el=>['.truck','.pin button','.lake','.map-weather'].map(selector=>{
        const node=el.querySelector(selector), css=getComputedStyle(node);
        return [node.innerHTML.replace(/\d+ \/ 100 L.*$/,'油量').replace(/\d+分 · \d+L/,'旅行时间与油量'),css.background,css.color];
      });
      assert.equal(await p.locator('#town-app [data-key=store] small').innerText(),'0分 · 0L');
      assert.equal(await p.locator('#town-app .sky-disc').count(),0);
      const computerMap=await p.locator('#town-app').evaluate(mapStyle);
      await click('#town-app [data-key=books]');
      await click('.confirm-trip');
      await p.waitForSelector('#scene.visit');
      assert.equal(await p.evaluate(()=>game.stop),'books');
      assert.deepEqual(await bounds('#scene'),box);
      const read=await bounds('.bookshop [data-act=visit]');
      assert.ok(read.x>=box.x && read.y>=box.y && read.x+read.width<=box.x+box.width && read.y+read.height<=box.y+box.height);
      const afterReading=await p.evaluate(()=>game.time+timing.costs.books);
      await click('.bookshop [data-act=visit]');
      await click('[data-act=activity][data-key=books]');
      assert.equal(await p.evaluate(()=>game.time),afterReading);
      await click('header [data-key=cockpit]');
      for(const key of await p.evaluate(()=>stops.map(s=>s[0]))) {
        await p.evaluate(k=>{game.stop=k;render();},key);
        await click('header [data-act=go]');
        assert.equal(await p.locator('.controls [data-key=map]').count(),0);
        assert.deepEqual(await p.locator('#scene').boundingBox(),box);
        await click('header [data-key=cockpit]');
        await p.waitForSelector('#scene.cockpit');
      }
      // The navigation overlay must not resize or recolor the SVGs behind it.
      const cockpitArt=()=>p.locator('#scene .paw, #scene .windshield svg, #scene .navigator svg').evaluateAll(nodes=>
        nodes.map(node=>{
          const {x,y,width,height}=node.getBoundingClientRect();
          return [x,y,width,height,getComputedStyle(node).filter];
        }));
      const beforeMap=await cockpitArt();
      assert.equal(beforeMap.length,4);
      await click('.navigator');
      await p.waitForSelector('#scene.map');
      assert.deepEqual(await cockpitArt(),beforeMap);
      assert.equal(await p.locator('#destination').innerText(),'去集市');
      assert.match(await p.locator('main:visible footer').innerText(),/点地图外关闭/);
      await click('main:visible footer');
      assert.equal(await p.locator('.onboard-map .sky-disc').count(),0);
      await click('.onboard-map .lake');
      assert.equal(await p.evaluate(()=>current),'map');
      const edge=await p.locator('#scene').boundingBox();
      await (mobile ? page.touchscreen.tap(edge.x+6,edge.y+80) : page.mouse.click(edge.x+6,edge.y+80));
      await p.waitForSelector('#scene.cockpit');
      assert.deepEqual(await bounds('#scene'),box);
      assert.deepEqual(await cockpitArt(),beforeMap);
      await click('.navigator');
      assert.equal(await p.locator('#scene [data-key=store] small').innerText(),'10分 · 1L');
      assert.deepEqual(await p.locator('#scene').evaluate(mapStyle),computerMap);
      await click('#scene [data-key=store]');
      await click('.confirm-trip');
      await p.waitForSelector('#scene.store');
      assert.deepEqual(errors,[]);
      console.log(process.argv[3],width,'passed');
      await page.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
