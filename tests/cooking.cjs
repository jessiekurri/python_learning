// node tests/cooking.cjs URL [webkit|chrome]
const {webkit,chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=process.argv[3]==='webkit'?await webkit.launch():await chromium.launch({channel:'chrome'});
  try {
    for(const width of [320,768,1100]) {
      const mobile=width===320;
      const p=await browser.newPage({viewport:{width,height:800},isMobile:mobile,hasTouch:mobile});
      p.setDefaultTimeout(2800);
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto(process.argv[2]);
      await p.evaluate(()=>{
        game=freshGame();
        game.tutorial=null;
        current='bedroom';render();
      });
      const box=await p.locator('#scene').boundingBox();
      await p.evaluate(()=>{
        for(const k in game.stock) game.stock[k]=8;
        current='window';render();
      });
      const click=(act,key)=> {
        const sel='#scene [data-act='+act+']'+(key===undefined?'':'[data-key="'+key+'"]');
        return mobile?p.tap(sel):p.click(sel);
      };
      const state=()=>p.evaluate(()=>game);
      await click('add','mango');await click('add','mango');
      assert.equal((await state()).stock.mango,8);
      await click('make');
      assert.equal((await state()).made,-1);
      await click('trash');
      assert.equal((await state()).stock.mango,6);
      await click('fridge');
      await p.waitForTimeout(450);
      await click('add','ice');await click('add','mango');await click('make');
      assert.equal((await state()).made,1);
      await click('plate',0);await click('plate',0);await click('plate',2);
      assert.deepEqual((await state()).plates,[null,null,1]);
      await p.evaluate(()=>{
        game.open=true;game.nextArrival=game.time+100;
        game.plates=[0,0,1];game.made=3;
        game.queue=[[12,13],[0,1],[0,0]].map((items,guest)=>({items,left:[...items],guest,initial:18,patience:18}));
        render();
      });
      assert.deepEqual(await p.locator('#scene').boundingBox(),box);
      assert.equal(await p.locator('#scene [data-act=serve]').count(),3);
      assert.ok(await p.evaluate(()=>[...scene.querySelectorAll('.plating button,.guest strong')].every(el=>{
        const r=el.getBoundingClientRect(),f=scene.getBoundingClientRect();
        return r.left>=f.left && r.right<=f.right && r.top>=f.top && r.bottom<=f.bottom;
      })));
      const before=await state();
      await click('serve',0);
      assert.equal(await p.locator('footer').innerText(),'料理不对');
      await click('serve',1);
      const partial=await state();
      assert.deepEqual(partial.plates,[null,0,1]);
      assert.equal(partial.cash,before.cash);
      assert.equal(partial.time,before.time);
      assert.deepEqual(partial.queue[1].left,[1]);
      assert.deepEqual(await p.evaluate(()=>loadGame().queue[1].left),[1]);
      await click('serve',1);
      const done=await state();
      assert.equal(done.cash,before.cash+23);
      assert.equal(done.time,before.time+6);
      assert.equal(done.served,1);
      assert.equal(done.queue.length,2);
      assert.equal(done.made,3);
      assert.equal(await p.evaluate(()=>hintedOrder().guest),0);
      assert.deepEqual(await p.evaluate(()=>{
        serveOrder(1);
        return [game.cash,game.time,game.served];
      }),[done.cash,done.time,1]);
      await p.evaluate(()=>{
        game.queue[0].patience=2;game.nextArrival=game.time+2;
        // Give the new arrival enough patience to survive the nine remaining minutes.
        const random=Math.random;
        Math.random=()=>.5;
        try { game.plates=[0,0,null];serveOrder(2);serveOrder(2); }
        finally { Math.random=random; }
      });
      const after=await state();
      assert.equal(after.time,done.time+11);
      assert.equal(after.reviews.filter(r=>r.bad).length,1);
      assert.equal(after.queue[0].patience,after.queue[0].initial-9);
      const checks=await p.evaluate(()=>{
        const results=[];
        for (const [i,[,,price,needs,minutes]] of recipes.entries()) {
          game=freshGame();
          game.tutorial=null;
          for (const k in game.stock) game.stock[k]=5;
          const q={guest:1,items:[i,i],left:[i,i],initial:18,patience:18};
          game.queue.push(q);
          for (let j=0;j<2;j++) {
            for(const k of [...needs].reverse()) act('add',k);
            act('make');act('make');
            if (game.made!==i) throw Error('Wrong recipe '+i);
            act('plate',j);
          }
          serveOrder(1);
          if (game.time!==480 || game.cash!==30) throw Error('Early payment');
          game=loadAfterSave();
          serveOrder(1);
          results.push(game.time===480+minutes*2 && game.cash===30+price*2 &&
            needs.every(k=>game.stock[k]===3) && game.served===1);
        }
        function loadAfterSave(){saveGame();return loadGame();}
        game=freshGame();
        game.plates=[0,1,2];game.made=3;
        act('plate',1);act('trash');act('plate',1);
        results.push(game.plates.join(',')==='0,3,2' && game.made===null);
        game=freshGame();
        game.order='ready';game.queue=[{guest:0,dish:1}];
        game=loadAfterSave();
        results.push(game.made===1 && game.queue[0].left[0]===1);
        game=freshGame();game.tutorial=null;
        for(const k in game.stock) game.stock[k]=12;
        act('open');arrive();arrive();arrive();
        results.push(game.queue.length===3 && new Set(game.queue.map(q=>q.guest)).size===3);
        const patience=game.queue[0].patience;
        for(let i=0;i<10;i++) advanceOrderTime(0,true);
        results.push(game.queue[0].patience===patience-1 && game.time===480);
        game.open=false;
        game.queue.forEach((q,i)=>q.patience=1+i*5);
        advanceOrderTime(1);
        results.push(game.queue.length===0 && game.time===496 && game.reviews.length===3);
        return results;
      });
      assert.ok(checks.every(Boolean));
      assert.deepEqual(errors,[]);
      console.log(process.argv[3],width,'passed');
      await p.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
