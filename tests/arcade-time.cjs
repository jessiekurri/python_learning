// Run against a served van.html to exercise the same-origin desktop frame.
const { chromium }=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    const p=await browser.newPage({reducedMotion:'reduce'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(5000);
    await p.goto(process.argv[2]);
    await p.evaluate(()=>{
      game=freshGame(); current='bedroom'; render();openComputer();
    });
    await p.click('#os-games');
    const frame=p.frameLocator('#computer-screen iframe');
    const time=()=>p.evaluate(()=>game.time);
    const label=frame.locator('#play-time');
    await frame.locator('[data-game=mole]').click();
    await frame.locator('#start').click();
    await p.waitForTimeout(1300);
    assert.equal(await time(),420);
    assert.match(await label.innerText(),/还需 30 秒/);
    await frame.locator('#board').click();
    await frame.locator('#pause').click();
    const paused=await label.innerText();
    await p.waitForTimeout(1200);
    assert.equal(await label.innerText(),paused);
    await frame.locator('#start').click();
    for(let i=0;i<35;i++){
      if (await frame.locator('#start').isVisible()) await frame.locator('#start').click();
      await frame.locator('#board').click();
      await p.waitForTimeout(950);
      if(i===23) assert.equal(await time(),420);
    }
    assert.equal(await time(),425);
    await p.click('#os-home');
    assert.equal(await p.evaluate(()=>loadGame().time),425);
    assert.deepEqual(errors,[]);
    console.log('Idle, pause, replay, 30-second debit and exit passed');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
