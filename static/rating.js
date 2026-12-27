const rating = document.querySelector('#rating');
const warning = document.querySelector('#error');
const dialog = document.querySelector('dialog');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const price = document.querySelector('#price');
const priceWarning = document.querySelector('#price-error');

function checkPrice() {
  const invalid = price.valueAsNumber <= 0;
  priceWarning.hidden = !invalid;
  price.setAttribute('aria-invalid', String(invalid));
  price.setCustomValidity(invalid ? 'Price must be greater than $0.' : '');
  if (invalid) shake(price);
}

function formatPrice() {
  if (Number.isFinite(price.valueAsNumber)) {
    price.value = Math.max(0, price.valueAsNumber).toFixed(2);
    price.defaultValue = price.value;
  }
  checkPrice();
}

price.addEventListener('input', event => {
  // With no minimum, the value attribute anchors the native 0.50 step.
  // Let a typed price like 6.25 establish its own starting point.
  if (event.inputType) {
    price.defaultValue = price.value;
    checkPrice();
  } else {
    formatPrice();
  }
});
price.addEventListener('change', formatPrice);
price.addEventListener('blur', formatPrice);
price.addEventListener('invalid', event => {
  if (price.valueAsNumber <= 0) {
    event.preventDefault();
    price.focus();
    checkPrice();
  }
});
checkPrice();

// Native limits suppress input events when the spinner hits a boundary.
const lower = Number(rating.min);
const upper = Number(rating.max);
rating.removeAttribute('min');
rating.removeAttribute('max');
let clearWarning;

function checkRating(event) {
  clearTimeout(clearWarning);
  const value = rating.valueAsNumber;
  const outside = value < lower || value > upper;
  const stepped = outside && event?.type === 'input' && !event.inputType;
  if (stepped) {
    rating.value = String(value < lower ? lower : upper);
    clearWarning = setTimeout(checkRating, 2000);
  }
  warning.hidden = !outside;
  rating.setAttribute('aria-invalid', String(outside));
  rating.setCustomValidity(outside && !stepped ? warning.textContent : '');
  if (outside) shake(rating);
}

function shake(field) {
  if (!reduced.matches) {
    field.animate([0, -4, 4, -3, 3, 0].map(x => ({
      transform: 'translateX(' + x + 'px)'
    })), 320);
  }
}
rating.addEventListener('input', checkRating);
rating.addEventListener('invalid', event => {
  if (rating.validity.customError) {
    event.preventDefault();
    rating.focus();
    checkRating();
  }
});
checkRating();

function showEffects(happy) {
  const layer = document.querySelector('#effects');
  const count = reduced.matches ? 15 : 100;
  for (let i = 0; i < count; i++) {
    const icon = document.createElement('span');
    const burst = happy && i % 3 === 0;
    icon.textContent = happy ? (burst ? '🎆' : '🎈') : '😭';
    icon.style.left = Math.random() * 96 + '%';
    icon.style.fontSize = (burst ? 54 : 24) + Math.random() * 30 + 'px';
    layer.append(icon);
    if (reduced.matches || burst) {
      icon.style.top = Math.random() * 90 + '%';
    } else {
      icon.style.top = happy ? '105%' : '-80px';
    }
    const frames = reduced.matches ? [{opacity: 1}, {opacity: 0}]
      : burst ? [{transform:'scale(0)'}, {transform:'scale(1.4)'}, {opacity:0}]
      : [{transform:'translateY(0)'}, {transform:happy ? 'translateY(-125vh)' : 'translateY(125vh)'}];
    icon.animate(frames, {
      delay: reduced.matches ? 0 : Math.random() * 2200,
      duration: reduced.matches ? 1500 : burst ? 1100 : 2000 + Math.random() * 900,
      fill: 'both'
    }).onfinish = () => icon.remove();
  }
}

// Keep the fifth click pending across form submissions until the dialog closes.
const clickKey = 'calculatorClicks';
const resumeKey = 'calculatorRatingResumeAt';
const cooldown = 10 * 60 * 1000;

dialog.addEventListener('close', () => {
  sessionStorage.setItem(clickKey, '0');
  sessionStorage.setItem(resumeKey, Date.now() + cooldown);
  if (/^[1-5]$/.test(dialog.returnValue)) showEffects(dialog.returnValue === '5');
});

function showPendingRating() {
  if (sessionStorage.getItem(clickKey) === '5' && !dialog.open) {
    dialog.returnValue = '';
    dialog.showModal();
  }
}

document.addEventListener('click', event => {
  if (!event.detail || dialog.open || Date.now() < Number(sessionStorage.getItem(resumeKey))) return;
  // The old one-time 'done' marker starts a fresh round.
  const clicks = Number(sessionStorage.getItem(clickKey)) || 0;
  if (clicks < 5) sessionStorage.setItem(clickKey, clicks + 1);
  showPendingRating();
});

window.addEventListener('pageshow', showPendingRating);
showPendingRating();
