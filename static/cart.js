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

  // Keep hidden cart images inert until the item is displayed or previewed.
  function productPhoto(row) {
    const template = row.querySelector('template');
    if (template) template.replaceWith(template.content);
    return row.querySelector('.product');
  }

  function render() {
    total = 0;
    let count = 0;
    for (const row of rows) {
      const qty = quantities[row.dataset.item] || 0;
      row.hidden = !qty;
      if (!qty) continue;
      if (cart.open) productPhoto(row);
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
      const state = shopState.read();
      saved = state.items;
      document.querySelector('#balance').textContent = (state.cents / 100).toFixed(2);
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
    for (const row of rows) {
      if (!row.hidden) productPhoto(row);
    }
    cart.showModal();
  });
  const picker = document.querySelector('#add-item');
  const less = picker.querySelector('#add-less');
  const confirm = picker.querySelector('#add-confirm');
  const flavor = picker.querySelector('#add-flavor');
  const detail = document.querySelector('#detail-flavor');
  function choose(field, value) {
    const options = field.querySelectorAll('button');
    let label = 'Choose a flavor';
    for (const option of options) {
      const current = option.value === value;
      option.setAttribute('aria-pressed', current);
      if (current) label = option.textContent;
    }
    field.dataset.value = value;
    field.querySelector('summary b').textContent = label;
    field.open = false;
    const add = field === flavor ? confirm : document.querySelector('main [data-add]');
    const row = rows.find(row => row.dataset.item === value);
    if (row) {
      const photo = productPhoto(row).cloneNode(true);
      if (field === detail) document.querySelector('main .product').replaceWith(photo);
      else picker.querySelector('#add-preview').replaceChildren(photo);
    }
    add.disabled = !value;
  }

  for (const field of [detail, flavor].filter(Boolean)) {
    const summary = field.querySelector('summary');
    field.addEventListener('click', event => {
      if (!event.target.matches('button')) return;
      choose(field, event.target.value);
      summary.focus({preventScroll:true});
    });
    field.addEventListener('keydown', event => {
      if (event.key === 'Escape' && field.open) {
        event.preventDefault();
        field.open = false;
        summary.focus();
      }
    });
    document.addEventListener('click', event => {
      if (!field.contains(event.target)) field.open = false;
    }, true);
  }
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
    const item = flavor.parentElement.hidden ? selected.dataset.item : flavor.dataset.value;
    if (!item) return;
    if (detail && !flavor.parentElement.hidden) choose(detail, item);
    change(item, amount);
    picker.close();
  });

  for (const button of document.querySelectorAll('[data-add]')) {
    button.addEventListener('click', event => {
      event.stopPropagation();
      const product = button.dataset.add;
      selected = rows.find(row => row.dataset.product === product);
      picker.querySelector('#add-name').textContent = selected.dataset.name;
      const hasFlavors = !!flavor.querySelector('button[data-product="' + product + '"]');
      flavor.parentElement.hidden = !hasFlavors;
      const preview = picker.querySelector('#add-preview');
      preview.hidden = !hasFlavors;
      if (hasFlavors) {
        const cover = button.closest('.menu-item, main').querySelector('.product');
        preview.replaceChildren(cover.cloneNode(true));
        picker.querySelector('#add-flavor-title').textContent =
          product === 'peach' ? 'Slush flavor' : product === 'matcha-scoop' ? 'Ice cream flavor' : product === 'milkshake' ? 'Milkshake flavor' : 'Chocolate type';
        for (const option of flavor.querySelectorAll('button')) {
          option.hidden = option.dataset.product !== product;
        }
        choose(flavor, detail?.dataset.value || '');
      } else confirm.disabled = false;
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
        checkout.querySelector('#order-wallet').textContent = money(state.cents);
        checkout.querySelector('#order-left').textContent = money(left);
        checkout.querySelector('#order-after').hidden = left < 0;
        if (left < 0) {
          status.textContent = 'You need ' + money(-left) + ' more.';
        } else {
          pay.hidden = false;
          review = {snapshot: JSON.stringify(state), left};
        }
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
      status.textContent = 'Payment failed. Your balance is unchanged.';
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
