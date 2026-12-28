(() => {
  const search = document.querySelector('#product-search');
  const filters = document.querySelectorAll('.menu-tools nav button');
  const empty = document.querySelector('#no-results');
  const aliases = {
    milkshake: '奶昔 草莓 巧克力 蜜桃 香草 黑巧克力 milk shake strawberry chocolate peach vanilla dark',
    cheesecake: '原味芝士蛋糕 起司蛋糕 奶酪蛋糕 cheese cake',
    dango: '三色团子 三菜团子 团子 rice dumplings three color',
    chocolate: 'dark milk white 巧克力 黑巧 白巧 牛奶巧克力',
    'coconut-mango': '杨枝甘露 芒果椰子 喜茶',
    latte: '冰拿铁 咖啡 coffee',
    matcha: '冰抹茶拿铁',
    'coffee-ice': '哈根达斯 咖啡冰淇淋 冰激凌',
    peach: '桃子芒果冰沙 蜜桃 西瓜 草莓 菠萝 青苹果 葡萄 watermelon strawberry peach mango pineapple green apple grape',
    'coconut-jelly': '椰果 椰子冻 nata de coco',
    'matcha-scoop': '抹茶冰淇淋 冰激凌 甜筒 芒果 香芋 草莓 香草 咖啡 巧克力 mango matcha taro strawberry vanilla coffee chocolate',
    cappuccino: '卡布奇诺 咖啡 coffee',
    'tiramisu-cup': '提拉米苏杯'
  };
  const normalize = text => text.toLowerCase().normalize('NFD')
    .replace(/\p{M}/gu, '').replace(/[-\s]+/g, ' ').trim();
  const products = [...document.querySelectorAll('#menu .menu-item')].map(card => {
    const id = card.querySelector('[data-add]').dataset.add;
    const name = card.querySelector('strong').textContent;
    const category = card.querySelector('a').dataset.category;
    return {card, category, text: normalize(name + ' ' + (aliases[id] || ''))};
  });
  let choice = 'All';
  const adminCommand = 'jessie';

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  function filterProducts(event) {
    const terms = normalize(search.value).split(' ');
    let matches = 0;
    let previousIndex = 0;
    for (const {card, category, text} of products) {
      const inCategory = choice === 'All' || choice === category;
      const oldIndex = card.hidden ? -1 : previousIndex++;
      const visible = inCategory && terms.every(term => text.includes(term));
      if (card.hidden === visible) card.hidden = !visible;
      if (!visible) continue;
      // CSS handles newly visible cards. Soften cards moving to a new grid slot too.
      if (!reducedMotion.matches && oldIndex >= 0 && (event?.persisted || oldIndex !== matches)) {
        const start = event?.persisted ? 0 : Math.min(.35, Number(getComputedStyle(card).opacity));
        card.animate([{opacity: start}, {opacity: 1}], {duration: 420, easing: 'ease-out'});
      }
      matches++;
    }
    empty.hidden = matches > 0;
  }

  for (const button of filters) {
    button.addEventListener('click', () => {
      choice = button.textContent;
      for (const option of filters) option.setAttribute('aria-pressed', option === button);
      filterProducts();
    });
  }
  search.addEventListener('input', filterProducts);
  search.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing || search.value !== adminCommand) return;
    event.preventDefault();
    search.blur();
    search.value = '';
    filterProducts();
    document.dispatchEvent(new Event('openadmin'));
  });
  window.addEventListener('pageshow', filterProducts);
  filterProducts();
})();
