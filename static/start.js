const preview = document.querySelector('dialog');
for (const button of document.querySelectorAll('nav button')) {
  button.addEventListener('click', () => {
    document.querySelector('#mode').textContent = button.textContent;
    preview.showModal();
  });
}
