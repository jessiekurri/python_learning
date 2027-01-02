const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try {
  for(const width of [1068,320]){
   const mobile=width===320;
   const p=await browser.newPage({viewport:{width,height:740},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
   p.setDefaultTimeout(3500);
   const errors=[];
   p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
   await p.goto(process.argv[2]);
   const click=s=>mobile?p.tap(s):p.click(s);
   const box=()=>p.locator('#scene').boundingBox();
   const shot=async name=>{if(process.env.PREVIEW)await p.screenshot({path:'/tmp/'+name+width+'.png'})};
   await p.evaluate(()=>{game=freshGame();game.stop='garage';current='bedroom';render()});
   const frame=await box();
   assert.deepEqual(await p.evaluate(()=>[1,25,26,51,76,99].map(d=>forecast(game,d).season.name)),['春','春','夏','秋','冬','冬']);
   if(!mobile){
     await p.hover('.storage-closet');
     assert.equal(await p.locator('.closet-body').evaluate(el=>getComputedStyle(el).filter),'brightness(1.17)');
     assert.equal(await p.locator('.storage-closet').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
     assert.equal(await p.locator('.room-storage .drawers').evaluate(el=>getComputedStyle(el).filter),'none');
     await shot('closet-hover');
   }
   for(const act of ['closet','drawers','bedside']){
     await click('[data-act='+act+']');
     await click('#bag form button');
   }
   for(const weather of ['sun','cloud','rain','storm','snow']){
     const skies=await p.evaluate(weather=>{
       game.forecast[game.day]=weather;
       current='window';
       night.showModal();
       const samples=[shift().close-1,shift().close,timing.dusk-1,timing.dusk].map(time=>{
         game.time=time;
         render();
         return [getComputedStyle(night.querySelector('.skylight')).backgroundImage,
                 getComputedStyle(scene.querySelector('.outside')).backgroundImage];
       });
       night.close();
       game.forecast[game.day]='sun';
       return samples;
     },weather);
     assert.notEqual(skies[0][0],skies[1][0]);
     assert.equal(skies[1][0],skies[2][0]);
     assert.notEqual(skies[2][0],skies[3][0]);
     assert.deepEqual(skies[1][0].match(/rgb\([^)]+\)/g),skies[1][1].match(/rgb\([^)]+\)/g).slice(0,2));
   }
   for(const sky of ['cloud','rain','storm','sun']){
     for(const room of ['bedroom','cockpit','window','visit']){
       await p.evaluate(({sky,room})=>{
         game.forecast[1]=sky;
         game.time=sky==='storm'?timing.dusk:420;
         game.stop='market';
         current=room;
         render();
       },{sky,room});
       assert.deepEqual(await box(),frame);
       for(const target of ['#scene','#night']){
         const visible=await p.locator(target).evaluate(root=>{
           const pane=root.querySelector('.scenery,.windshield,.outside,.skylight,.town-fair');
           const clouds=pane.querySelector('.sky-clouds');
           if(!clouds)return 0;
           if(clouds!==pane.firstElementChild || getComputedStyle(clouds).pointerEvents!=='none')throw Error('cloud layering');
           return [...pane.querySelectorAll('.sky-clouds i')].filter(i=>getComputedStyle(i).display!=='none').length;
         });
         assert.equal(visible,sky==='sun'?0:sky==='cloud'?4:7);
       }
       if(sky!=='sun')await shot(room+sky);
     }
     if(sky==='rain'){
       await p.evaluate(()=>night.showModal());
       await shot('rainroof');
       await p.evaluate(()=>night.close());
     }
   }
   await p.evaluate(()=>{game.stop='garage'});
   for(const room of ['window','bedroom','cockpit']){
     const skies=new Set();
     for(const period of ['day','sunset','night']){
       const [size,diameter,height,sky]=await p.evaluate(({room,period})=>{
         current=room;
         game.time={day:420,sunset:timing.dusk-1,night:timing.dusk}[period];
         render();
         const pane=scene.querySelector('.outside,.scenery,.windshield');
         const disc=pane.querySelector('.sky-disc');
         const style=getComputedStyle(disc||pane,disc?null:'::before');
         return [parseFloat(style.width),parseFloat(style.height),pane.clientHeight,getComputedStyle(pane).background];
       },{room,period});
       skies.add(sky);
       assert.deepEqual(await box(),frame);
       assert.ok(Math.abs(size-diameter)<1 && Math.abs(diameter-height*.24)<1);
       await shot(room+period);
     }
     assert.equal(skies.size,3);
   }
   await p.evaluate(()=>{game.time=420;current='bedroom';render()});
   await click('#forecast');
   assert.equal(await p.locator('.forecast-days b').count(),3);
   await click('#bag form button');
   await p.evaluate(()=>{current='visit';render()});
   assert.deepEqual(await box(),frame);
   await shot('garage');
   await p.evaluate(()=>game.cash=1);
   await click('[data-act=interior-shop]');
   await click('[data-decor-buy=moon]');
   assert.ok(await p.isVisible('.showroom-view .nest-moon'));
   assert.equal(await p.innerText('.decor-bill button'),'余额不足');
   assert.ok(await p.isDisabled('.decor-bill button'));
   await click('#bag form button');
   await p.evaluate(()=>game.cash=200);
   const before=await p.evaluate(()=>JSON.stringify([game.cash,game.interior]));
   await click('[data-act=interior-shop]');
   await click('[data-decor-buy=mint]');
   for(const room of ['window','cockpit','bedroom']){
     await click('[data-tour='+room+']');
     assert.ok(await p.isVisible('.showroom-view .preview-content.'+room));
     await shot('trial'+room);
   }
   await click('[data-decor-buy=peach]');
   assert.ok(await p.isVisible('.showroom-view .nest-peach'));
   assert.equal(await p.evaluate(()=>JSON.stringify([game.cash,game.interior])),before);
   await click('#bag form button');
   assert.equal(await p.evaluate(()=>JSON.stringify([game.cash,game.interior])),before);
   await click('[data-act=interior-shop]');
   await shot('shop');
   for(const id of ['mint','moon','bear']){
     await click('[data-decor-buy='+id+']');await click('.decor-bill button');
     assert.ok(await p.isDisabled('.decor-bill button'));
   }
   await click('#bag form button');
   await p.evaluate(()=>{game.forecast[1]='rain';current='window';render()});
   await click('[data-act=bell]');await click('[data-guide=interior]');
   await click('[data-apply=mint]');
   await click('[data-category=nest]');await click('[data-apply=moon]');
   await click('[data-category=piece]');await click('[data-apply=bear]');
   await shot('interior');
   const view=await p.locator('.room-preview').boundingBox();
   assert.ok(Math.abs(view.x+view.width/2-width/2)<6);
   const bear=p.locator('.room-preview .decor-bear');
   const pos=await bear.boundingBox();
   await p.mouse.move(pos.x+pos.width/2,pos.y+pos.height/2);
   await p.mouse.down();await p.mouse.move(pos.x+35,pos.y-15,{steps:5});await p.mouse.up();
   assert.ok(await p.evaluate(()=>game.interior.items.bear.x>58));
   for(const room of ['cockpit','window','bedroom']){
     await click('[data-room='+room+']');
     assert.ok(await p.isVisible('.preview-content.'+room));
   }
   await click('#bell-guide form button');
   await p.waitForTimeout(100);
   assert.deepEqual(await p.evaluate(()=>{game=loadGame();return [game.cash,game.time,game.interior.nest,game.forecast[1],game.interior.items.bear.x>58]}),[143,420,'moon','rain',true]);
   for(const room of ['bedroom','window','cockpit']){
     await p.evaluate(r=>{current=r;render()},room);
     assert.deepEqual(await box(),frame);
     assert.equal(await p.locator('#scene .precipitation').count(),1);
     assert.equal(await p.locator('#scene').evaluate(e=>e.style.getPropertyValue('--decor-wall')),'#dff3df');
     await shot(room);
   }
   assert.deepEqual(await p.evaluate(()=>{game.day=76;game.forecast[76]='snow';game.time=1170;render();return [document.body.dataset.sky,document.body.classList.contains('evening'),document.querySelectorAll('#night .precipitation').length]}),['snow',true,1]);
   assert.deepEqual(errors,[]);
   console.log(width,'interior passed');
   await p.close();
  }
 }finally{await browser.close()}
})();
