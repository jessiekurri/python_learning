// Keep the start screen ready without mixing its styles with the camper.
(() => {
  const host = document.querySelector('#home-host');
  const root = host.attachShadow({mode:'open'});
  root.append(document.querySelector('#home-template').content.cloneNode(true));
  const camper = document.querySelector('main');
  const home = camper.querySelector('header a');
  const camperTitle = document.title;
  function switchView(start) {
    if (!start && entryMode!==modeFromURL()) {
      entryMode=modeFromURL();
      activeSlot=lastSlot();
      game=loadGame();
      current='lobby';
      render();
    }
    camper.hidden = start;
    host.hidden = !start;
    if (start) document.dispatchEvent(new Event('shopexit'));
    document.title = start ? 'Mimi’s Shop | Start' : camperTitle;
    window.scrollTo(0,0);
    if (!document.body.classList.contains('still') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      (start ? host : camper).animate([{opacity:.35},{opacity:1}],{duration:260});
    }
  }
  function navigate(event, link, start) {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
    try { history.pushState({start},'',link.href); } catch { return; }
    event.preventDefault();
    switchView(start);
  }
  home.addEventListener('click',event=>navigate(event,home,true));
  for (const link of root.querySelectorAll('nav a:not(.view-shop)')) {
    link.addEventListener('click',event=>navigate(event,link,false));
  }
  window.addEventListener('popstate',event=>{
    if (event.state?.start) document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());
    if (event.state?.start && current !== 'lobby') {
      saveGame();
      current='lobby';
      render();
    }
    switchView(Boolean(event.state?.start));
  });
})();
