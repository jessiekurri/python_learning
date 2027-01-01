// Chapter 01. Only openSlot creates the checkpoint, so existing saves skip it.
const bellIntro=(()=>{
  const lines=[
    ['咪咪','刚刚是什么声音？咦，这个铃之前在这里吗？'],
    ['服务铃','呜……终于停下来了……'],
    ['咪咪','哇啊啊？！铃铛说话了？！','表示惊讶'],
    ['服务铃','你刚刚开得也太快了吧！我差点晕过去！'],
    ['咪咪','你是谁啊？','询问身份'],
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
    scene.querySelector('.intro-stage')?.remove();
    scene.querySelector('.intro-target')?.classList.remove('intro-target');
    for(const el of scene.querySelectorAll('button,[tabindex]')){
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
      footer.textContent='点击柜台上的服务铃。';
      const bell=scene.querySelector('[data-act=bell]');
      bell.classList.add('intro-target');
      bell.focus({preventScroll:true});
      return true;
    }
    dialogue(lines,step,advance);
    return true;
  }
  // Only the first dialogue in each room needs a scene transition.
  let fadedRoom;
  let activeHost;
  function enterDialogue(host,stage){
    if(host===scene && rooms.includes(current))scene.setAttribute('data-dialogue','');
    if(activeHost===host)return;
    activeHost=host;
    if(document.body.classList.contains('still') || matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    if(fadedRoom===current || host!==scene){
      stage.animate([{opacity:0},{opacity:1}],{duration:320,easing:'ease-out'});
      return;
    }
    fadedRoom=current;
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
  function leaveDialogue(){
    scene.removeAttribute('data-dialogue');
    queueMicrotask(()=>{if(!document.querySelector('.intro-stage'))activeHost=null;});
  }
  function dialogue(script,step,next,host=scene){
    const footer=$('footer');
    host.querySelector('.intro-stage')?.remove();
    // Keep the previous speaker visible until the player chooses Mimi’s reply.
    const choice=script[step+1]?.[2];
    const [speaker,text]=script[step]||[];
    footer.textContent=choice?'选择咪咪的回应':'点击对话继续';
    const stage=document.createElement('div');
    stage.className='intro-stage';
    stage.innerHTML=(speaker?'<div class="intro-line" aria-live="polite"><strong>'+speaker+'</strong><div>'+text+'</div></div>':'')+
      (choice?'<button class="intro-choice">'+choice+'</button>':'<button class="intro-next" aria-label="继续对话">▾</button>');
    host.append(stage);
    enterDialogue(host,stage);
    const action=stage.querySelector('button');
    action.onclick=event=>{event.stopPropagation();next();};
    action.focus({preventScroll:true});
    return true;
  }
  function enter(){
    if(current!==fadedRoom)fadedRoom=null;
    if(current==='window' && (game.bellIntro==='turn' || game.bellIntro===-1)){
      game.bellIntro=0;
      bellGuide.learn('room');
      saveGame();
    }
    return show();
  }
  return {enter,advance,dialogue,leaveDialogue};
})();
