// node tests/van-story.cjs URL
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  for(const mobile of [false,true]){
   const p=await browser.newPage({viewport:{width:mobile?390:1068,height:760},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
   p.setDefaultTimeout(3500);
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(process.argv[2]+(mobile?'#normal':''));
   await p.evaluate(()=>openSlot(1,true,'第一天'));
   const f=mobile?await (await p.waitForSelector('#phone-game')).contentFrame():p;
   await f.waitForSelector('#scene.bedroom');
   const click=sel=>f.locator(sel).first().evaluate(el=>{
     if(el.disabled || el.closest('[inert]'))throw Error('Blocked: '+el.outerHTML.slice(0,100));
     el.click();
   });
   const act=id=>click('[data-act="'+id+'"]');
   const blocked=async (wrong,target,hint)=>{
     const result=await f.evaluate(([wrong,target])=>{
       const before=JSON.stringify([current,aisle,game]);
       if(wrong==='swipe')turnView(80);
       else document.querySelector(wrong).click();
       const shakes=sel=>document.querySelector(sel).getAnimations().some(a=>a.id==='tutorial-nudge');
       return [before===JSON.stringify([current,aisle,game]),shakes('footer'),shakes(target),document.querySelector('footer').textContent];
     },[wrong,target]);
     assert.deepEqual(result.slice(0,3),[true,true,true],wrong+' → '+target);
     assert.match(result[3],hint);
   };
   const read=async id=>{
     await f.waitForFunction(id=>game.story?.talk?.id===id,id);
     for(let i=0;i<12 && await f.evaluate(id=>game.story.talk?.id===id,id);i++)await click('.intro-stage button');
     assert.ok(await f.evaluate(id=>game.story.read.includes(id),id),id);
   };
   await blocked('.bed','.bed',/^现在还不能睡觉哦$/);
   await blocked('[data-act=computer]','.turn.next',/营业柜台/);
   await click('#scene .turn');
   for(let i=0;i<12 && await f.evaluate(()=>game.bellIntro!=null);i++)await click('.intro-stage button,.call-bell.intro-target');
   const direct=async selector=>{
     const target=f.locator(selector+'.story-focus').first();
     await f.waitForSelector('.intro-stage.has-action');
     const panel=await f.locator('.intro-stage').elementHandle();
     const position=await target.evaluate(el=>{
       const r=el.getBoundingClientRect();
       const edge=document.querySelector('.intro-next').getBoundingClientRect().top;
       return {x:r.width/2,y:(Math.min(edge,r.bottom)-r.top)/2};
     });
     assert.ok(position.y>0,selector);
     if(mobile){
       const frame=await p.locator('#phone-game').boundingBox();
       const [x,y]=await target.evaluate((el,pos)=>{
         const r=el.getBoundingClientRect();
         return [(r.left+pos.x)/innerWidth,(r.top+pos.y)/innerHeight];
       },position);
       await p.touchscreen.tap(frame.x+(1-y)*frame.width,frame.y+x*frame.height);
     }else await target.click({position});
     assert.ok(await panel.evaluate(el=>el.isConnected),'dialogue panel was removed by '+selector);
   };
   if(mobile){
     await click('.intro-next');
     await click('.intro-next');
     await direct('[data-act=bag]');
   }else{
     await read('status');
     await blocked('.turn.next','[data-act=bag]',/背包/);
     await act('bag');
   }
   await click('#bag form button');
   await read('goal');
   assert.ok(await f.locator('.turn.next').isVisible());
   assert.equal(await f.locator('.turn.prev:visible,.plating button:visible').count(),0);
   await blocked('swipe','.turn.next',/驾驶区/);
   await click('#scene .turn.next');
   if(!mobile){
     await p.emulateMedia({reducedMotion:'no-preference'});
     await click('.intro-next');
     await click('.intro-next');
     await direct('.navigator');
     assert.ok(await f.evaluate(()=>game.story.talk?.id==='map' &&
       !document.querySelector('main').getAnimations().some(a=>a.id==='story-fade')));
     await f.waitForSelector('.story-outgoing',{state:'detached'});
   }else{
     await read('cockpit');
     await blocked('#destination','.navigator',/导航/);
     assert.equal(await f.evaluate(()=>game.stop),'repair');
     await click('.navigator');
   }
   await read('map');
   await blocked('[data-act=drive][data-key=bank]','[data-act=drive][data-key=store]',/超市/);
   assert.equal(await f.locator('#bag[open]').count(),0);
   await click('#scene [data-act=drive][data-key=store]');
   await click('.confirm-trip');
   const bell=f.locator('[data-act=restock]');
   const checkShelf=async()=>{
     const layout=await f.evaluate(()=>{
       const bounds=scene.getBoundingClientRect();
       return [...scene.querySelectorAll('.market button')].every(el=>{
         const r=el.getBoundingClientRect();
         return r.top>=bounds.top && r.bottom<bounds.top+bounds.height*.75 && r.left>=bounds.left && r.right<=bounds.right;
       });
     });
     assert.ok(layout,'shelf controls outside the shopping area');
   };
   await checkShelf();
   const marketPanel=await f.locator('.intro-stage').elementHandle();
   if(mobile)await direct('[data-act=buy][data-key=milk]');else{
     await read('store');
     if(!mobile)await p.emulateMedia({reducedMotion:'no-preference'});
     assert.equal(await bell.isVisible(),false);
     await blocked('[data-act=buy][data-key=ice]','[data-act=buy][data-key=milk]',/牛奶/);
     await click('[data-act=buy][data-key=milk]');
   }
   if(mobile)await direct('[data-act=aisle][data-key="1"]');else{
     await read('fruit');
     await blocked('#destination','[data-act=aisle][data-key="1"]',/水果/);
     await click('[data-act=aisle][data-key="1"]');
   }
   assert.ok(await marketPanel.evaluate(el=>el.isConnected));
   await blocked('[data-act=basket]','[data-act=buy][data-key=berry]',/草莓/);
   await click('[data-act=buy][data-key=berry]');
   await f.waitForFunction(()=>game.story.talk?.id==='offer');
   if(!mobile){
     await p.reload();
     await p.evaluate(()=>openSlot(1,false));
     assert.equal(await p.evaluate(()=>aisle),1);
   }
   assert.equal(await bell.isVisible(),false);
   if(!mobile){
     await click('.intro-stage button');
     assert.ok(await f.evaluate(()=>scene.querySelector('.intro-line').getAnimations().length>0 &&
       scene.querySelectorAll('.previous-line').length===1));
   }
   await read('offer');
   assert.ok(await bell.isVisible());
   if(!mobile)assert.ok(await bell.locator('.bell-model').evaluate(el=>el.getAnimations().length>0));
   await f.waitForFunction(()=>game.story.talk?.id==='assist');
   await checkShelf();
   await f.locator('.previous-line').waitFor({state:'detached',timeout:1000});
   if(process.env.PREVIEW){
     await p.waitForTimeout(320);
     await p.screenshot({path:'/tmp/shop-stage-'+mobile+'.png'});
   }
   if(mobile)await read('assist');
   const before=await f.evaluate(()=>({cash:game.cash,basket:game.basket}));
   if(mobile)await act('restock');else await direct('[data-act=restock]');
   await f.waitForFunction(()=>game.story.talk?.id==='basket');
   assert.match(await f.locator('.intro-line').innerText(),/咦？这么快就拿齐啦？/);
   await read('basket');
   assert.ok(await f.evaluate(({cash,basket})=>game.cash===cash &&
     Object.entries(basket).every(([k,n])=>game.basket[k]>=n) &&
     Object.keys(game.demand).every(k=>suggestedPacks(k,game.demand[k])===0),before));
   if(!mobile)await p.emulateMedia({reducedMotion:'reduce'});
   await act('basket');
   await act('checkout');
   await read('paid');
   await blocked('swipe','#destination',/回房车/);
   await click('#destination');
   await click('#scene .turn.prev');
   if(mobile)await direct('.fridge-toggle');else{
     await read('fridge');
     await blocked('.turn.prev','.icebox .door',/冰箱/);
     await click('.fridge-toggle');
   }
   await read('cook');
   await blocked('[data-act=open]','[data-act=add][data-key=milk]',/草莓奶昔/);
   if(!mobile){
     await click('[data-act=add][data-key=berry]');
     await click('[data-act=add][data-key=berry]');
     await act('make');
     await click('.intro-next');
     await click('.intro-next');
     const trash=f.locator('[data-act=trash]');
     const rect=await trash.boundingBox();
     await p.mouse.click(rect.x+rect.width/2,rect.y+rect.height/2);
     assert.ok(await f.evaluate(()=>game.made===-1 && !game.story.talk));
     await f.waitForSelector('.intro-stage',{state:'detached'});
     await blocked('.turn.prev','[data-act=trash]',/垃圾桶/);
     await act('trash');
   }
   await click('[data-act=add][data-key=milk]');
   await click(mobile?'[data-act=add][data-key=ice]':'[data-act=add][data-key=berry]');
   await act('make');
   await read('made');
   await read('prepare');
   await click('#bag form button');
   assert.deepEqual(await f.evaluate(()=>game.plan[0].items),[mobile?2:0]);
   await act('open');
   assert.match(await f.locator('#scene .intro-line').innerText(),mobile?/牛奶冰淇淋/:/草莓奶昔/);
   assert.ok(await f.evaluate(()=>{
     const guest=game.queue[0],elapsed=guest.waitSeconds;
     realSecond();
     return guest.waitSeconds===elapsed;
   }));
   if(mobile){
     await click('.intro-next');
     await click('.intro-next');
     await direct('[data-act=serve]');
   }else{
     await read('customer');
     if(await f.evaluate(()=>game.story.talk?.id==='group'))await read('group');
     await blocked('.turn.prev','[data-act=serve]',/交付/);
     await act('serve');
   }
   assert.notEqual(await f.evaluate(()=>game.story.talk?.id),'earned');
   if(await f.evaluate(()=>game.story.talk?.id==='group'))await read('group');
   await click('#scene .turn.prev');
   assert.ok(await f.evaluate(()=>game.open && !game.story.talk && !game.story.read.includes('bedroom')));
   await blocked('.bed','.bed',/^现在还不能睡觉哦$/);
   assert.equal(await f.locator('#rest-picker[open]').count(),0);
   await click('#scene .turn.next');
   await f.evaluate(()=>{
     if(game.story.talk)throw Error('unexpected dialogue');
     if(game.mode==='easy'){
       game.plan.length=game.cursor;
       game.queue=[];
       fillEmptyCounter();
     }else advanceTime(shift().close-game.time);
     render();
   });
   assert.ok(await f.evaluate(()=>!game.open && !game.story.talk && game.time>=shift().close));
   await click('#scene .turn.prev');
   if(mobile){
     await click('.intro-next');
     assert.ok(await f.locator('.bed > span').isVisible());
     assert.equal(await f.locator('.computer > span:visible').count(),0);
     assert.ok(await f.evaluate(()=>{
       const bed=scene.querySelector('.bed').getBoundingClientRect();
       const panel=scene.querySelector('.intro-next').getBoundingClientRect();
       const hit=y=>document.elementFromPoint(bed.x+bed.width/2,y);
       return bed.top<panel.top && bed.bottom>panel.top &&
         hit(panel.top-5).closest('.bed') && hit(panel.top+5).matches('.intro-next');
     }));
     await direct('.bed');
   }else{
     await read('bedroom');
     await blocked('.turn.next','.bed',/睡觉/);
     await act('rest');
   }
   await read('clock');
   await f.evaluate(()=>previewRest(lastWake()));
   await act('sleep');
   await f.waitForSelector('#night[open] .intro-next');
   assert.equal(await f.locator('#rest-picker[open]').count(),0);
   assert.match(await f.locator('#night .intro-line').innerText(),/什么时候才能回家/);
   assert.equal(await f.evaluate(()=>game.day),1);
   await read('evening');
   await f.waitForFunction(()=>game.day===2);
   assert.ok(await f.evaluate(()=>game.story.complete));
   await click('#scene .turn.next');
   await f.evaluate(()=>{game.bell.seen=game.bell.seen.filter(id=>id!=='cold')});
   await act('bell');
   assert.equal(await f.locator('[data-guide=tasks]').innerText(),'任务一览');
   await click('[data-guide=lessons]');
   assert.match(await f.locator('#bell-guide article').textContent(),/查看库存/);
   await f.evaluate(()=>document.querySelector('#bell-guide').close());
   await click('#scene .turn.next');
   assert.equal(await f.evaluate(()=>current),'cockpit');
   assert.deepEqual(errors,[]);
   console.log('tutorial passed',mobile);
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
