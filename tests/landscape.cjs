// Follow the same session from a portrait phone to a physically rotated one.
const assert=require('node:assert/strict');
module.exports=async function landscape(page) {
  await page.waitForSelector('#phone-game');
  const game=await page.locator('#phone-game').elementHandle().then(el=>el.contentFrame());
  await game.waitForSelector('#scene.bedroom');
  await game.waitForSelector('#night',{state:'hidden'});
  const box=()=>page.locator('#phone-game').boundingBox();
  const {width,height}=page.viewportSize();
  const rotated=await box();
  assert.ok(rotated.width<=width+1 && rotated.height<=height+1);
  assert.ok(Math.abs(rotated.width/rotated.height-680/1080)<.01);
  await game.tap('.computer');
  await game.waitForSelector('#computer-screen[open]');
  await game.tap('.os-bar [aria-label="关闭电脑"]');
  await game.waitForSelector('#computer-screen',{state:'hidden'});
  await page.setViewportSize({width:height,height:width});
  await page.waitForFunction(()=>document.querySelector('#phone-game').getBoundingClientRect().width>innerHeight);
  const horizontal=await box();
  assert.ok(Math.abs(horizontal.width-rotated.height)<1 && Math.abs(horizontal.height-rotated.width)<1);
  return game;
};
