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
      assert.deepEqual(await p.evaluate(()=>recipes.map(d=>d[2])),
        [7,6,4,8,7,5,6,6,5,5,5,4,8,7,3,3,5,7]);
      assert.deepEqual(await p.evaluate(()=>['peach','banana','mango','egg'].map(k=>
        [ingredients[k][2],packSize(k)])),[[3,3],[2,4],[4,3],[3,6]]);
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
      await click('add','mango');
      await click('make');
      assert.equal(await p.innerText('footer'),'再放点什么吧？');
      assert.deepEqual((await state()).tray,['mango']);
      assert.equal((await state()).made,null);
      await click('add','mango');
      assert.equal((await state()).stock.mango,8);
      await click('make');
      assert.equal((await state()).made,-1);
      await click('trash');
      assert.equal((await state()).stock.mango,6);
      await click('fridge');
      await p.waitForTimeout(450);
      await click('add','ice');await click('add','mango');await click('make');
      assert.equal((await state()).made,null);await click('crush');await p.waitForFunction(()=>game.made===1);
      assert.equal((await state()).made,1);
      await click('plate',0);await click('plate',0);await click('plate',2);
      assert.deepEqual((await state()).plates,[null,null,1]);
      await p.evaluate(()=>{
        game.open=true;game.time=600;game.plan=[];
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
      assert.equal(done.cash,before.cash+13);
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
        game.queue[0].patience=2;
        game.plan=[{guest:3,items:[2],at:game.time+2,initial:18}];
        game.plates=[0,0,null];serveOrder(2);serveOrder(2);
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
          const startingCash=game.cash;
          const q={guest:1,items:[i,i],left:[i,i],initial:18,patience:18};
          game.queue.push(q);
          for (let j=0;j<2;j++) {
            for(const k of [...needs].reverse()) act('add',k);
            act(needsCrusher(needs)?'crush':'make');act('make');
            if (game.made!==i) throw Error('Wrong recipe '+i);
            act('plate',j);
          }
          serveOrder(1);
          if (game.time!==420 || game.cash!==startingCash) throw Error('Early payment');
          game=loadAfterSave();
          serveOrder(1);
          results.push(game.time===420+minutes*2 && game.cash===startingCash+price*2 &&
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
        game.plan=[0,1,2].map(guest=>({guest,items:[0],at:600+5*guest,initial:18}));
        act('open');advanceTime(10);
        results.push(game.queue.length===3 && new Set(game.queue.map(q=>q.guest)).size===3);
        const patience=game.queue[0].patience;
        for(let i=0;i<10;i++) expireGuests(1);
        results.push(game.queue[0].patience===patience-1 && game.time===610);
        game.open=false;
        game.queue.forEach((q,i)=>q.patience=1+i*5);
        advanceTime(1);
        results.push(game.queue.length===0 && game.time===626 && game.reviews.length===3);
        return results;
      });
      assert.ok(checks.every(Boolean));
      await p.evaluate(()=>{
        game=freshGame(); game.open=true; game.time=600;
        game.plan=[600,600,780].map((at,guest)=>({guest,at,items:[1],initial:18}));
        game.cursor=2;
        game.queue=game.plan.slice(0,2).map(q=>({...q,left:[1],patience:18}));
        game.made=1; game.plates=[0,null,null]; current='window'; render();
      });
      await click('serve',0);
      assert.deepEqual(await p.evaluate(()=>[game.time===600+recipes[1][4],game.cursor,game.queue[0].guest]),[true,2,1]);
      await p.evaluate(()=>{game.made=1;});
      await click('serve',1);
      assert.deepEqual(await p.evaluate(()=>[game.time,game.queue[0].guest,game.queue[0].patience,
        loadGame().time,document.querySelector('main').inert]),[780,2,18,780,false]);
      await p.evaluate(()=>{game.made=1;});
      await click('serve',2);
      await p.waitForFunction(()=>!document.querySelector('main').inert);
      assert.deepEqual(await p.evaluate(()=>[game.cash,game.time,game.open,game.made,
        game.plates,document.body.classList.contains('afternoon'),loadGame().time]),
        [218,960,false,null,[0,null,null],true,960]);
      await p.evaluate(()=>{
        game.time=660;game.open=true;game.cursor=2;
        game.queue=[];current='window';render();
      });
      assert.equal(await p.locator('[data-act=wait]').count(),0);
      assert.deepEqual(await p.evaluate(()=>[game.time,game.queue.length,loadGame().time]),[780,1,780]);
      assert.deepEqual(errors,[]);
      console.log(process.argv[3],width,'passed');
      await p.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
