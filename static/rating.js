(() => {
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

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

const rating = document.querySelector('#shop-rating');
const review = document.querySelector('#shop-review');
const comment = review.querySelector('textarea');
const clickKey = 'shopControlClicks';
const resumeKey = 'calculatorRatingResumeAt';
const pendingKey = 'shopPendingStars';
const cooldown = 10 * 60 * 1000;

function completed() {
  return JSON.parse(localStorage.getItem('shopReviews') || '[]')
    .some(entry => entry.stars && entry.comment?.trim());
}

const redemptionDialog = document.querySelector('#redeem-dialog');
redemptionDialog?.addEventListener('close', showPending);

function showPending() {
  if (document.body.classList.contains('on-start') || redemptionDialog?.open) return;
  if (rating.open || review.open || completed() ||
      Date.now() < Number(sessionStorage.getItem(resumeKey)) ||
      Number(sessionStorage.getItem(clickKey)) < 5) return;
  const dialog = localStorage.getItem(pendingKey) ? review : rating;
  dialog.querySelector('.feedback-error').hidden = true;
  if (dialog === rating) rating.querySelector('form').reset();
  document.dispatchEvent(new Event('feedbackopen'));
  dialog.showModal();
}

function deferFeedback() {
  sessionStorage.setItem(clickKey, '0');
  sessionStorage.setItem(resumeKey, Date.now() + cooldown);
}

for (const dialog of [rating, review]) {
  dialog.querySelector('button[type=button]').onclick = () => {
    deferFeedback();
    dialog.close();
  };
  dialog.addEventListener('cancel', deferFeedback);
}

rating.addEventListener('submit', event => {
  event.preventDefault();
  try {
    localStorage.setItem(pendingKey, event.target.elements.stars.value);
  } catch {
    rating.querySelector('.feedback-error').hidden = false;
    return;
  }
  rating.close();
  showPending();
});

comment.addEventListener('input', () => comment.setCustomValidity(''));
review.addEventListener('submit', event => {
  event.preventDefault();
  const text = comment.value.trim();
  if (!text) {
    comment.setCustomValidity('Please write a review.');
    comment.reportValidity();
    return;
  }
  const stars = Number(localStorage.getItem(pendingKey));
  if (!stars || completed()) return review.close();
  try {
    const reviews = JSON.parse(localStorage.getItem('shopReviews') || '[]');
    reviews.push({stars, comment: text});
    localStorage.setItem('shopReviews', JSON.stringify(reviews));
    localStorage.removeItem(pendingKey);
  } catch {
    review.querySelector('.feedback-error').hidden = false;
    return;
  }
  review.close();
  sessionStorage.removeItem(clickKey);
  showEffects(stars === 5);
});

document.addEventListener('click', event => {
  if (document.body.classList.contains('on-start')) return;
  if (rating.open || review.open || event.target.closest('.shop-feedback, #admin-panel, #admin-tab') ||
      !event.target.closest('button:enabled, a[href], input:enabled, select:enabled, textarea:enabled, [role="button"], #board') ||
      Date.now() < Number(sessionStorage.getItem(resumeKey)) || completed()) return;
  const count = Math.min(5, Number(sessionStorage.getItem(clickKey)) + 1);
  sessionStorage.setItem(clickKey, count);
  if (count === 5) setTimeout(showPending, 0);
}, true);

function syncFeedback() {
  if (completed() || Date.now() < Number(sessionStorage.getItem(resumeKey))) {
    rating.close();
    review.close();
    return;
  }
  if (localStorage.getItem(pendingKey)) rating.close();
  showPending();
}

document.addEventListener('shopenter', syncFeedback);
window.addEventListener('pageshow', syncFeedback);
window.addEventListener('storage', event => {
  if (event.key === 'shopReviews' || event.key === pendingKey) syncFeedback();
});
showPending();
})();
