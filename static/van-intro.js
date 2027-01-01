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
  // Keep the same panel across lines, actions and scene redraws.
  const stage=document.createElement('div');
  stage.className='intro-stage';
  stage.innerHTML='<div class="intro-line" aria-live="polite"><strong></strong><div></div></div>'+
    '<button class="intro-next" aria-label="继续对话">▾</button>';
  const action=stage.querySelector('button');
  function holdDialogue(){
    scene.removeAttribute('data-dialogue');
    if(!stage.isConnected)return;
    stage.classList.add('waiting');
    stage.classList.remove('has-action');
    action.onclick=e=>{e.stopPropagation();leaveDialogue();};
  }
  function leaveDialogue(){
    scene.removeAttribute('data-dialogue');
    stage.remove();
    activeHost=null;
  }
  function dialogue(script,step,next,host=scene){
    const [speaker,text]=script[step];
    $('footer').textContent='点击对话继续';
    stage.className='intro-stage';
    stage.querySelector('strong').textContent=speaker;
    stage.querySelector('.intro-line div').textContent=text;
    if(stage.parentElement!==host)host.append(stage);
    if(activeHost)activeHost=host;
    enterDialogue(host,stage);
    action.onclick=event=>{event.stopPropagation();next();};
    action.focus({preventScroll:true});
    return true;
  }
  function enter(){
    if(current==='lobby')leaveDialogue();
    if(current!==fadedRoom)fadedRoom=null;
    if(current==='window' && (game.bellIntro==='turn' || game.bellIntro===-1)){
      game.bellIntro=0;
      bellGuide.learn('room');
      saveGame();
    }
    return show();
  }
  return {enter,advance,dialogue,leaveDialogue,holdDialogue};
})();
