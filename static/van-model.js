const ingredients = {
  milk:['🥛','牛奶',3], ice:['🧊','冰块',2], cream:['🍦','奶油',3],
  cheese:['🧀','芝士',3], egg:['🥚','鸡蛋',3], yogurt:['🍶','酸奶',2],
  berry:['🍓','草莓',4], mango:['🥭','芒果',4], peach:['🍑','桃子',3],
  grape:['🍇','葡萄',3], coconut:['🥥','椰子',3], banana:['🍌','香蕉',2],
  sugar:['🍬','糖',1], mochi:['🍡','大福',2], beans:['🫘','咖啡豆',2],
  matcha:['🍵','抹茶粉',3], cocoa:['🍫','可可粉',2], biscuit:['🍪','饼干',2],
  jelly:['🍮','椰果',2], vanilla:['🌼','香草',2]
};
// Prices are per package. Inventory, recipes and forecasts count servings.
const packSizes = {
  milk:4, ice:8, cream:4, cheese:3, egg:6, yogurt:2,
  berry:3, mango:3, peach:3, grape:3, coconut:2, banana:4,
  sugar:10, mochi:3, beans:6, matcha:6, cocoa:6, biscuit:4, jelly:4, vanilla:8
};
function packSize(key) { return packSizes[key] ?? 1; }
function purchaseCost(key,servings) {
  return Math.ceil(servings/packSize(key))*ingredients[key][2];
}
const aisles = [
  ['冷冻柜','FROZEN & DAIRY',['milk','ice','cream','cheese','egg','yogurt']],
  ['水果区','FRESH FRUIT',['berry','mango','peach','grape','coconut','banana']],
  ['加工品','BAKING PANTRY',['sugar','mochi','beans','matcha','cocoa','biscuit','jelly','vanilla']]
];
// Icon, name, price, ingredients (one entry per unit), minutes per serving.
// Save files store recipe indices. Append new dishes without reordering.
const recipes = [
  ['🥤','草莓奶昔',7,['milk','berry'],timing.dishes.drink],
  ['🍧','芒果冰沙',6,['mango','ice'],timing.dishes.drink],
  ['🍨','牛奶冰淇淋',4,['milk','ice'],timing.dishes.ice],
  ['🥭','椰芒甘露',8,['mango','coconut','jelly'],timing.dishes.latte],
  ['🍧','桃芒冰沙',7,['peach','mango','ice'],timing.dishes.latte],
  ['🍇','葡萄冰沙',5,['grape','ice'],timing.dishes.drink],
  ['🥤','香蕉奶昔',6,['banana','milk'],timing.dishes.drink],
  ['🍵','冰抹茶拿铁',6,['matcha','milk','ice'],timing.dishes.latte],
  ['🧋','冰拿铁',5,['beans','milk','ice'],timing.dishes.latte],
  ['☕','卡布奇诺',5,['beans','milk','cream'],timing.dishes.latte],
  ['🍨','咖啡冰淇淋',5,['beans','cream','sugar'],timing.dishes.ice],
  ['🍦','香草甜筒',4,['vanilla','cream'],timing.dishes.ice],
  ['🍰','提拉米苏杯',8,['beans','biscuit','cocoa','cream'],timing.dishes.cake],
  ['🍰','原味芝士蛋糕',7,['cheese','egg','biscuit'],timing.dishes.cake],
  ['🍡','三色团子',3,['mochi','matcha','sugar'],timing.dishes.dessert],
  ['🍫','巧克力棒',3,['cocoa','sugar'],timing.dishes.sweet],
  ['🥥','椰果冻',5,['coconut','jelly'],timing.dishes.sweet],
  ['🥤','草莓酸奶昔',7,['berry','yogurt'],timing.dishes.drink]
];
const guests = [['🐶','豆豆'],['🐰','小桃'],['🦊','枫枫'],['🐨','灰灰'],['🐻','栗子']];
// Slot 1 keeps the original save key so existing players retain their progress.
const slots = [1, 2, 3, 4, 5];
const modeFromURL = () => location.hash === '#normal' ? 'normal' : 'easy';
let entryMode = modeFromURL();
const saveKey = slot => `mimi.van.${entryMode}.${slot}`;
let activeSlot = lastSlot();
function lastSlot() {
 try {
  const last = Number(localStorage.getItem(saveKey('last')) ?? localStorage.getItem('mimi.van.last'));
  if (slots.includes(last)) return last;
 } catch { /* Storage may be unavailable in private browsing. */ }
 return 1;
}
const emptyStock = () => Object.fromEntries(Object.keys(ingredients).map(k=>[k,0]));
function freshGame(mode="easy") {
  const g={mode,fuel:tankCapacity,trim:defaultTrim(),stop:"store",day:1, time:shifts[mode].start, cash:shifts[mode].cash, stock:{...emptyStock(),mango:1,ice:2}, queue:[], open:false,
    served:0, tray:[], made:null, plates:[null,null,null], found:[]};
  planDay(g);
  return g;
}
function loadGame(slot = activeSlot) {
  try {
    // Read older shared slots only in their original mode. Keep the original intact.
    const saved = JSON.parse(localStorage.getItem(saveKey(slot)) ?? localStorage.getItem('mimi.van.' + slot));
    if (!saved || (saved.mode ?? 'easy') !== entryMode) return null;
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
    restoreDay(saved);
    return saved;
  } catch { return null; }
}
function saveGame() {
  if (game?.mode !== entryMode) return false;
  try {
    localStorage.setItem(saveKey(activeSlot), JSON.stringify(game));
    window.dispatchEvent(new Event('camperchange'));
    return true;
  } catch { return false; }
}

