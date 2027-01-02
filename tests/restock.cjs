const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({channel:'chrome'});
  try {
    for(const width of [320,1068]){
      const p=await b.newPage({viewport:{width,height:740},hasTouch:width===320,isMobile:width===320});
      await p.goto(process.argv[2]);
      await p.evaluate(()=>{
        game=freshGame();
        current='bedroom';render();
        game.stock=emptyStock();game.stock.milk=1;
        game.demand={...emptyStock(),milk:5,peach:4,beans:2};
      });
      const box=await p.locator('#scene').boundingBox();
      await p.evaluate(()=>{current='store';render()});
      const click=sel=>p.locator(sel).click({timeout:2500});
      const hasFlight=()=>p.evaluate(()=>!!scene.querySelector('.flying-ingredient'));
      await click('[data-act=buy][data-key=milk]');
      assert.ok(await hasFlight());
      assert.deepEqual(await p.evaluate(()=>{
        const plan=game.plan;
        try {
          return [9,10,11,12,13,15,18].map(n=>{
            game.plan=Array(n);
            return stockPlan().match(/今日备货 · (.+?) 位顾客/)[1];
          });
        } finally { game.plan=plan; }
      }),['9','10','约 10','约 10','约 15','约 15','约 20']);
      assert.match(await p.evaluate(()=>stockPlan()),/约点 2 次/);
      await click('[data-act=restock]');
      assert.ok(await hasFlight());
      for(let i=0;i<3;i++){
        if(i) await click('[data-act=aisle][data-key="'+i+'"]');
        await p.waitForTimeout(320);
        assert.deepEqual(await p.locator('#scene').boundingBox(),box);
        for(const button of await p.locator('#scene button').all()){
          const r=await button.boundingBox();
          assert.ok(r.x>=box.x-1 && r.y>=box.y-1 && r.x+r.width<=box.x+box.width+1 && r.y+r.height<=box.y+box.height+1,JSON.stringify(r));
        }
        await click('[data-act=restock]');
        assert.deepEqual(await p.evaluate(()=>[loadGame().basket,game.cash,game.time,basketCost()]),[{milk:1,peach:2,beans:1},200,420,11]);
      }
      assert.ok(!await hasFlight());
      await click('[data-act=basket]');
      await click('[data-act=checkout]');
      assert.deepEqual(await p.evaluate(()=>[game.cash,game.time,game.stock.milk,game.stock.peach,game.stock.beans]),[189,430,5,6,6]);
      await p.evaluate(()=>{
        game.demand={...emptyStock(),peach:7,banana:3};
        game.stock=emptyStock(); game.stock.peach=2;
        game.basket={peach:1}; render();
      });
      assert.equal(await p.evaluate(()=>suggestedPacks('peach')),0);
      await click('[data-act=restock]');
      await click('[data-act=restock]');
      assert.deepEqual(await p.evaluate(()=>game.basket),{peach:2,banana:2});
      console.log(width,'restock passed');
    }
  }finally{await b.close()}
})();
