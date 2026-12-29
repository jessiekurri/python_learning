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
// Keep the first three indices stable for orders from older saves.
const recipes = [
  ['🥤','草莓奶昔',12,['milk','berry']],
  ['🍧','芒果冰沙',11,['mango','ice']],
  ['🍨','牛奶冰淇淋',10,['milk','ice']],
  ['🥭','椰芒甘露',15,['mango','coconut','jelly']],
  ['🍧','桃芒冰沙',14,['peach','mango','ice']],
  ['🍇','葡萄冰沙',9,['grape','ice']],
  ['🥤','香蕉奶昔',10,['banana','milk']],
  ['🍵','冰抹茶拿铁',13,['matcha','milk','ice']],
  ['🧋','冰拿铁',12,['beans','milk','ice']],
  ['☕','卡布奇诺',12,['beans','milk','cream']],
  ['🍨','咖啡冰淇淋',11,['beans','cream','sugar']],
  ['🍦','香草甜筒',10,['vanilla','cream']],
  ['🍰','提拉米苏杯',14,['beans','biscuit','cocoa','cream']],
  ['🍰','原味芝士蛋糕',13,['cheese','egg','biscuit']],
  ['🍡','三色团子',8,['mochi','matcha','sugar']],
  ['🍫','巧克力棒',7,['cocoa','sugar']],
  ['🥥','椰果冻',9,['coconut','jelly']],
  ['🥤','草莓酸奶昔',11,['berry','yogurt']]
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
    served:0, order:'waiting', tray:[], found:[]};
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
function recipe() { return recipes[game.queue[0]?.dish ?? 0]; }
const pick = list => list[Math.floor(Math.random()*list.length)];
function arrive() {
  if (!game.open || game.time >= 1320 || game.queue.length >= 3) return false;
  const available = {...game.stock};
  for (const order of game.queue) {
    if (order === game.queue[0] && game.order === 'ready') continue;
    for (const key of recipes[order.dish][3]) available[key]--;
  }
  const possible = recipes.map((_,i)=>i).filter(i=>recipes[i][3].every(k=>available[k]>0));
  if (!possible.length) return false;
  const visitors = guests.map((_,i)=>i).filter(i=>!game.queue.some(q=>q.guest===i));
  game.queue.push({guest:pick(visitors),dish:pick(possible)});
  if (game.queue.length === 1) game.order = 'mixing';
  return true;
}
function shoppingList() {
  return recipes[0][3].filter(key => !game.stock[key]);
}
function act(action, key) {
  if (game.tutorial && ['open','add','make','serve'].includes(action)) return '先去超市补充食材。';
  const [icon,name,price,needs] = recipe();
  const stock = game.stock;
  if (action === 'sleep') {
    if (game.day >= 99) return '已到第 99 天，本次体验结束。';
    game.open = false;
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
        return '食材齐了！回房车，左滑到窗口开张吧。';
      }
      return label + ' × 1 已放入背包';
    }
    case 'open':
      game.open = true;
      if (!game.queue.length) arrive();
      return game.queue.length ? '开张啦！按顺序制作订单吧。' : '食材不足，去超市补货吧。';
    case 'add':
      if (game.order !== 'mixing') return '先接单吧！';
      if (!stock[key]) return '食材用完了，去超市补货吧。';
      if (!needs.includes(key) || game.tray.includes(key)) return '这份订单不需要再加' + ingredients[key][1] + '。';
      game.tray.push(key);
      return game.tray.length === needs.length ? '食材齐了，开始制作吧！' : '再加一种食材吧。';
    case 'make':
      if (game.order !== 'mixing' || !needs.every(k => game.tray.includes(k))) return '食材还没放齐。';
      needs.forEach(k => stock[k]--);
      game.tray = [];
      game.order = 'ready';

      return name + '做好了，交给顾客吧！';
    case 'serve':
      if (game.order !== 'ready') return;
      game.cash += price;
      if (!game.found.includes(name)) game.found.push(name);
      game.served++;
      const {guest,dish} = game.queue.shift();
      game.reviews ??= [];
      game.reviews.unshift({guest,dish,day:game.day});
      game.reviews.length = Math.min(20,game.reviews.length);
      game.order = game.queue.length ? 'mixing' : 'waiting';
      return '谢谢招待！收到 $' + price;
  }
}
