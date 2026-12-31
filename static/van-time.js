const dayMinutes=1440;
const shift = () => shifts[game.mode] || shifts.easy;
const formatTime = t => [Math.floor(t/60)%24,t%60].map(n=>String(n).padStart(2,'0')).join(':');
const randomInt = (min,max) => min+Math.floor(Math.random()*(max-min+1));
const estimate = n => n ? Math.max(1,Math.round(n/5)*5) : 0;

// Reuse any dates sampled by the clock so a confirmed sleep matches its preview.
function guestRange(g,day) {
  const s=shifts[g.mode];
  return day===1 && s.firstDay ? s.firstDay : s.count;
}
function visitCount(g,day) {
  g.visitCounts ??= {};
  const [min,max]=guestRange(g,day);
  const count=g.visitCounts[day];
  if (Number.isInteger(count) && count>=min && count<=max) return count;
  return g.visitCounts[day]=randomInt(min,max);
}
function arrivalTimes(g,day,count) {
  g.arrivals ??= {};
  if (g.arrivals[day]?.length!==count) {
    const s=shifts[g.mode];
    // Keep the opening guest, then allow friends to arrive together in small groups.
    const times=[s.open];
    while (times.length<count) {
      const at=randomInt(s.open,s.close-1);
      const roll=Math.random();
      const size=roll<.05?3:roll<.25?2:1;
      for (let i=0;i<size && times.length<count;i++) times.push(at);
    }
    g.arrivals[day]=times.sort((a,b)=>a-b);
  }
  return g.arrivals[day];
}
function scheduleVisits(g) {
  if (g.plan[0]?.at!=null) return;
  const times=arrivalTimes(g,g.day,g.plan.length);
  g.plan.forEach((order,i)=>{order.at=times[i];});
  delete g.arrivals[g.day];
}
function drawOrders(count,pool,menuSize,extraChance) {
  const menu=Array.from({length:menuSize},()=>pool.splice(randomInt(0,pool.length-1),1)[0]);
  const demand=emptyStock();
  const orders=Array.from({length:count},()=>{
    const items=[pick(menu)];
    if (Math.random()<extraChance) items.push(pick(menu));
    for (const id of items) for (const k of recipes[id][3]) demand[k]++;
    return items;
  });
  return {orders,demand};
}

