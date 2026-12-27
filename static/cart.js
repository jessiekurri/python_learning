(() => {
  const cart = document.querySelector('#cart');
  const open = document.querySelector('#cart-open');
  const rows = [...cart.querySelectorAll('[data-item]')];
  const key = 'jessies-shop.cart.v1';
  const money = cents => '$' + (cents / 100).toFixed(2);
  let quantities = {};

  function render() {
    let total = 0;
    let count = 0;
    for (const row of rows) {
      const qty = quantities[row.dataset.item] || 0;
      row.hidden = !qty;
      if (!qty) continue;
      const subtotal = qty * Number(row.dataset.cents);
      row.querySelector('.quantity').textContent = qty;
      row.querySelector('.subtotal').textContent = money(subtotal);
      row.querySelector('[data-action=minus]').disabled = qty === 1;
      count += qty;
      total += subtotal;
    }
    open.querySelector('b').textContent = count;
    cart.querySelector('#cart-empty').hidden = count > 0;
    cart.querySelector('#cart-total').textContent = money(total);
  }

  function load() {
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(key));
    } catch {
      render();
      return;
    }
    quantities = {};
    for (const row of rows) {
      const id = row.dataset.item;
      const qty = saved?.[id];
      if (Number.isSafeInteger(qty) && qty > 0) quantities[id] = qty;
    }
    render();
  }

  function change(id, delta) {
    const qty = (quantities[id] || 0) + delta;
    if (delta && qty > 0) quantities[id] = qty;
    else delete quantities[id];
    try {
      localStorage.setItem(key, JSON.stringify(quantities));
    } catch {
      // Keep the cart usable on this page if storage is unavailable.
    }
    render();
  }

  open.addEventListener('click', event => {
    event.stopPropagation();
    cart.showModal();
  });
  const picker = document.querySelector('#add-item');
  const less = picker.querySelector('#add-less');
  const confirm = picker.querySelector('#add-confirm');
  let selected;
  let amount;

  function setAmount(value) {
    amount = Math.max(1, value);
    less.disabled = amount === 1;
    picker.querySelector('#add-count').textContent = amount;
    confirm.textContent = 'Add to cart · ' + money(amount * Number(selected.dataset.cents));
  }

  picker.addEventListener('click', event => event.stopPropagation());
  less.addEventListener('click', () => setAmount(amount - 1));
  picker.querySelector('#add-more').addEventListener('click', () => setAmount(amount + 1));
  picker.querySelector('#add-cancel').addEventListener('click', () => picker.close());
  confirm.addEventListener('click', () => {
    change(selected.dataset.item, amount);
    picker.close();
  });

  for (const button of document.querySelectorAll('[data-add]')) {
    button.addEventListener('click', event => {
      event.stopPropagation();
      selected = rows.find(row => row.dataset.item === button.dataset.add);
      picker.querySelector('#add-name').textContent = selected.querySelector('b').textContent;
      setAmount(1);
      picker.showModal();
    });
  }
  cart.addEventListener('click', event => {
    event.stopPropagation();
    const button = event.target.closest('button');
    if (!button) return;
    if (button.id === 'cart-close' || button.id === 'cart-back') {
      cart.close();
      return;
    }
    const row = button.closest('[data-item]');
    change(row.dataset.item, {minus: -1, plus: 1, remove: 0}[button.dataset.action]);
  });
  window.addEventListener('storage', load);
  window.addEventListener('pageshow', load);
  load();
})();
