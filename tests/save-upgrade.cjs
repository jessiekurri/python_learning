// node tests/save-upgrade.cjs URL
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    for(const mode of ['easy','normal']){
      const page=await browser.newPage();
      await page.goto(process.argv[2]+'#'+mode);
      await page.evaluate(()=>{
        const check=(ok,msg)=>{if(!ok) throw Error(msg)};
        for(const slot of slots){
          const original=freshGame(entryMode);
          original.name='Mimi '+slot;
          original.plan=Array.from({length:39},()=>original.plan[0]);
          original.visitCounts={2:39};
          original.arrivals={2:Array(39).fill(610)};
          original.stock.milk=7;original.stock.mango=1;
          original.cash=slot===1?30:319;
          const key=slot===5?'mimi.van.5':saveKey(slot);
          localStorage.setItem(key,JSON.stringify(original));
          activeSlot=slot;
          game=loadGame(slot);
          const [min,max]=shifts[entryMode].firstDay;
          check(game.plan.length>=min && game.plan.length<=max,'old plan');
          check(game.name===original.name && game.cash===(slot===1?200:319) && game.stock.milk===7,'progress');
          const next=visitCount(game,2);
          check(next<=shifts[entryMode].count[1] && arrivalTimes(game,2,next).length===next,'sleep preview');
          check(saveGame() && JSON.stringify(loadGame())===JSON.stringify(game),'repeat load');
          const balance=game.cash;
          game.open=true;game.time=600;game.cursor=1;
          game.queue=[{guest:1,items:[0,1],left:[1],patience:12,initial:18}];
          game.plates=[1,null,null];
          saveGame();game=loadGame();
          check(game.queue[0].left.length===1 && guestCard(game.queue[0]).includes('$13 '),'pending order');
          serveOrder(1);
          check(game.cash===balance+13,'payment');
          current='store';game.open=false;
          for(const k of ['egg','mango','banana','peach']) act('buy',k);
          act('checkout');
          check(game.cash===balance+1 && game.stock.egg===6 && game.stock.mango===4 &&
            game.stock.banana===4 && game.stock.peach===3,'new packs');
        }
      });
      console.log(mode,'5 slots passed');
    }
  } finally {await browser.close();}
})();
