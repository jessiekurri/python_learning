// Reset only the admin panel. The shop resumes its paused ad and countdown on return.
function resetAdminPanel() {
  sessionStorage.removeItem('jessies-shop.admin-layout');
}
resetAdminPanel();
window.addEventListener('pageshow', event => {
  if (event.persisted) resetAdminPanel();
});

const preview = document.querySelector('dialog');
for (const button of document.querySelectorAll('nav button')) {
  button.addEventListener('click', () => {
    document.querySelector('#mode').textContent = button.textContent;
    preview.showModal();
  });
}
