(() => {
  const cart = document.querySelector('#cart');
  const open = document.querySelector('#cart-open');
  const rows = [...cart.querySelectorAll('[data-item]')];
  const checkout = document.querySelector('#checkout');
  const pay = checkout.querySelector('#order-pay');
  const status = checkout.querySelector('#order-status');
  let total = 0;
  let review = null;
  const money = cents => '$' + (cents / 100).toFixed(2);
  let quantities = {};

  function render() {
    total = 0;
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
    cart.querySelector('#checkout-open').hidden = count === 0;
    cart.querySelector('#cart-total').textContent = money(total);
  }

  function load() {
    let saved;
    try {
      saved = shopState.read().items;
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
      shopState.save({...shopState.read(), items: quantities});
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
    if (button.id === 'checkout-open') {
      startCheckout();
      return;
    }
    const row = button.closest('[data-item]');
    change(row.dataset.item, {minus: -1, plus: 1, remove: 0}[button.dataset.action]);
  });
  const coins = cents => (cents / 100).toFixed(2) + ' coins';

  function startCheckout() {
    review = null;
    checkout.querySelector('#checkout-title').textContent = 'Checkout';
    checkout.querySelector('#order-cancel').textContent = 'Cancel';
    checkout.querySelector('#order-total').textContent = money(total);
    checkout.querySelector('#order-wallet').textContent = '—';
    checkout.querySelector('#order-after').hidden = true;
    pay.hidden = true;
    status.textContent = '';
    try {
      const state = shopState.read();
      if (!Number.isSafeInteger(total) || total <= 0 ||
          !Number.isSafeInteger(state.cents) || state.cents < 0) {
        status.textContent = 'Please check your cart and wallet.';
      } else if (rows.some(row => {
        const id = row.dataset.item;
        return (state.items[id] || 0) !== (quantities[id] || 0);
      })) {
        status.textContent = 'Your cart changed. Please review it again.';
        load();
      } else {
        const left = state.cents - total;
        checkout.querySelector('#order-wallet').textContent = coins(state.cents);
        checkout.querySelector('#order-left').textContent = coins(left);
        checkout.querySelector('#order-after').hidden = left < 0;
        if (left < 0) status.textContent = 'You need ' + coins(-left) + ' more.';
        pay.textContent = left < 0 ? 'Edit wallet' : 'Pay now';
        pay.hidden = false;
        review = {snapshot: JSON.stringify(state), left};
      }
    } catch {
      status.textContent = 'Enable browser storage to check out.';
    }
    checkout.showModal();
  }

  checkout.addEventListener('click', event => event.stopPropagation());
  checkout.querySelector('#order-cancel').addEventListener('click', () => checkout.close());
  pay.addEventListener('click', () => {
    if (!review) return;
    if (review.left < 0) {
      checkout.close();
      document.querySelector('#wallet-open').click();
      return;
    }
    const {snapshot, left} = review;
    review = null;
    pay.hidden = true;
    try {
      if (JSON.stringify(shopState.read()) !== snapshot) {
        status.textContent = 'Your wallet or cart changed. Please check out again.';
        load();
        return;
      }
      shopState.save({cents: left, items: {}});
    } catch {
      status.textContent = 'Payment failed. Your coins were not deducted.';
      return;
    }
    cart.close();
    checkout.querySelector('#checkout-title').textContent = 'Payment successful';
    checkout.querySelector('#order-cancel').textContent = 'Done';
  });
  window.addEventListener('shopchange', load);
  window.addEventListener('storage', load);
  window.addEventListener('pageshow', load);
  load();
})();
