// The exported site has no Flask server to handle form submissions.
(() => {
  const form = document.querySelector('main form');
  const output = document.querySelector('main output');
  const formula = document.querySelector('main code');
  form.addEventListener('submit', event => {
    event.preventDefault();
    const amount = form.elements.price.valueAsNumber;
    const score = form.elements.rating.valueAsNumber;
    const product = amount * score;
    if (!(amount > 0 && score >= 0 && score <= 5 && Number.isFinite(product))) {
      output.textContent = '—';
      formula.textContent = 'Check your price and rating.';
      return;
    }
    output.textContent = String(Math.trunc(product));
    formula.textContent = 'int(' + amount.toFixed(2) + ' × ' + score + ')';
  });
})();
