// Give the entire game one landscape viewport. The browser maps taps and
// drags through the frame transform, including dialogs and the computer.
const phoneGame = (() => {
  let frame, fullscreen, locked, loading;
  const targetOrigin=location.protocol==='file:'?'*':location.origin;
  const mobile = matchMedia('(pointer: coarse) and (max-width: 600px), (pointer: coarse) and (max-height: 600px)');
  function fit() {
    if (!frame) return;
    const width = document.documentElement.clientWidth, height = window.innerHeight;
    const scale = Math.min(Math.max(width,height)/1080, Math.min(width,height)/680);
    frame.style.transform = 'translate(-50%,-50%) rotate('+(width<height?90:0)+'deg) scale('+scale+')';
  }
  async function orient(active) {
    const orientation = screen.orientation;
    if (!orientation?.lock) return;
    try {
      if (!document.fullscreenElement && document.fullscreenEnabled) {
        await document.documentElement.requestFullscreen();
        fullscreen = true;
      }
      if (frame !== active) return;
      await orientation.lock('landscape');
      if (frame===active) locked=true;
      else orientation.unlock();
    } catch { /* The rotated frame also works without an orientation lock. */ }
    finally {
      if (!frame && fullscreen && document.fullscreenElement) document.exitFullscreen().catch(()=>{});
    }
  }
  function leave() {
    if (!frame) return;
    clearTimeout(loading);
    frame.remove();
    frame=null;
    document.documentElement.classList.remove('phone-game');
    document.querySelector('body > main').inert=false;
    window.removeEventListener('resize',fit);
    if (locked) screen.orientation.unlock();
    if (fullscreen && document.fullscreenElement) document.exitFullscreen().catch(()=>{});
    locked=fullscreen=false;
    activeSlot=lastSlot();
    game=loadGame();
    render();
  }
  window.addEventListener('popstate',leave);
  window.addEventListener('message',event=>{
    if (!frame || event.source!==frame.contentWindow) return;
    if (event.data==='camper-exit') leave();
    if (event.data==='camper-ready') {
      clearTimeout(loading);
      frame.style.visibility='visible';
    }
  });
  function enter(slot,creating,name) {
    if (window!==window.top || !mobile.matches) return false;
    if (frame) return true;
    const url=new URL(location.href);
    url.searchParams.set('camper','landscape');
    frame=document.createElement('iframe');
    frame.id='phone-game';
    frame.style.visibility='hidden';
    frame.title='Mimi 甜品房车';
    frame.src=url.href;
    frame.addEventListener('load',event=>{
      if (frame===event.target) frame.contentWindow.postMessage({type:'camper-play',slot,creating,name},targetOrigin);
    },{once:true});
    loading=setTimeout(()=>{
      leave();
      modal('游戏未能加载','请检查网络连接后重试。');
    },12000);
    document.querySelector('body > main').inert=true;
    document.documentElement.classList.add('phone-game');
    document.body.append(frame);
    fit();
    window.addEventListener('resize',fit);
    orient(frame);
    return true;
  }
  if (window!==window.top && new URLSearchParams(location.search).get('camper')==='landscape') {
    window.addEventListener('message',event=>{
      if (event.source!==parent || (location.protocol!=='file:' && event.origin!==location.origin) || event.data?.type!=='camper-play' || current!=='lobby') return;
      const {slot,creating,name}=event.data;
      document.body.style.background='transparent';
      openSlot(slot,creating,name);
      parent.postMessage('camper-ready',targetOrigin);
      document.addEventListener('shopexit',()=>parent.postMessage('camper-exit',targetOrigin),{once:true});
    });
  }
  return {enter};
})();
