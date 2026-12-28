const preview = document.querySelector('#mode-dialog');
for (const button of document.querySelectorAll('#start-screen nav button')) {
  button.addEventListener('click', () => {
    document.querySelector('#mode').textContent = button.textContent;
    preview.showModal();
  });
}

const enterShop = document.querySelector('#start-screen nav a');
const exitShop = document.querySelector('.exit-link');

function switchScreen(start) {
  if (start === document.body.classList.contains('on-start')) return;
  document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
  document.body.classList.toggle('on-start', start);
  document.title = 'Mimi’s Shop | ' + (start ? 'Start' : 'Menu');
  document.dispatchEvent(new Event(start ? 'shopexit' : 'shopenter'));
  window.scrollTo(0, 0);
}

for (const link of [enterShop, exitShop]) {
  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || location.protocol === 'file:') return;
    try {
      history.pushState(null, '', link.href);
    } catch {
      return; // Embedded previews may restrict history changes. Use the link normally.
    }
    event.preventDefault();
    switchScreen(link === exitShop);
  });
}
window.addEventListener('popstate', () => {
  switchScreen(location.pathname !== new URL(enterShop.href).pathname);
});
