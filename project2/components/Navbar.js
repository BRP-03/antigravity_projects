import { store } from '../store.js';

export function renderNavbar(container) {
  const render = () => {
    const state = store.getState();
    const isDark = state.theme === 'dark';
    
    container.innerHTML = `
      <header class="header animate-fade-in">
        <div class="container navbar">
          <div class="logo">
            <i data-lucide="smartphone"></i>
            PhoneCompare
          </div>
          <button id="theme-toggle" class="btn btn-outline">
            <i data-lucide="${isDark ? 'sun' : 'moon'}"></i>
            ${isDark ? 'Light Mode' : 'Dark Mode'}
          </button>
        </div>
      </header>
    `;

    // Re-initialize lucide icons for newly added HTML
    if (window.lucide) {
      window.lucide.createIcons();
    }

    // Attach events
    const themeBtn = container.querySelector('#theme-toggle');
    themeBtn.addEventListener('click', () => {
      store.toggleTheme();
    });
  };

  render();
  store.subscribe(render);
}
