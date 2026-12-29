// Run with Playwright and Chrome: node tests/room-swipes.cjs http://127.0.0.1:5050/van
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');

async function check() {
  const browser = process.argv[3] === 'webkit' ? await webkit.launch() : await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:1100,height:800}});
    await page.goto(process.argv[2] || 'http://127.0.0.1:5050/van');
    // Enter using the keyboard so no pointer movement is needed after load.
    for (const action of ['start','new','create']) await page.locator('[data-act='+action+']').first().press('Enter');
    await page.waitForSelector('#night',{state:'hidden'});
    await page.evaluate(() => {
      window.swipeStats = {moves:0, turns:0};
      document.addEventListener('mousemove', () => swipeStats.moves++);
      new MutationObserver(records => swipeStats.turns += records.length)
        .observe(scene,{attributes:true,attributeFilter:['class']});
    });
    const box = await page.locator('#scene').boundingBox();
    const initialMoves = await page.evaluate(() => swipeStats.moves);
    for (const room of ['window','cockpit','bedroom']) {
      await page.mouse.wheel(-18,0);
      await page.waitForTimeout(350);
      assert.equal(await page.evaluate(()=>current),room);
    }
    assert.equal(await page.evaluate(()=>swipeStats.moves),initialMoves);
    await page.evaluate(()=>{ swipeStats.turns=0; });
    await page.mouse.move(box.x + box.width*.72, box.y + box.height*.79);
    const moves = await page.evaluate(() => swipeStats.moves);
    const expected = ['window','cockpit','bedroom','cockpit','window','bedroom'];
    for (const [step,room] of expected.entries()) {
      const dir = step < 3 ? -1 : 1;
      for (const n of [2,9,14,4,1]) await page.mouse.wheel(dir*n,0);
      // The pointer stays parked through all six swipes. Keep momentum
      // arriving right up until the next deliberate horizontal push.
      for (let i=0; i<9; i++) {
        await page.mouse.wheel(dir,0);
        await page.waitForTimeout(16);
      }
      assert.deepEqual(await page.evaluate(() => ({...swipeStats,room:current})),
        {moves,turns:step+1,room});
    }
    await page.waitForTimeout(300);
    // A single long swipe with changes in speed and direction.
    for (const dx of [-8,-45,-4,12,25,-14,2,41,-11,-30,30,12,-50]) {
      await page.mouse.wheel(dx,0);
      await page.waitForTimeout(60);
    }
    assert.deepEqual(await page.evaluate(() => ({...swipeStats,room:current})),
      {moves,turns:7,room:'window'});
    // The cursor can be parked in the margin while using a trackpad.
    await page.mouse.move(4, 40);
    for (const room of ['cockpit','bedroom','window']) {
      await page.waitForTimeout(250);
      for (let i=0;i<4;i++) await page.mouse.wheel(-2,2);
      await page.waitForTimeout(80);
      assert.equal(await page.evaluate(()=>current),room);
      assert.deepEqual(await page.locator('#scene').boundingBox(),box);
    }
    // Replay closely spaced strokes with deterministic event timestamps.
    // Checking the actual sequence catches skipped rooms as well as missed swipes.
    const sequences = await page.evaluate(() => {
      let time = performance.now() + 500;
      const results = [];
      for (const deltas of [[2,10,18,6,2,1], [1,1,2], [3,12,22,7,4,2,1,1,1,1,1,1,1,1]]) {
        for (const direction of [1,-1,1,-1,1,-1,1,-1,1,1,1,-1,-1,-1]) {
          for (const value of deltas) {
            const wheel = new WheelEvent('wheel', {
              clientX:550, clientY:380, deltaX:-direction*value, bubbles:true, cancelable:true
            });
            Object.defineProperty(wheel,'timeStamp',{value:time});
            document.elementFromPoint(550,380).dispatchEvent(wheel);
            time += 16;
          }
          time += 70;
          results.push(current);
        }
        time += 400;
      }
      for (const direction of [1,-1,1,-1,1,1,1,-1,-1,-1]) {
        for (const value of [1,2,3,4,10,19,9,4,2,1,1,1,1,1,1,1,1]) {
          const wheel = new WheelEvent('wheel', {deltaX:-direction*value, bubbles:true, cancelable:true});
          Object.defineProperty(wheel,'timeStamp',{value:time});
          document.elementFromPoint(550,380).dispatchEvent(wheel);
          time += 16;
        }
        time += 10;
        results.push(current);
      }
      return results;
    });
    const cycle = ['cockpit','window','cockpit','window','cockpit','window','cockpit','window',
      'cockpit','bedroom','window','bedroom','cockpit','window'];
    assert.deepEqual(sequences, [...cycle,...cycle,...cycle,...cycle.slice(4)]);
  } finally {
    await browser.close();
  }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
