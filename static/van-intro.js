// Chapter 01. Only openSlot creates the checkpoint, so existing saves skip it.
const bellIntro=(()=>{
  const lines=[
    ['咪咪','刚刚是什么声音？咦，这个铃之前在这里吗？'],
    ['服务铃','呜……终于停下来了……'],
    ['咪咪','哇啊啊？！铃铛说话了？！'],
    ['服务铃','你刚刚开得也太快了吧！我差点晕过去！'],
    ['咪咪','你是谁啊？'],
    ['服务铃','我叫叮叮，是这辆房车的……呃……我忘了！'],
    ['叮叮','不过这辆房车我还是很熟悉的！要不要我带你四处看看？']
  ];
  function advance(){
    const step=game.bellIntro;
    if(step==='ring') game.bellIntro=1;
    else if(step===0) game.bellIntro='ring';
    else if(step===lines.length-1){
      delete game.bellIntro;
      bellGuide.finish('window');
      bellGuide.learn('ding');
      vanStory.begin();
      saveGame();
      return render('点击叮叮，查看当前任务和已解锁的教程。');
    } else game.bellIntro++;
    saveGame();
    show();
  }
  function show(){
    // Older saves can point into the cut exchange after Dingding's introduction.
    if(current!=='lobby' && game?.bellIntro>=lines.length)game.bellIntro=lines.length-1;
    const step=current==='lobby'?null:game?.bellIntro;
    $('main header').inert=step!=null && step!=='turn';
    scene.toggleAttribute('data-dialogue',step!=null && step!=='turn');
    if(step==null){
      if(current==='lobby')activeHost=null;
      return false;
    }
    const turn=step==='turn', ring=step==='ring';
    scene.querySelectorAll('.outside .bubble, .recipe-strip .bell-prompt').forEach(el=>el.remove());
    if(turn)leaveDialogue();
    scene.querySelector('.intro-target')?.classList.remove('intro-target');
    for(const el of scene.querySelectorAll('button,[tabindex]')){
      if(el.closest('.intro-stage'))continue;
      el.inert=!(turn || ring && el.matches('[data-act=bell]'));
    }
    const footer=$('footer');
    if(turn){
      footer.textContent='';
      const arrow=scene.querySelector('.turn.next');
      const cue=()=>{
        if(!arrow?.isConnected || current!=='bedroom' || game.bellIntro!=='turn')return;
        const sound=document.createElement('div');
        sound.className='intro-chime';
        sound.setAttribute('role','status');
        sound.textContent='叮叮！';
        scene.append(sound);
        arrow.classList.add('intro-target');
        footer.textContent='向左滑动或点击右侧箭头，去营业柜台看看。';
      };
      const schedule=()=>setTimeout(cue,2400);
      if(night.open)night.addEventListener('close',schedule,{once:true});
      else schedule();
      return true;
    }
    if(ring){
      holdDialogue();
      footer.textContent='点击柜台上的服务铃。';
      const bell=scene.querySelector('[data-act=bell]');
      bell.classList.add('intro-target');
      bell.focus({preventScroll:true});
      return true;
    }
    dialogue(lines,step,advance);
    return true;
  }
  // Reserve the blackout for the first meeting. Later rooms continue the same story.
  let openingPlayed=false;
  let activeHost;
  function enterDialogue(host,stage){
    if(host===scene && rooms.includes(current))scene.setAttribute('data-dialogue','');
    if(activeHost===host)return;
    activeHost=host;
    if(document.body.classList.contains('still') || matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    if(openingPlayed || game.bellIntro!==0 || host!==scene){
      stage.animate([{opacity:0},{opacity:1}],{duration:320,easing:'ease-out'});
      return;
    }
    openingPlayed=true;
    const frame=$('main');
    // Ease each direction separately so brightness slows down at black.
    frame.animate([
      {filter:'brightness(1)',easing:'ease-in-out'},
      {filter:'brightness(0)',offset:.42},
      {filter:'brightness(0)',offset:.49,easing:'ease-in-out'},
      {filter:'brightness(1)'}
    ],{duration:1200,id:'story-fade'});
    stage.animate([{opacity:0},{opacity:1}],{delay:504,duration:280,easing:'ease-out',fill:'backwards'});
  }
  // Keep the same panel across lines, actions and scene redraws.
  const stage=document.createElement('div');
  stage.className='intro-stage';
  stage.innerHTML='<div class="intro-line" aria-live="polite"><strong></strong><div></div></div>'+
    '<button class="intro-next" aria-label="继续对话">▾</button>';
  const action=stage.querySelector('button');
  function holdDialogue(){
    if(!stage.isConnected)return;
    stage.classList.add('waiting');
    stage.classList.remove('has-action');
    action.onclick=e=>{e.stopPropagation();fadeDialogue();};
  }
  let fadeOut;
  function fadeDialogue(){
    scene.removeAttribute('data-dialogue');
    if(!stage.isConnected || document.body.classList.contains('still') ||
       matchMedia('(prefers-reduced-motion: reduce)').matches)return leaveDialogue();
    stage.inert=true;
    fadeOut=stage.animate([{opacity:1},{opacity:0}],{duration:240,easing:'ease-out',fill:'forwards'});
    fadeOut.onfinish=leaveDialogue;
  }
  function cancelFade(){
    if(!fadeOut)return;
    fadeOut.onfinish=null;
    fadeOut.cancel();
    fadeOut=null;
    stage.inert=false;
  }
  function leaveDialogue(){
    cancelFade();
    scene.removeAttribute('data-dialogue');
    stage.remove();
    activeHost=null;
  }
  const line=stage.querySelector('.intro-line');
  function setLine(host,speaker,text){
    const name=line.querySelector('strong'), words=line.querySelector('div');
    if(name.textContent===speaker && words.textContent===text)return;
    stage.querySelector('.previous-line')?.remove();
    const opacity=getComputedStyle(line).opacity;
    line.getAnimations().forEach(animation=>animation.cancel());
    if(stage.parentElement===host && !document.body.classList.contains('still') &&
       !matchMedia('(prefers-reduced-motion: reduce)').matches){
      const old=line.cloneNode(true);
      old.className='previous-line';
      old.removeAttribute('aria-live');
      old.setAttribute('aria-hidden','true');
      stage.prepend(old);
      old.animate([{opacity},{opacity:0}],{duration:130,easing:'ease-in',fill:'forwards'})
        .onfinish=()=>old.remove();
      line.animate([{opacity:0},{opacity:1}],{delay:105,duration:175,easing:'ease-out',fill:'backwards'});
    }
    name.textContent=speaker;
    words.textContent=text;
  }
  function dialogue(script,step,next,host=scene){
    cancelFade();
    const [speaker,text]=script[step];
    $('footer').textContent='点击对话继续';
    stage.className='intro-stage'+(stage.parentElement===host && stage.classList.contains('above')?' above':'');
    setLine(host,speaker,text);
    if(stage.parentElement!==host)host.append(stage);

    if(host===scene && current!=='store'){
      const target=scene.querySelector('.story-focus[data-act]');
      if(target){
        const bounds=scene.getBoundingClientRect();
        stage.classList.toggle('above',target.getBoundingClientRect().bottom>bounds.top+bounds.height*0.64);
      }
    }
    enterDialogue(host,stage);
    action.onclick=event=>{event.stopPropagation();next();};
    action.focus({preventScroll:true});
    return true;
  }
  function changeScene(){
    if(!activeHost)return;
    // Crossfade the outgoing line independently of the incoming room.
    if(stage.parentElement===scene && !document.body.classList.contains('still') &&
       !matchMedia('(prefers-reduced-motion: reduce)').matches){
      const outgoing=stage.cloneNode(true);
      outgoing.inert=true;
      outgoing.setAttribute('aria-hidden','true');
      outgoing.className='story-outgoing';
      outgoing.querySelector('button').remove();
      scene.append(outgoing);
      outgoing.animate([{opacity:getComputedStyle(stage).opacity},{opacity:0}],
        {duration:210,easing:'ease-out',fill:'forwards'}).onfinish=()=>outgoing.remove();
    }
    leaveDialogue();
  }
  function enter(){
    if(current==='lobby')leaveDialogue();
    if(current==='lobby')openingPlayed=false;
    if(current==='window' && (game.bellIntro==='turn' || game.bellIntro===-1)){
      game.bellIntro=0;
      bellGuide.learn('room');
      saveGame();
    }
    return show();
  }
  return {enter,advance,dialogue,leaveDialogue,holdDialogue,fadeDialogue,changeScene};
})();
