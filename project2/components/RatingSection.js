import { store } from '../store.js';

export function renderRatingSection(container) {
  let hasRendered = false;

  const renderStars = (rating) => {
    let starsHtml = '';
    for (let i = 1; i <= 5; i++) {
      if (i <= Math.round(rating)) {
        starsHtml += `<i data-lucide="star" class="star filled" style="width: 20px; height: 20px;"></i>`;
      } else {
        starsHtml += `<i data-lucide="star" class="star" style="width: 20px; height: 20px;"></i>`;
      }
    }
    return starsHtml;
  };

  const renderInteractiveStars = (phoneId) => {
    let starsHtml = '';
    for (let i = 1; i <= 5; i++) {
      starsHtml += `<button class="star-btn" data-phone="${phoneId}" data-val="${i}" style="background: none; border: none; padding: 0; cursor: pointer; transition: transform 0.2s; outline: none;" onmousedown="this.style.transform='scale(0.8)'" onmouseup="this.style.transform='scale(1)'" onmouseleave="this.style.transform='scale(1)'">
        <i data-lucide="star" class="star" style="width: 28px; height: 28px;"></i>
      </button>`;
    }
    return starsHtml;
  };

  const render = () => {
    const phones = store.getSelectedPhones();
    if (phones.length === 0) return;

    const ratingsHtml = phones.map(p => `
      <div class="card rating-card animate-fade-in">
        <h3 style="margin-bottom: 0.5rem; font-size: 1.25rem;">${p.name}</h3>
        <div style="font-size: 2.5rem; font-weight: 700; color: var(--primary); text-shadow: 0 2px 10px rgba(59, 130, 246, 0.2);">
          ${p.averageRating.toFixed(1)}
        </div>
        <div class="stars" style="margin-bottom: 0.25rem;">
          ${renderStars(p.averageRating)}
        </div>
        <div style="color: var(--text-muted); font-size: 0.875rem; margin-bottom: 1.5rem;">
          Based on <strong>${p.totalRatings}</strong> real users
        </div>
        
        <div style="border-top: 1px solid var(--border-color); width: 100%; padding-top: 1.25rem;">
          <div style="font-size: 0.9rem; font-weight: 500; margin-bottom: 0.75rem;">Tap to rate this phone</div>
          <div class="stars stars-interactive" id="rate-${p.id}" style="justify-content: center; gap: 0.5rem;">
            ${renderInteractiveStars(p.id)}
          </div>
        </div>
      </div>
    `).join('');

    container.innerHTML = `
      <section class="section container">
        <h2 class="section-title">
          <i data-lucide="star"></i> User Ratings
        </h2>
        <div class="ratings-grid">
          ${ratingsHtml}
        </div>
      </section>
    `;

    if (window.lucide) window.lucide.createIcons();

    // Attach interactive stars events
    const interactiveStarsGroups = container.querySelectorAll('.stars-interactive');
    interactiveStarsGroups.forEach(group => {
      const starBtns = Array.from(group.querySelectorAll('.star-btn'));
      
      starBtns.forEach(btn => {
        const starIcon = btn.querySelector('.lucide-star') || btn.querySelector('.star');
        
        btn.addEventListener('mouseover', () => {
          const val = parseInt(btn.getAttribute('data-val'));
          starBtns.forEach((b, idx) => {
            const icon = b.querySelector('.lucide-star') || b.querySelector('.star');
            if (icon) {
              if (idx < val) icon.classList.add('hovered');
              else icon.classList.remove('hovered');
            }
          });
        });
        
        btn.addEventListener('mouseleave', () => {
          starBtns.forEach(b => {
            const icon = b.querySelector('.lucide-star') || b.querySelector('.star');
            if (icon) icon.classList.remove('hovered');
          });
        });

        btn.addEventListener('click', () => {
          const val = parseInt(btn.getAttribute('data-val'));
          const phoneId = btn.getAttribute('data-phone');
          
          // Add a little pop effect
          const icon = btn.querySelector('.lucide-star') || btn.querySelector('.star');
          if (icon) {
            icon.style.transform = 'scale(1.2)';
            setTimeout(() => icon.style.transform = 'scale(1)', 150);
          }
          
          store.addRating(phoneId, val);
        });
      });
    });
  };

  if (!hasRendered) {
    store.subscribe(render);
    hasRendered = true;
  }
  render();
}
