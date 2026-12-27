(() => {
  const wallet = document.querySelector('#wallet');
  const coins = document.querySelector('#coins');
  const balance = document.querySelector('#balance');
  const error = document.querySelector('#wallet-error');

  function load() {
    try {
      balance.textContent = (shopState.read().cents / 100).toFixed(2);
    } catch {
      error.textContent = 'Enable browser storage to save your balance.';
    }
  }

  document.querySelector('#wallet-open').addEventListener('click', event => {
    event.stopPropagation();
    error.textContent = '';
    load();
    coins.value = balance.textContent;
    wallet.showModal();
    coins.select();
  });
  wallet.addEventListener('click', event => event.stopPropagation());
  document.querySelector('#wallet-cancel').addEventListener('click', () => wallet.close());
  document.querySelector('#wallet-form').addEventListener('submit', event => {
    event.preventDefault();
    const amount = coins.valueAsNumber;
    if (!(amount >= 0) || !Number.isSafeInteger(Math.round(amount * 100)) ||
        Number(amount.toFixed(2)) !== amount) {
      error.textContent = 'Enter a nonnegative balance with up to two decimal places.';
      return;
    }
    try {
      shopState.save({...shopState.read(), cents: Math.round(amount * 100)});
    } catch {
      error.textContent = 'Could not save. Please enable browser storage.';
      return;
    }
    load();
    wallet.close();
  });
  window.addEventListener('shopchange', load);
  window.addEventListener('storage', load);
  window.addEventListener('pageshow', load);
  load();
})();
