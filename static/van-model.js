const ingredients = {
  milk:['🥛','牛奶',3], ice:['🧊','冰块',2], cream:['🍦','奶油',3],
  cheese:['🧀','芝士',3], egg:['🥚','鸡蛋',1], yogurt:['🍶','酸奶',2],
  berry:['🍓','草莓',4], mango:['🥭','芒果',4], peach:['🍑','桃子',3],
  grape:['🍇','葡萄',3], coconut:['🥥','椰子',3], banana:['🍌','香蕉',2],
  sugar:['🍬','糖',1], mochi:['🍡','大福',2], beans:['🫘','咖啡豆',2],
  matcha:['🍵','抹茶粉',3], cocoa:['🍫','可可粉',2], biscuit:['🍪','饼干',2],
  jelly:['🍮','椰果',2], vanilla:['🌼','香草',2]
};
const aisles = [
  ['冷冻柜','FROZEN & DAIRY',['milk','ice','cream','cheese','egg','yogurt']],
  ['水果区','FRESH FRUIT',['berry','mango','peach','grape','coconut','banana']],
  ['加工品','BAKING PANTRY',['sugar','mochi','beans','matcha','cocoa','biscuit','jelly','vanilla']]
];
// Icon, name, price, ingredients (one entry per unit), minutes per serving.
// Save files store recipe indices. Append new dishes without reordering.
const recipes = [
  ['🥤','草莓奶昔',12,['milk','berry'],3],
  ['🍧','芒果冰沙',11,['mango','ice'],3],
  ['🍨','牛奶冰淇淋',10,['milk','ice'],5],
  ['🥭','椰芒甘露',15,['mango','coconut','jelly'],5],
  ['🍧','桃芒冰沙',14,['peach','mango','ice'],5],
  ['🍇','葡萄冰沙',9,['grape','ice'],3],
  ['🥤','香蕉奶昔',10,['banana','milk'],3],
  ['🍵','冰抹茶拿铁',13,['matcha','milk','ice'],5],
  ['🧋','冰拿铁',12,['beans','milk','ice'],5],
  ['☕','卡布奇诺',12,['beans','milk','cream'],5],
  ['🍨','咖啡冰淇淋',11,['beans','cream','sugar'],5],
  ['🍦','香草甜筒',10,['vanilla','cream'],5],
  ['🍰','提拉米苏杯',14,['beans','biscuit','cocoa','cream'],10],
  ['🍰','原味芝士蛋糕',13,['cheese','egg','biscuit'],10],
  ['🍡','三色团子',8,['mochi','matcha','sugar'],8],
  ['🍫','巧克力棒',7,['cocoa','sugar'],5],
  ['🥥','椰果冻',9,['coconut','jelly'],5],
  ['🥤','草莓酸奶昔',11,['berry','yogurt'],3]
];
const guests = [['🐶','豆豆'],['🐰','小桃'],['🦊','枫枫'],['🐨','灰灰'],['🐻','栗子']];
// Slot 1 keeps the original save key so existing players retain their progress.
const slots = [1, 2, 3, 4, 5];
const saveKey = slot => 'mimi.van.' + slot;
let activeSlot = 1;
try {
  const last = Number(localStorage.getItem('mimi.van.last'));
  if (slots.includes(last)) activeSlot = last;
} catch { /* Storage may be unavailable in private browsing. */ }
const emptyStock = () => Object.fromEntries(Object.keys(ingredients).map(k=>[k,0]));
function freshGame() {
  return {fuel:tankCapacity,trim:defaultTrim(),stop:"store",day:1, time:480, cash:30, tutorial:"window", stock:{...emptyStock(),mango:1,ice:2}, queue:[], open:false,
    served:0, tray:[], made:null, plates:[null,null,null], found:[]};
}
function loadGame(slot = activeSlot) {
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey(slot)));
    if (!saved) return null;
    saved.fuel ??= tankCapacity;
    saved.trim ??= defaultTrim();
    saved.stock = {...emptyStock(), ...saved.stock};
    if (!saved.queue) {
      const active = saved.order !== 'waiting';
      saved.open = active;
      saved.queue = active ? [{guest:1,dish:saved.served % 3}] : [];
    }
    // Old saves held one ready dish, or raw ingredients in tray.
    saved.tray ??= [];
    saved.plates ??= [null,null,null];
    saved.made ??= saved.order==='ready' ? saved.queue[0]?.dish ?? null : null;
    delete saved.order;
    for (const order of saved.queue) {
      order.items ??= [order.dish];
      order.left ??= [...order.items];
      order.patience ??= 18;
      order.initial ??= order.patience;
    }
    return saved;
  } catch { return null; }
}
function saveGame() {
  try {
    localStorage.setItem(saveKey(activeSlot), JSON.stringify(game));
    window.dispatchEvent(new Event('camperchange'));
    return true;
  } catch { return false; }
}
let game = loadGame();
function hintedOrder() {
  return game.queue.find(q=>q.guest===game.focus) || game.queue[0];
}
const pick = list => list[Math.floor(Math.random()*list.length)];
const counts = keys => keys.reduce((result,k)=>{
  result[k]=(result[k] || 0)+1;
  return result;
},{});
function canMake(stock,keys) {
  return Object.entries(counts(keys)).every(([k,n])=>stock[k]>=n);
}
function matchDish(keys) {
  const selected=counts(keys);
  return recipes.findIndex(([, , ,needs])=>needs.length===keys.length && canMake(selected,needs));
}
function arrive() {
  if (!game.open || game.time>=1320 || game.queue.length>=3) return false;
  const stock={...game.stock};
  const ready=[game.made,...game.plates].filter(i=>i!==null && i>=0);
  function reserve(i) {
    const at=ready.indexOf(i);
    if (at>=0) ready.splice(at,1);
    else for (const k of recipes[i][3]) stock[k]--;
  }
  for (const q of game.queue) q.left.forEach(reserve);
  const items=[];
  do {
    const possible=recipes.map((_,i)=>i).filter(i=>ready.includes(i)||canMake(stock,recipes[i][3]));
    if (!possible.length) break;
    items.push(pick(possible));
    reserve(items.at(-1));
  } while (items.length<2 && Math.random()<.35);
  if (!items.length) return false;
  const visitors=guests.map((_,i)=>i).filter(i=>!game.queue.some(q=>q.guest===i));
  const roll=Math.random();
  const initial=(roll<.2?9:roll<.8?12:18)+Math.floor(Math.random()*(roll<.2?4:7));
  game.queue.push({guest:pick(visitors),items,left:[...items],initial,patience:initial});
  return true;
}
function removeOrder(order,bad=false) {
  game.queue.splice(game.queue.indexOf(order),1);
  if (game.focus===order.guest) delete game.focus;
  game.reviews ??= [];
  game.reviews.unshift({guest:order.guest,dish:order.items[0],bad,day:game.day});
  game.reviews.length=Math.min(20,game.reviews.length);
}
function serveOrder(guest) {
  const order=game.queue.find(q=>q.guest===guest);
  if (!order) return '';
  game.focus=guest;
  const slot=game.plates.findIndex(i=>order.left.includes(i));
  if (slot<0) return '料理不对';
  const dish=game.plates[slot];
  game.plates[slot]=null;
  if (game.selected===slot) delete game.selected;
  order.left.splice(order.left.indexOf(dish),1);
  if (order.left.length) return '已送出'+recipes[dish][1]+'，还差 '+order.left.length+' 份';
  let price=0,minutes=0;
  for (const i of order.items) {
    const [,name,cost,,duration]=recipes[i];
    price+=cost;
    minutes+=duration;
    if (!game.found.includes(name)) game.found.push(name);
  }
  game.cash+=price;
  game.served++;
  removeOrder(order);
  advanceOrderTime(minutes);
  return '谢谢招待！收到 $'+price+' · 用时 '+minutes+' 分钟';
}
function shoppingList() {
  return recipes[0][3].filter(key => !game.stock[key]);
}
function act(action, key) {
  if (game.tutorial && action==='open') return '先去超市补充食材。';
  const stock = game.stock;
  if (action === 'sleep') {
    if (game.day >= 99) return '已到第 99 天，本次体验结束。';
    game.open = false;
    for (const q of [...game.queue]) removeOrder(q,true);
    game.day++;
    game.time = Number(key) * 60;
    return '早安，Mimi！新的一天开始了。';
  }
  if (game.time >= 1320 && ['buy','open'].includes(action)) return '打烊啦，回房车睡觉吧。';
  switch (action) {
    case 'buy': {
      const [,label,cost] = ingredients[key];
      const reserve = shoppingList().filter(k=>k!==key).reduce((sum,k)=>sum+ingredients[k][2],0);
      if (game.tutorial && game.cash-cost < reserve) return '先留点钱买开张的食材吧。';
      if (game.cash < cost) return '余额不足。';
      game.cash -= cost;
      stock[key]++;

      if (game.tutorial) {
        if (shoppingList().length) return label + '已入库，继续补货吧。';
        delete game.tutorial;
        return '食材齐了！回房车，右滑到窗口开张吧。';
      }
      return label + ' × 1 已放入背包';
    }
    case 'open':
      game.open = true;
      if (!game.queue.length) arrive();
      game.nextArrival=game.time+5;
      return game.queue.length ? '点顾客订单查看配方或交付料理' : '食材不足，去超市补货吧。';
    case 'add':
      if (game.made!==null) return '先放入托盘或丢弃成品。';
      if (!(stock[key] > (counts(game.tray)[key] || 0))) return '这份食材用完了。';
      game.tray.push(key);
      return '点击碗撤回最后一种食材';
    case 'undo':
      game.tray.pop();
      return '已撤回一份食材';
    case 'make': {
      if (game.made!==null || !game.tray.length || !canMake(stock,game.tray)) return '请先放入食材';
      delete game.selected;
      game.made=matchDish(game.tray);
      for (const k of game.tray) stock[k]--;
      game.tray=[];
      if (game.made<0) return '制作失败，点垃圾桶丢弃';
      return game.plates.includes(null) ? recipes[game.made][1]+'做好了！点空托盘放入' : '托盘已满，先交付或丢弃一份';
    }
    case 'plate': {
      const slot=Number(key);
      if (![0,1,2].includes(slot)) return '';
      if (game.plates[slot]===null) {
        if (game.selected!==undefined) {
          game.plates[slot]=game.plates[game.selected];
          game.plates[game.selected]=null;
          delete game.selected;
          return '已移动料理';
        }
        if (game.made===null || game.made<0) return '请先制作料理';
        game.plates[slot]=game.made;
        game.made=null;
        delete game.selected;
        return '点顾客订单交付，或选中托盘移动料理';
      }
      game.selected=game.selected===slot?undefined:slot;
      return game.selected===undefined?'取消选择':recipes[game.plates[slot]][1]+' · 点空位移动，或点垃圾桶丢弃';
    }
    case 'trash':
      if (game.selected!==undefined) {
        game.plates[game.selected]=null;
        delete game.selected;
      } else if (game.made!==null) game.made=null;
      else return '请选择要丢弃的料理';
      return '已丢弃，食材不返还';
  }
}
