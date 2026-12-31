// Run with Playwright: node tests/room-swipes.cjs URL [webkit|chrome|touch]
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');

async function check() {
  const touch = process.argv[3] === 'touch';
  const browser = process.argv[3] === 'webkit' ? await webkit.launch() : await chromium.launch({channel:'chrome'});
  try {
    for (const width of touch ? [320,375] : [768,1100]) {
      let p = await browser.newPage({viewport:{width,height:800},hasTouch:touch,isMobile:touch});
      const page=p;
      const errors = [];
      p.on('pageerror', e=>errors.push(e.message));
      p.setDefaultTimeout(4500);
      await p.goto(process.argv[2]);
      const click = selector=>touch ? p.tap(selector) : p.click(selector);
      for (const action of ['start','new','create']) await click('[data-act='+action+']');
      await click('#slot-name button');
      if (touch) p=await require('./landscape.cjs')(page);
      else await require('./finish-intro.cjs')(p);
      await p.waitForSelector('#night',{state:'hidden'});
      const box = await p.locator('#scene').boundingBox();
      await p.evaluate(()=>{
        window.stats = {turns:0,moves:0};
        document.addEventListener('mousemove',()=>stats.moves++);
        new MutationObserver(list=>stats.turns+=list.length)
          .observe(scene,{attributes:true,attributeFilter:['class']});
      });
      const cd = touch && await page.context().newCDPSession(page);
      const x = touch ? 400 : width*.55, y = box.y+box.height*.45;
      if (!touch) await page.mouse.move(x,y);
      const moves = await p.evaluate(()=>stats.moves);
      let turns = 0, previous = 'bedroom';
      if (!touch) {
        // Replay rapid trackpad pulses, including a second push during inertia.
        const results = await p.evaluate(async ({x,y})=>{
          const wait = ms=>new Promise(resolve=>setTimeout(resolve,ms));
          const trace = [];
          const steady = [12,12,12,12,12];
          const coast = [12,12,12,9,6];
          const cases = [
            [32,steady,steady], [48,steady,[11,13,12,11,12]], [80,steady,steady],
            [8,coast,coast], [16,coast,coast],
            ...[8,16,32,60].map(gap=>[gap,[4,14,31,24,13,8,5,3],[2,6,17,22,13,6,2,1]])
          ];
          for (const [gap,first,second] of cases) {
            for (const dir of [1,-1]) {
              const pulse = async values=>{
                for (const n of values) {
                  const event = new WheelEvent('wheel',{clientX:x,clientY:y,deltaX:n*dir,
                    deltaY:0.5,bubbles:true,cancelable:true});
                  scene.dispatchEvent(event);
                  await wait(8);
                }
              };
              await wait(220);
              await pulse(first);
              trace.push(current);
              if (gap>8) await wait(gap-8);
              await pulse(second);
              if (current !== 'window') throw Error('Second turn without pause at '+gap+'ms');
              await wait(230);
              await pulse(second);
              trace.push(current);
            }
          }
          // A light knock or an uneven slow drag should stop in the middle.
          const send = async values=>{
            for (const deltaX of values) {
              scene.dispatchEvent(new WheelEvent('wheel',{clientX:x,clientY:y,deltaX,
                bubbles:true,cancelable:true}));
              await wait(10);
            }
          };
          for (const [first,tail] of [
            [[12,8,4,1],[9,1]], [[4,4,4],[4,4,4,3,2]],
            [[9,6,3,2],[3,5,4,2,1]]
          ]) {
            await wait(220);
            await send(first);
            await wait(36);
            await send(tail);
            trace.push(current);
            await wait(220);
            await send([-12,-8,-3,-1]);
            trace.push(current);
          }
          // The fingers rest while the trackpad still emits small wheel deltas.
          for (const dir of [1,-1]) {
            await wait(220);
            await send([12,9,5,3].map(n=>n*dir));
            await send(Array(30).fill(0).map((_,i)=>dir*(i<8?2:1)));
            trace.push(current);
            await send([1,4,12,7,2].map(n=>n*dir));
            trace.push(current);
          }
          // Same timing, with a train of inertial samples that used to renew the lock.
          for (const next of [1,-1]) {
            await wait(220);
            await send([16,11,8]);
            await send(Array(22).fill(5));
            if (current !== 'window') throw Error('Momentum turned twice');
            await send([14*next,9*next]);
            if (current !== (next===1?'cockpit':'bedroom')) throw Error('Missed turn '+next);
            if (next===1) {
              await wait(220);
              await send([-18,-12]);
              await send(Array(200).fill(-4));
              if (current !== 'window') throw Error('Long coast turned twice');
              await send([-15,-9]);
              if (current !== 'bedroom') throw Error('Locked after long coast');
            }
          }
          // Smooth gradual acceleration after coasting must still turn.
          for (const dir of [1,-1]) {
            await wait(220);
            await send([12,9,5,3,2,1].map(n=>n*dir));
            await send(Array(24).fill(dir));
            if (current !== 'window') throw Error('Tail turned twice');
            await send([2,2.6,3.5,4.6,6.1,8,10.5,14].map(n=>n*dir));
            if (current !== (dir===1?'cockpit':'bedroom')) throw Error('Missed gradual swipe '+dir);
          }
          // Quantized wobble, single spikes, and frame stalls must never double-turn.
          for (const dir of [1,-1]) {
            await wait(220);
            await send([12,9,5,3].map(n=>n*dir));
            await send(Array(22).fill(0).map((_,i)=>dir*[2,1,2,1,3,2,1,4,3,5,3,2,1,2,1,3,1,1,9,1,2,1][i]));
            if (current !== 'window') throw Error('Wobble or spike turned twice '+dir);
            await wait(220);
            await send([4,18,32].map(n=>n*dir));
            await wait(70);
            await send([22,18,15,13,11,9,7,5,4,3,2,1].map(n=>n*dir));
            if (current !== (dir===1?'cockpit':'bedroom')) throw Error('Stall turned twice '+dir);
          }
          // Immediate deliberate reversal works; tiny lift recoil is ignored.
          await wait(220);
          await send([14,10,6]);
          if (current !== 'window') throw Error('Initial turn failed');
          await send([-1,-2]);
          if (current !== 'window') throw Error('Lift recoil reversed room');
          await send([-14]);
          if (current !== 'bedroom') throw Error('Immediate reversal blocked');
          return trace;
        },{x,y});
        assert.deepEqual(results,Array(9).fill(['window','cockpit','window','bedroom']).flat()
          .concat(Array(3).fill(['window','bedroom']).flat(),['window','cockpit','window','bedroom']));
        turns+=results.length+16;
        assert.equal(await p.evaluate(()=>stats.turns),turns);
        await p.waitForTimeout(220);
      }
      for (let round=0;round<3;round++) {
        for (const [dir,room] of [[-1,'bedroom'],[1,'window'],[1,'cockpit'],[1,'cockpit'],[-1,'window'],[-1,'bedroom']]) {
          if (touch) {
            for (const n of [0,5,22,60,20,null]) {
              await cd.send('Input.dispatchTouchEvent',{
                type:n===null?'touchEnd':n?'touchMove':'touchStart',
                touchPoints:n===null?[]:[{x:x-dir*n,y,id:1}]
              });
            }
          } else {
            for (const n of [1,4,15,9,3,1]) await page.mouse.wheel(dir*n,0);
          }
          await p.waitForTimeout(240);
          if (previous!==room) turns++;
          previous=room;
          assert.equal(await p.evaluate(()=>current),room);
          assert.equal(await p.evaluate(()=>stats.turns),turns);
          assert.deepEqual(await p.locator('#scene').boundingBox(),box);
          assert.equal(await p.locator('#scene .turn').count(),room==='window'?2:1);
        }
      }
      if (!touch) {
        assert.equal(await p.evaluate(()=>stats.moves),moves);
        // Restart after a clear pause, with the pointer parked.
        for (let round=0;round<3;round++) {
          for (const dir of [1,-1]) {
            await p.waitForTimeout(220);
            for (const n of [6,17,25,13,7,3,1]) await page.mouse.wheel(dir*n,0);
            assert.equal(await p.evaluate(()=>current),'window');
            // Reverse, then oscillate with uneven speed within each stroke.
            // Every leg must stay within the same pair of rooms.
            for (const sign of [-1,1,-1,1]) {
              await p.waitForTimeout(220);
              for (const n of [8,21,6,15,3,9,4,1]) await page.mouse.wheel(sign*dir*n,0);
              assert.equal(await p.evaluate(()=>current),sign===1?'window':dir===1?'bedroom':'cockpit');
              turns++;
            }
            await p.waitForTimeout(240);
            for (const n of [1,5,14,8,3,1]) await page.mouse.wheel(dir*n,0);
            assert.equal(await p.evaluate(()=>current),dir===1?'cockpit':'bedroom');
            turns+=2;
          }
        }
        assert.equal(await p.evaluate(()=>stats.moves),moves);
        assert.equal(await p.evaluate(()=>stats.turns),turns);
        await p.waitForTimeout(220);
        for (let i=0;i<4;i++) {
          await page.mouse.wheel(14,0);
          await p.waitForTimeout(220);
          await page.mouse.wheel(-14,0);
          await p.waitForTimeout(220);
          assert.equal(await p.evaluate(()=>current),'bedroom');
        }
        assert.equal(await p.evaluate(()=>stats.turns),turns+8);
        await p.waitForTimeout(160);
        for (let i=0;i<35;i++) await page.mouse.wheel(9,0);
        await p.waitForTimeout(350);
        assert.equal(await p.evaluate(()=>current),'window');
        await click('#scene .next');
      } else {
        for(let i=0;i<3;i++) {
          if (i===2) await p.waitForTimeout(240);
          for(const n of [0,35,null]) await cd.send('Input.dispatchTouchEvent',{
            type:n===null?'touchEnd':n?'touchMove':'touchStart',
            touchPoints:n===null?[]:[{x:x-n,y,id:1}]
          });
          assert.equal(await p.evaluate(()=>current),i===2?'cockpit':'window');
        }
        // Immediate opposite-direction touch swipe returns without waiting.
        for(const n of [0,35,null]) await cd.send('Input.dispatchTouchEvent',{
          type:n===null?'touchEnd':n?'touchMove':'touchStart',
          touchPoints:n===null?[]:[{x:x+n,y,id:1}]
        });
        assert.equal(await p.evaluate(()=>current),'window');
      }
      if (touch) {
        await p.waitForTimeout(240);
        await p.locator('#scene .next').evaluate(button=>button.click());
      }
      await click('#scene .navigator');
      await p.waitForSelector('#scene.map');
      const edge=await p.locator('#scene').boundingBox();
      await (touch ? page.touchscreen.tap(edge.x+6,edge.y+80) : page.mouse.click(edge.x+6,edge.y+80));
      await p.waitForSelector('#scene.cockpit');
      for (const room of ['window','bedroom']) {
        await p.locator('#scene .prev').evaluate(button=>button.click());
        await p.waitForSelector('#scene.'+room);
      }
      await click('.computer');
      await click('#os-map');
      await p.waitForSelector('#computer-screen[open] #town-app');
      assert.equal(await p.evaluate(()=>current),'bedroom');
      assert.deepEqual(errors,[]);
      console.log(process.argv[3],width,'passed');
      await page.close();
    }
  } finally {await browser.close();}
}
check().catch(e=>{console.error(e);process.exitCode=1;});
