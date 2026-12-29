(() => {
  const $ = id => document.getElementById(id);
  const board = $('board');
  const directions = {ArrowUp:[0,-1], ArrowDown:[0,1], ArrowLeft:[-1,0], ArrowRight:[1,0]};
  const instructions = {
    snake: 'Swipe or use the arrow keys to turn. Avoid the edges and your tail.',
    mole: 'Tap a mole or press its number (1–9). Each mole counts once.',
    bird: 'Tap or press Space to flap. Pass between the pipes without touching them.'
  };
  let ctx, game, state, score, best, last, elapsed, snake, dir, turn, food;
  let mole, delay, hit, y, speed, pipes;
  const random = n => Math.floor(Math.random() * n);

  function surface(canvas) {
    canvas.width = canvas.height = 840;
    ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
  }
  function box(x, y, w, h, color, radius = 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,radius);
    ctx.fill();
  }
  function oval(x, y, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,0,0,Math.PI * 2);
    ctx.fill();
  }
  function eyes(x,y,gap,r) {
    for (const dx of [-gap,gap]) {
      oval(x+dx,y,r,r*1.2,'#27203f');
      oval(x+dx-0.3*r,y-0.4*r,r/3,r/3,'white');
    }
  }
  function drawSnake() {
    box(0,0,420,420,'#e6f1c0');
    for(let i=0;i<225;i+=2) box(i%15*28,Math.floor(i/15)*28,28,28,'#d9eab0');
    const [x,z] = food.map(v=>v*28+14);
    oval(x,z+1,10,11,'#ed455b');
    for(const dx of [-5,0,5]) oval(x+dx,z-8,4,3,'#30795a');
    for(const dx of [-4,0,4]) oval(x+dx,z+Math.abs(dx)-1,1.1,1.6,'#ffebb4');
    snake.forEach(([a,b],i)=>{
      const cx=a*28+14, cy=b*28+14;
      if(i) {
        const [u,v]=snake[i-1];
        box(Math.min(a,u)*28+4,Math.min(b,v)*28+4,20+28*Math.abs(a-u),20+28*Math.abs(b-v),'#419361',10);
      }
      oval(cx,cy,12,12,i%2?'#56ad64':'#69be65');
    });
    ctx.save();
    ctx.translate(snake[0][0]*28+14,snake[0][1]*28+14);
    ctx.rotate(Math.atan2(dir[1],dir[0]));
    box(-14,-14,28,28,'#258553',10);
    for(const side of [-7,7]) {
      oval(5,side,5,5,'white');
      oval(7,side,2.7,3,'#25204a');
    }
    ctx.restore();
  }
  function drawMoles() {
    box(0,0,420,420,'#f8ce95');
    for(let i=0;i<9;i++) {
      const x=i%3*140+70, z=Math.floor(i/3)*140+86;
      oval(x,z+4,55,25,'#e4a465');
      oval(x,z,52,22,'#643c37');
      if(i===mole) {
        for(const side of [-31,31]) oval(x+side,z-44,12,12,'#94553e');
        box(x-40,z-65,80,78,'#ae6945',38);
        oval(x,z-10,25,18,'#ffdeb0');
        eyes(x,z-31,17,5);
        oval(x,z-18,9,6,'#4f2940');
        for(const side of [-31,31]) oval(x+side,z+6,12,8,'#e9a674');
      }
      ctx.textAlign='center';
      ctx.font='bold 16px system-ui';
      ctx.fillStyle='#754435';
      ctx.fillText(String(i+1),x,z+39);
    }
  }
  const gap=138, birdX=94, radius=14;
  function drawBird() {
    const sky=ctx.createLinearGradient(0,0,0,420);
    sky.addColorStop(0,'#93dafa');sky.addColorStop(1,'#fff0cd');
    box(0,0,420,420,sky);
    oval(330,71,38,38,'#fff6bd');
    for(const [x,z] of [[75,80],[210,150],[372,255]]) {
      box(x-41,z,82,19,'#fffcf5',10);
      oval(x-10,z,18,18,'#fffcf5');oval(x+11,z,12,12,'#fffcf5');
    }
    for(let x=0;x<520;x+=84) oval(x,426,85,60+x%53,'#9acbb7');
    for(const pipe of pipes) {
      const top=pipe.mid-gap/2, bottom=pipe.mid+gap/2;
      for(const [z,h,lip] of [[0,top,top-20],[bottom,420-bottom,bottom]]) {
        box(pipe.x+5,z,48,h,'#524299');
        box(pipe.x+11,z,34,h,'#9485e1');
        box(pipe.x+14,z,6,h,'#c6bafb');
        box(pipe.x,lip,58,20,'#514090',6);
        box(pipe.x+3,lip+3,52,12,'#ad99ee',4);
      }
    }
    ctx.save();ctx.translate(birdX,y);ctx.rotate(Math.max(-.45,Math.min(.65,speed/600)));
    oval(16,2,8,4,'#ed792d');
    oval(0,0,17,16,'#ff9872');oval(2,6,12,9,'#ffe1a8');
    oval(-12,speed<0?-4:5,11,7,'#ed654b');
    oval(8,-4,3,4,'#25204a');oval(9,-6,1,1,'white');
    oval(-4,-17,8,3,'#45996a');
    ctx.restore();
  }
  const popups = [];
  function drawPoints() {
    if (!popups.length) return;
    ctx.save();
    ctx.font = 'bold 21px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#804507';
    ctx.fillStyle = '#ffdc49';
    for (const popup of popups) {
      const progress = popup.age / 0.85;
      ctx.globalAlpha = 1 - progress * progress;
      const top = Math.max(13, popup.y - 34 * progress);
      ctx.strokeText('+1', popup.x, top);
      ctx.fillText('+1', popup.x, top);
    }
    ctx.restore();
  }
  function draw() {
    if(game==='snake') drawSnake();
    if(game==='mole') drawMoles();
    if(game==='bird') drawBird();
    drawPoints();
  }
  // Game coins are independent of the editable checkout wallet.
  const inCamper = document.body.hasAttribute('data-camper');
  const pointsKey = inCamper ? 'mimi.camper.points.v1' : 'jessies-shop.game-points.v2';
  const bestKey = inCamper ? 'mimi.camper.best.' : 'shop.best.';
  const rewardCost = 80;
  const shop = $('points-shop');
  const redemption = $('redeem-dialog');
  const confirmReward = $('redeem-confirm');
  let selectedReward;
  let points = 0;
  let redeemed = [];

  function renderPoints() {
    $('points').textContent = $('shop-points').textContent = points;
    if (redemption.open) renderRedemption();
    if (!shop.open) return;
    const grid = shop.querySelector('.reward-grid');
    const cards = [...grid.children];
    for (const card of cards) {
      const sold = redeemed.includes(card.dataset.reward);
      const button = card.querySelector('button');
      card.classList.toggle('sold', sold);
      button.disabled = sold;
      button.textContent = sold ? 'Sold out' : 'Redeem';
      button.setAttribute('aria-label', sold ? card.querySelector('b').textContent + ' sold out'
        : 'Redeem ' + card.querySelector('b').textContent + ' for ' + rewardCost + ' points');
    }
    const ordered = cards.slice().sort((a,b) =>
      redeemed.indexOf(a.dataset.reward) - redeemed.indexOf(b.dataset.reward));
    if (ordered.some((card,i) => card !== cards[i])) {
      grid.append(...ordered);
      grid.dispatchEvent(new Event('scroll'));
    }
  }

  function loadPoints() {
    if (!$('points-notice').hidden) return;
    try {
      const saved = JSON.parse(localStorage.getItem(pointsKey) || 'null');
      const balance = saved?.points ?? (inCamper ? 0 : Number(localStorage.getItem('jessies-shop.game-points.v1')));
      if (Number.isSafeInteger(balance) && balance >= 0) points = balance;
      redeemed = saved?.redeemed || [];
    } catch {
      $('points-notice').hidden = false;
    }
    renderPoints();
  }

  function savePoints(balance, items) {
    try {
      localStorage.setItem(pointsKey, JSON.stringify({points:balance, redeemed:items}));
      window.dispatchEvent(new Event('gamepoints'));
    } catch {
      $('points-notice').hidden = false;
      return false;
    }
    return true;
  }

  window.addEventListener('pageshow', loadPoints);
  window.addEventListener('storage', loadPoints);
  window.addEventListener('adminpoints', loadPoints);
  loadPoints();
  $('points-open').onclick = () => {
    pause();
    $('reward-status').textContent = '';
    shop.showModal();
    loadPoints();
    renderPoints();
    shop.querySelector('.reward-grid').scrollTop = 0;
  };
  $('points-close').onclick = () => shop.close();

  function renderRedemption() {
    $('redeem-balance').textContent = points + ' points';
    const missing = rewardCost - points;
    let error = '';
    if (redeemed.includes(selectedReward)) error = 'This reward is sold out.';
    else if (!$('points-notice').hidden) error = 'Unable to save. No points spent.';
    else if (missing > 0) error = 'You need ' + missing + (missing === 1 ? ' more point.' : ' more points.');
    confirmReward.disabled = Boolean(error);
    const message = $('redeem-message');
    message.classList.toggle('error', Boolean(error));
    message.textContent = error || 'Balance after redemption: ' + (points - rewardCost) + ' points';
  }

  shop.addEventListener('click', event => {
    const card = event.target.closest('[data-reward] button')?.closest('[data-reward]');
    if (!card || redemption.open) return;
    selectedReward = card.dataset.reward;
    $('reward-status').textContent = '';
    $('redeem-photo').src = card.querySelector('img').src;
    $('redeem-name').textContent = card.querySelector('b').textContent;
    loadPoints();
    renderRedemption();
    redemption.showModal();
  });

  $('redeem-cancel').onclick = () => redemption.close();
  confirmReward.onclick = () => {
    if (!redemption.open) return;
    loadPoints();
    if (confirmReward.disabled) return;
    const next = [...redeemed, selectedReward];
    if (!savePoints(points - rewardCost, next)) {
      renderRedemption();
      return;
    }
    redemption.close();
    points -= rewardCost;
    redeemed = next;
    renderPoints();
    $('reward-status').textContent = $('redeem-name').textContent + ' redeemed!';
  };

  function point(x, z) {
    popups.push({x: Math.max(18, Math.min(402, x)), y: z, age: 0});
    loadPoints();
    points++;
    renderPoints();
    savePoints(points, redeemed);
    $('score').textContent=++score;
    if(score>best) {
      $('best').textContent=best=score;
      try {localStorage.setItem(bestKey+game,best)} catch {}
    }
  }
  function overlay(mode,message,label) {
    state=mode;
    $('overlay').hidden=false;
    $('message').textContent=message;
    $('start').textContent=label;
    $('pause').disabled=true;
    $('start').focus({preventScroll:true});
  }
  function finish(title='Game over') {
    overlay('over',title+' · '+score,'Play again');
  }
  function pause() {
    if(state==='running') overlay('paused','Paused','Resume');
  }
  function reset() {
    popups.length = 0;
    elapsed=0;
    score=0;
    snake=[[6,7],[5,7],[4,7],[3,7]];
    dir=[1,0];turn=null;food=[11,7];
    mole=random(9);delay=.95;hit=-1;
    y=208;speed=-215;pipes=[{x:360,mid:210}];
    $('score').textContent=0;
    $('clock').textContent=game==='mole'?'30s':'';
  }
  function moveSnake() {
    dir=turn || dir;turn=null;
    const x=snake[0][0]+dir[0], z=snake[0][1]+dir[1];
    const eating=x===food[0] && z===food[1];
    const body=eating?snake:snake.slice(0,-1);
    if(x<0||z<0||x>=15||z>=15||body.some(([a,b])=>a===x&&b===z)) return finish();
    snake=[[x,z],...body];
    if(eating) {
      point(x*28+14, z*28+14);
      if(snake.length===225) return finish('You win!');
      do {food=[random(15),random(15)]}
      while(snake.some(([a,b])=>a===food[0]&&b===food[1]));
    }
  }
  function advance(dt) {
    for (const popup of popups) popup.age += dt;
    while (popups.length && popups[0].age >= 0.85) popups.shift();
    elapsed+=dt;
    if(game==='snake') {
      const step=Math.max(.09,.21-score*.006);
      if(elapsed>=step){elapsed-=step;moveSnake()}
    } else if(game==='mole') {
      $('clock').textContent=Math.max(0,Math.ceil(30-elapsed))+'s';
      if(elapsed>=30) return finish('Time’s up!');
      delay-=dt;
      if(delay<=0){
        mole=((hit>=0?hit:mole)+1+random(8))%9;
        hit=-1;delay=Math.max(.46,.95-score*.018);
      }
    } else {
      speed+=1000*dt;y+=speed*dt;
      if(y<radius||y>420-radius) return finish();
      for(const pipe of pipes) {
        pipe.x-=dt*Math.min(195,121+score*3);
        if(pipe.x<birdX+radius && pipe.x+58>birdX-radius &&
          Math.abs(y-pipe.mid)>gap/2-radius) return finish();
        if(!pipe.passed && pipe.x+58<birdX-radius){pipe.passed=true;point(pipe.x+29, y)}
      }
      if(pipes.at(-1).x<192) pipes.push({x:420,mid:130+random(161)});
      if(pipes[0].x < -58) pipes.shift();
    }
  }
  const playTime=$('play-time');
  let activeSeconds=0,lastAction=-Infinity;
  function playProgress() {
    if (!playTime) return;
    const rule=timing.arcade[game];
    playTime.textContent='每玩 '+rule.seconds+' 秒 +'+rule.minutes+' 分钟 · 还需 '+Math.ceil(rule.seconds-activeSeconds)+' 秒';
  }
  function countPlay(dt,now) {
    if (!playTime || document.hidden || dt>1 || now-lastAction>timing.idleSeconds*1000) return;
    const rule=timing.arcade[game];
    const before=Math.floor(activeSeconds);
    activeSeconds+=dt;
    if (activeSeconds>=rule.seconds) {
      activeSeconds-=rule.seconds;
      window.parent.accountPlay?.(window,game);
    }
    if (before!==Math.floor(activeSeconds)) playProgress();
  }
  function frame(now) {
    if(state==='running') {
      const dt=(now-last)/1000;
      last=now;
      countPlay(dt,now);
      advance(game==='mole'?dt:Math.min(dt,.05));
      draw();
    }
    requestAnimationFrame(frame);
  }
  function steer(direction) {
    if(!turn && direction[0]*dir[0]+direction[1]*dir[1]===0) turn=direction;
  }
  function whack(i) {
    if(i===mole && mole>=0){point(i%3*140+70, Math.floor(i/3)*140+59);hit=mole;mole=-1;delay=.22;draw()}
  }
  let touch;
  board.addEventListener('pointerdown',event=>{
    if(state!=='running') return;
    lastAction=performance.now();
    const rect=board.getBoundingClientRect();
    const x=event.clientX-rect.left,z=event.clientY-rect.top;
    if(game==='bird') speed=-312;
    if(game==='mole') whack(Math.floor(x*3/rect.width)+3*Math.floor(z*3/rect.height));
    if(game==='snake'){
      board.setPointerCapture(event.pointerId);
      touch=[event.clientX,event.clientY];
    }
  });
  board.addEventListener('pointerup',event=>{
    if(!touch||game!=='snake'||state!=='running') return;
    const x=event.clientX-touch[0],z=event.clientY-touch[1];touch=null;
    if(Math.max(Math.abs(x),Math.abs(z))>8) steer(Math.abs(x)>Math.abs(z)?[Math.sign(x),0]:[0,Math.sign(z)]);
  });
  document.addEventListener('keydown',event=>{
    if ($('points-shop').open || event.target?.closest?.('.shop-feedback, #admin-panel, #admin-tab')) return;
    if (event.key === 'Escape') {
      if (event.repeat) return;
      if (state === 'paused') startOrResume();
      else if (state === 'running') pause();
      return;
    }
    if (state !== 'running') return;
    if (!event.repeat && ((game==='snake' && directions[event.key]) || (game==='mole' && /^[1-9]$/.test(event.key)) || (game==='bird' && event.code==='Space'))) lastAction=performance.now();
    if(game==='snake' && directions[event.key]){event.preventDefault();steer(directions[event.key])}
    if(game==='mole' && !event.repeat && /^[1-9]$/.test(event.key)) whack(Number(event.key)-1);
    if(game==='bird' && event.code==='Space' && event.target===board){
      event.preventDefault();if(!event.repeat) speed=-312;
    }
  });
  document.addEventListener('feedbackopen', pause);
  $('pause').onclick=pause;
  document.addEventListener('visibilitychange',()=>{if(document.hidden) pause()});
  function startOrResume() {
    if(state!=='paused') reset();
    state='running';last=performance.now();
    $('overlay').hidden=true;$('pause').disabled=false;
    board.focus({preventScroll:true});
  }
  $('start').onclick = startOrResume;
  $('back').onclick=()=>{
    state='lobby';$('play').hidden=true;$('lobby').hidden=false;
    document.querySelector('[data-game="'+game+'"]').focus({preventScroll:true});
  };
  for(const button of document.querySelectorAll('[data-game]')){
    game=button.dataset.game;
    surface(button.querySelector('canvas'));
    reset();
    snake=[[9,6],[8,6],[7,6],[6,6],[5,6],[4,6],[4,7],[4,8],[4,9],[5,9],[6,9],[7,9]];
    food=[12,6];mole=4;pipes=[{x:210,mid:175},{x:370,mid:245}];
    draw();
    button.onclick=()=>{
      game=button.dataset.game;
      activeSeconds=0;lastAction=-Infinity;playProgress();
      surface(board);reset();draw();
      best=0;
      try {best=Number(localStorage.getItem(bestKey+game))||0} catch {}
      $('best').textContent=best;
      $('lobby').hidden=true;$('play').hidden=false;
      $('help').textContent=instructions[game];
      const name=button.querySelector('b').textContent;
      document.querySelector('h2').textContent=name;
      board.setAttribute('aria-label',name);
      overlay('ready','','Start');
    };
  }
  state='lobby';
  requestAnimationFrame(frame);
})();
