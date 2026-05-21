import { store } from '../store.js';

export function renderReviewSection(container) {
  let hasRendered = false;

  const render = () => {
    const phones = store.getSelectedPhones();
    if (phones.length === 0) return;

    // Collect all reviews from selected phones
    const allReviews = [];
    phones.forEach(p => {
      p.reviews.forEach(r => {
        allReviews.push({ ...r, phoneName: p.name });
      });
    });

    // Sort newest first
    allReviews.sort((a, b) => new Date(b.date) - new Date(a.date));

    const optionsHtml = phones.map(p => `<option value="${p.id}">${p.name}</option>`).join('');

    const reviewsHtml = allReviews.length > 0 
      ? allReviews.map(r => {
          const dateStr = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(r.date));
          const likeCount = r.likes || 0;
          const isLiked = r.userLiked ? 'liked' : '';
          const heartFill = r.userLiked ? 'fill="#ec4899" color="#ec4899"' : 'fill="none"';
          
          return `
            <div class="review-item animate-fade-in">
              <div class="review-phone">${r.phoneName}</div>
              <div class="review-header">
                <div class="review-author-info">
                  <span class="review-author">${r.author || 'Anonymous'}</span>
                  <span class="review-date">${dateStr}</span>
                </div>
                <div class="review-actions">
                  <button class="like-btn ${isLiked}" data-review-id="${r.id}" data-phone-id="${r.phoneId}">
                    <i data-lucide="heart" style="width: 16px; height: 16px;" ${heartFill}></i>
                    <span>${likeCount > 0 ? likeCount : ''}</span>
                  </button>
                </div>
              </div>
              <div style="color: var(--text-main); line-height: 1.5;">${r.text}</div>
            </div>
          `;
        }).join('')
      : `<div style="text-align: center; color: var(--text-muted); padding: 2rem;">No reviews yet. Be the first to review!</div>`;

    container.innerHTML = `
      <section class="section container">
        <h2 class="section-title">
          <i data-lucide="message-square"></i> User Reviews
        </h2>
        <div class="reviews-container card">
          <div>
            <h3 style="margin-bottom: 1.5rem; color: var(--primary);">Write a Review</h3>
            <form id="review-form" class="review-form">
              <div class="form-group">
                <label for="review-phone" style="font-weight: 500;">Select Phone</label>
                <select id="review-phone" class="form-control" required>
                  ${optionsHtml}
                </select>
              </div>
              <div class="form-group">
                <label for="review-name" style="font-weight: 500;">Your Name (Optional)</label>
                <input type="text" id="review-name" class="form-control" placeholder="Enter your name">
              </div>
              <div class="form-group">
                <label for="review-text" style="font-weight: 500;">Review</label>
                <textarea id="review-text" class="form-control" rows="4" placeholder="Share your experience with this phone..." required></textarea>
              </div>
              <button type="submit" class="btn" style="width: 100%; justify-content: center; margin-top: 0.5rem; font-size: 1.05rem;">
                <i data-lucide="send"></i> Post Review
              </button>
            </form>
          </div>
          <div>
            <h3 style="margin-bottom: 1.5rem;">Recent Reviews <span style="font-size: 1rem; color: var(--text-muted); font-weight: normal;">(${allReviews.length})</span></h3>
            <div class="review-list">
              ${reviewsHtml}
            </div>
          </div>
        </div>
      </section>
    `;

    if (window.lucide) window.lucide.createIcons();

    // Attach events
    const form = container.querySelector('#review-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const phoneId = form.querySelector('#review-phone').value;
        const author = form.querySelector('#review-name').value;
        const text = form.querySelector('#review-text').value;

        store.addReview(phoneId, { author, text });
      });
    }

    // Like buttons
    const likeBtns = container.querySelectorAll('.like-btn');
    likeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const reviewId = parseInt(btn.getAttribute('data-review-id'));
        const phoneId = btn.getAttribute('data-phone-id');
        store.likeReview(phoneId, reviewId);
      });
    });
  };

  if (!hasRendered) {
    store.subscribe(render);
    hasRendered = true;
  }
  render();
}
