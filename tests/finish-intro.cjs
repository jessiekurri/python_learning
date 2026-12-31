// Existing room tests start at the bedroom. Play chapter 01 when creating a save.
module.exports=async function finishIntro(frame) {
  await frame.waitForSelector('#scene.cockpit,#scene.bedroom');
  await frame.waitForSelector('#night',{state:'hidden'});
  await frame.evaluate(()=>{
    if(game.bellIntro==null)return;
    scene.querySelector('.turn').click();
    for(let i=0;i<14 && game.bellIntro!=null;i++){
      scene.querySelector('.intro-stage button,.call-bell.intro-target').click();
    }
    if(game.bellIntro!=null)throw Error('Chapter 01 did not finish');
    // These suites exercise free play, as in saves predating the story chapters.
    delete game.story;
    game.stop='store';
    render();
    scene.querySelector('.turn.prev').click();
  });
  await frame.waitForSelector('#scene.bedroom');
};
