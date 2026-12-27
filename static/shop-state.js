// Keep the balance and cart in one record so checkout needs one storage write.
const shopState = (() => {
  const key = 'jessies-shop.state.v2';
  function read() {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
    // Carry over existing visitors' data on the first save.
    const coins = Number(localStorage.getItem('jessies-shop.wallet.v1'));
    return {
      cents: Math.round(coins * 100),
      items: JSON.parse(localStorage.getItem('jessies-shop.cart.v1')) || {}
    };
  }

  function save(state) {
    localStorage.setItem(key, JSON.stringify(state));
    window.dispatchEvent(new Event('shopchange'));
  }

  return {read, save};
})();