function dailyOrders(count,s) {
  const ids=recipes.map((_,i)=>i);
  if (s===shifts.night) return drawOrders(count,ids,ids.length,s.extraDish);
  // Keep the scheduled guest count. Every dish has equal odds before the budget check.
  for (let attempt=0;attempt<32;attempt++) {
    const day=drawOrders(count,ids.slice(),randomInt(4,6),s.extraDish);
    // Even an empty pantry can cover both lists, including mixed rounding errors.
    const cost=Object.entries(day.demand).reduce((sum,[k,n])=>
      sum+purchaseCost(k,Math.max(n,estimate(n))),0);
    if (cost<=s.cash) return day;
  }
  // Bound retries. Rounding can add at most two units per ingredient.
  const cost=id=>recipes[id][3].reduce((sum,k)=>sum+ingredients[k][2],0);
  for (let size=4;size>=1;size--) {
    const pool=ids.filter(id=>cost(id)*(count+2*size)<=s.cash);
    if (pool.length>=size) return drawOrders(count,pool,size,0);
  }
  throw new Error('No menu fits the daily shopping budget');
}
function planDay(g) {
  const s=shifts[g.mode];
  const count=visitCount(g,g.day);
  delete g.visitCounts[g.day];
  const {orders,demand}=dailyOrders(count,s);
  const plan=[];
  for (let i=0;i<count;i++) {
    const roll=Math.random();
    const group=roll<timing.groups[0]?0:roll<timing.groups[1]?1:2;
    const [min,max]=s.patience[group];
    const initial=randomInt(min*2,max*2)/2;
    const guest=pick(guests.map((_,n)=>n).filter(n=>!plan.slice(-timing.capacity).some(q=>q.guest===n)));
    const items=orders[i];
    plan.push({guest,items,initial});
  }
  g.plan=plan;
  g.demand=demand;
  g.cursor=0;
  g.missed=0;
  g.open=false;
}
// Do not replace orders already in service or rewrite past results.
function refreshOldPlan(g) {
  if (g.story || !g.plan || g.finished || g.open || g.cursor || g.queue.length ||
      g.time>=shifts[g.mode].open || g.mode==='night') return;
  // Only untouched openings can be distinguished from a player's remaining cash.
  const s=shifts[g.mode];
  if (g.day===1 && g.time===s.start && !g.served && !g.debt &&
      (g.cash===30 || (g.mode==='easy' && g.cash===160))) g.cash=s.cash;
  const [min,max]=guestRange(g,g.day);
  const menu=new Set(g.plan.flatMap(q=>q.items));
  if (g.plan.length<min || g.plan.length>max || menu.size>6) {
    delete g.arrivals?.[g.day];
    planDay(g);
  }
}
function restoreDay(g) {
  g.mode=Object.hasOwn(shifts,g.mode)?g.mode:'easy';
  refreshOldPlan(g);
  if (g.plan) {
    if (g.open) scheduleVisits(g);
    else if (g.time<shifts[g.mode].open && !g.cursor) {
      for (const q of g.plan) delete q.at;
    }
    return;
  }
  const s=shifts[g.mode];
  g.time=Math.max(s.start,Math.min(g.time,s.end-1));
  if (g.queue.length) g.time=Math.max(s.open,Math.min(g.time,s.close-1));
  planDay(g);
  if (g.time<s.open) return;
  scheduleVisits(g);
  // Legacy orders have already arrived. Reserve their places until their deadlines.
  const until=g.time+Math.max(0,...g.queue.map(q=>q.patience));
  while (g.plan[g.cursor]?.at<until) g.cursor++;
  g.open=g.time>=s.open && g.time<s.close;
}
function addScheduled() {
  // The automatic opening can precede the cooking lesson if the player advances time.
  if(game.story && game.story.firstDish==null && !game.cursor)return;
  while (game.queue.length<timing.capacity && game.plan[game.cursor]?.at<=game.time) {
    const q=game.plan[game.cursor++];
    const free=guests.map((_,i)=>i).filter(i=>!game.queue.some(order=>order.guest===i));
    const guest=free.includes(q.guest)?q.guest:pick(free);
    game.queue.push({...q,guest,left:[...q.items],patience:q.initial,waitSeconds:0});
  }
}
function expireGuests(seconds=0) {
  let penalty=0;
  for (const q of [...game.queue]) {
    if (seconds) {
      q.waitSeconds=(q.waitSeconds||0)+seconds;
      if (q.waitSeconds<timing.patientSeconds) continue;
      q.waitSeconds-=timing.patientSeconds;
    }
    q.patience-=seconds?1:.5;
    if (q.patience<=0) {
      removeOrder(q,true);
      penalty+=timing.costs.miss;
    }
  }
  return penalty;
}
function endDay(save=true) {
  game.open=false;
  bellGuide.data().servedToday=false;
  game.basket={};
  if (game.day>=timing.days) {
    game.finished=true;
    current='lobby';
  } else {
    game.day++;
    game.time=shift().start;
    current='bedroom';
    planDay(game);
    if(game.story?.pendingDish!=null)vanStory.setFirstOrder(game.story.pendingDish);
  }
  for (const dialog of document.querySelectorAll('dialog[open]:not(.waking)')) dialog.close();
  if (save) saveGame();
}
// Process every skipped trading day, but persist only the final result in the caller.
function restFor(minutes) {
  const {start,end}=shift();
  while (minutes>0 && !game.finished) {
    const remaining=end-game.time;
    const elapsed=Math.min(minutes,remaining);
    advanceTime(elapsed,{rest:true,save:false});
    minutes-=elapsed;
    if (elapsed===remaining) minutes-=dayMinutes+start-end;
  }
}
function advanceTime(minutes,{rest=false,save=true}={}) {
  if (exitGame.open || bellGuide.paused() || game.finished || minutes<=0) return;
  const s=shift();
  let end=Math.min(s.end,game.time+minutes);
  // Half-minute ticks preserve fractional patience and departure-before-arrival ordering.
  while (game.time<end) {
    game.time+=.5;
    if (!rest) end=Math.min(s.end,end+expireGuests());
    if (game.time===s.open) {
      scheduleVisits(game);
      game.open=true;
      delete game.tutorial;
      if (!rooms.includes(current)) current='cockpit';
    }
    if (rest) for (const q of [...game.queue]) removeOrder(q,true);
    if (game.time===s.close) {
      game.open=false;
      // Unfinished orders and guests waiting outside each count once.
      for (const order of [...game.queue]) removeOrder(order,true);
      while (game.cursor<game.plan.length) recordReview(game.plan[game.cursor++],true);
    }
    if (game.open) addScheduled();
  }
  if (!rest && game.cursor>0) fillEmptyCounter();
  if (game.time>=s.end) endDay(save);
}
function fillEmptyCounter() {
  if (!game.open || game.queue.length) return false;
  const next=game.plan[game.cursor];
  if (next) {
    game.time=Math.max(game.time,next.at);
    addScheduled();
  } else {
    game.time=shift().close;
    game.open=false;
  }
  return true;
}
function realSecond() {
  if (exitGame.open || bellGuide.paused() || vanStory.active() || !game || current==='lobby' || document.hidden || !game.queue.length || night.classList.contains('waking')) return;
  const penalty=expireGuests(1);
  if (penalty) {
    if (game.open) addScheduled();
    const wasOpen=game.open;
    advanceTime(penalty);
    if (wasOpen && !game.open && current==='window') return closingTransition('顾客等不及离开了，已计入差评。');
    if (restPicker.open) previewRest(targetTime);
    render('顾客等不及离开了，已计入差评。');
  } else if (current==='window') {
    for (const q of game.queue) {
      const meter=scene.querySelector(`[data-act=serve][data-key="${q.guest}"] meter`);
      if (meter) {
        meter.value=q.patience;
        meter.parentElement.classList.toggle('urgent',q.patience<q.initial*timing.warning);
      }
    }
  }
  if (penalty || game.queue.some(q=>!q.waitSeconds)) saveGame();
}
setInterval(realSecond,1000);
window.addEventListener('pagehide',()=>{ if(current!=='lobby') saveGame(); });