function hintedOrder() {
  return game.queue.find(q=>q.guest===game.focus) || game.queue[0];
}
const pick = list => list[Math.floor(Math.random()*list.length)];
const counts = keys => keys.reduce((result,k)=>{
  result[k]=(result[k] || 0)+1;
  return result;
},{});
let game = loadGame();
function canMake(stock,keys) {
  return Object.entries(counts(keys)).every(([k,n])=>stock[k]>=n);
}
function matchDish(keys) {
  const selected=counts(keys);
  return recipes.findIndex(([, , ,needs])=>needs.length===keys.length && canMake(selected,needs));
}
// Ingredients that could still finish a recipe the tray has only partly filled.
function missingIngredients(keys) {
  const missing=new Set();
  for (const [, , ,needs] of recipes) {
    if (needs.length<=keys.length || !canMake(counts(needs),keys)) continue;
    const left=[...needs];
    for (const k of keys) left.splice(left.indexOf(k),1);
    left.forEach(k=>missing.add(k));
  }
  return [...missing];
}
// A corner mark tells apart dishes that share an emoji, keyed by dish name.
const dishMarks = {
  '草莓奶昔':'🍓', '香蕉奶昔':'🍌', '草莓酸奶昔':'🍶',
  '芒果冰沙':'🥭', '桃芒冰沙':'🍑',
  '牛奶冰淇淋':'🥛', '咖啡冰淇淋':'🫘',
  '提拉米苏杯':'🍫', '原味芝士蛋糕':'🧀'
};
function dishIcon(index) {
  const [icon,name]=recipes[index];
  const mark=dishMarks[name];
  return mark ? `<span class="dish">${icon}<i class="dish-mark" aria-hidden="true">${mark}</i></span>` : icon;
}
function removeOrder(order,bad=false) {
  game.queue.splice(game.queue.indexOf(order),1);
  if (game.focus===order.guest) delete game.focus;
  recordReview(order,bad);
}
function recordReview(order,bad) {
  if (bad) game.missed++;
  game.reviews ??= [];
  game.reviews.unshift({guest:order.guest,dish:order.items[0],bad,day:game.day});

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
  bellGuide.finish('serve');
  bellGuide.data().servedToday=true;
  removeOrder(order);
  if (game.open) addScheduled();
  advanceTime(minutes);
  return '谢谢招待！收到 $'+price+' · 用时 '+minutes+' 分钟';
}
function act(action, key) {
  const stock = game.stock;
  switch (action) {
    case 'open':
      if (game.time>=shift().open) return '';
      advanceTime(shift().open-game.time);
      return shortage()?'营业中 · 备货不足，可查看备货单':'开张啦！点击订单交付料理';
    case 'buy':
      game.basket ??= {};
      game.basket[key]=(game.basket[key]||0)+1;
      return ingredients[key][1]+'已加入购物篮，结账后入库';
    case 'checkout': {
      const cost=basketCost();
      if (!cost || game.cash<cost || game.open || current!=='store') return '请检查余额和购物篮';
      for (const [k,n] of Object.entries(game.basket)) stock[k]+=n*packSize(k);
      game.cash-=cost;
      bellGuide.finish('shop');
      game.basket={};
      delete game.tutorial;
      advanceTime(timing.costs.checkout);
      return '食材已入库 · 支付 $'+cost;
    }
    case 'add':
      if (game.made!==null) return '先放入托盘或丢弃成品。';
      if (!(stock[key] > (counts(game.tray)[key] || 0))) return '这份食材用完了。';
      game.tray.push(key);
      return '点击碗放回最后一种食材';
    case 'undo':
      game.tray.pop();
      return '已放回一份食材';
    case 'make': {
      if (game.made!==null || !game.tray.length || !canMake(stock,game.tray)) return '请先放入食材';
      const missing=matchDish(game.tray)<0 ? missingIngredients(game.tray) : [];
      if (missing.length) {
        return missing.some(k=>aisles[0][2].includes(k)) ? '食材还没放齐，冰箱里还有食材' : '食材还没放齐，看看食谱';
      }
      delete game.selected;
      game.made=matchDish(game.tray);
      for (const k of game.tray) stock[k]--;
      game.tray=[];
      if (game.made<0) return '制作失败，点垃圾桶丢弃';
      bellGuide.finish('make');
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
