// Exit ends the overlay session only. Keep saved progress and the ad preference.
function resetShopOverlays() {
  sessionStorage.removeItem('jessies-shop.admin-layout');
  sessionStorage.removeItem('jessies-shop.paused-cat-ad');
  sessionStorage.removeItem('catRemaining30');
}
resetShopOverlays();
window.addEventListener('pageshow', event => {
  if (event.persisted) resetShopOverlays();
});

const preview = document.querySelector('dialog');
for (const button of document.querySelectorAll('nav button')) {
  button.addEventListener('click', () => {
    document.querySelector('#mode').textContent = button.textContent;
    preview.showModal();
  });
}
