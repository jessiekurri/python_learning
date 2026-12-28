const ingredients = {
  milk: ['🥛','牛奶', 3],
  berry: ['🍓','草莓', 4],
  mango: ['🥭','芒果', 4],
  ice: ['🧊','冰块', 2]
};
const recipes = [
  ['🥤','草莓奶昔',12,['milk','berry']],
  ['🍧','芒果冰沙',11,['mango','ice']],
  ['🍨','牛奶冰淇淋',10,['milk','ice']]
];
const guests = [['🐰','小桃'],['🐻','栗子'],['🐼','团团'],['🦊','枫枫']];
// Slot 1 keeps the original save key so existing players retain their progress.
const slots = [1, 2, 3, 4, 5];
const saveKey = slot => 'mimi.van.' + slot;
let activeSlot = 1;
try {
  const last = Number(localStorage.getItem('mimi.van.last'));
  if (slots.includes(last)) activeSlot = last;
} catch { /* Storage may be unavailable in private browsing. */ }
function freshGame() {
  return {stop:"store",day:1, time:480, cash:30, tutorial:"window", stock:{milk:0,berry:0,mango:1,ice:2},
    served:0, order:'waiting', tray:[], found:[]};
}
function loadGame(slot = activeSlot) {
  try { return JSON.parse(localStorage.getItem(saveKey(slot))); } catch { return null; }
}
function saveGame() {
  try { localStorage.setItem(saveKey(activeSlot), JSON.stringify(game)); return true; }
  catch { return false; }
}
let game = loadGame();
function recipe() { return recipes[game.served % recipes.length]; }
function shoppingList() {
  return recipes[0][3].filter(key => !game.stock[key]);
}
function act(action, key) {
  if (game.tutorial && ['accept','add','make','serve'].includes(action)) return '先去超市补充食材。';
  const [icon,name,price,needs] = recipe();
  const stock = game.stock;
  if (action === 'sleep') {
    if (game.day >= 99) return '已到第 99 天，本次体验结束。';
    game.day++;
    game.time = Number(key) * 60;
    return '早安，Mimi！新的一天开始了。';
  }
  if (game.time >= 1320 && action !== 'serve') return '打烊啦，回房车睡觉吧。';
  switch (action) {
    case 'buy': {
      const [,label,cost] = ingredients[key];
      if (game.tutorial && !shoppingList().includes(key)) return '先买齐第一单的食材。';
      if (game.cash < cost) return '余额不足。';
      game.cash -= cost;
      stock[key]++;
      game.time += 5;
      if (game.tutorial) {
        if (shoppingList().length) return '还差一份' + ingredients[shoppingList()[0]][1] + '。';
        delete game.tutorial;
        return '食材齐了！回房车，左滑到窗口开张吧。';
      }
      return label + ' × 1 已放入背包';
    }
    case 'accept':
      if (game.order !== 'waiting') return;
      game.order = 'mixing';
      return '点击下方食材放入料理碗。';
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
      game.time += 10;
      return name + '做好了，交给顾客吧！';
    case 'serve':
      if (game.order !== 'ready') return;
      game.cash += price;
      if (!game.found.includes(name)) game.found.push(name);
      game.served++;
      game.order = 'waiting';
      return '谢谢招待！收到 $' + price;
  }
}
