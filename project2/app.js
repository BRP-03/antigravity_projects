import { store } from './store.js';
import { renderNavbar } from './components/Navbar.js';
import { renderPhoneSelector } from './components/PhoneSelector.js';
import { renderComparisonTable } from './components/ComparisonTable.js';
import { renderRadarChart } from './components/RadarChart.js';
import { renderRatingSection } from './components/RatingSection.js';
import { renderReviewSection } from './components/ReviewSection.js';

class App {
  constructor() {
    this.appElement = document.getElementById('app');
  }
    
  async initApp() {
    // Show global loading state
    this.appElement.innerHTML = `
      <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; font-family: var(--font-family); color: var(--text-main);">
        <i data-lucide="loader" class="spinner" style="width: 48px; height: 48px; animation: spin 1s linear infinite;"></i>
        <h2 style="margin-top: 1rem;">Loading Database...</h2>
      </div>
      <style>@keyframes spin { 100% { transform: rotate(360deg); } }</style>
    `;
    if (window.lucide) window.lucide.createIcons();

    await store.init();
    
    // Create layout containers
    this.createLayout();
    
    // Initialize components
    this.initComponents();
    
    // Subscribe to theme changes
    store.subscribe(() => {
      this.updateTheme();
    });
    
    // Set initial theme
    this.updateTheme();
  }

  createLayout() {
    this.appElement.innerHTML = `
      <div id="navbar-container"></div>
      
      <main>
        <!-- Hero Section -->
        <section class="section container" style="text-align: center; margin-bottom: 3rem;">
          <h1 style="font-size: 2.5rem; margin-bottom: 1rem; background: linear-gradient(to right, var(--primary), #8b5cf6); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">
            Find Your Perfect Smartphone
          </h1>
          <p style="color: var(--text-muted); font-size: 1.1rem; max-width: 600px; margin: 0 auto;">
            Compare specifications, visualize performance, and read user reviews.
          </p>
        </section>

        <div id="selector-container"></div>
        <div id="comparison-container"></div>
        <div id="radar-container"></div>
        <div id="rating-container"></div>
        <div id="review-container"></div>
      </main>

      <footer style="text-align: center; padding: 2rem 0; border-top: 1px solid var(--border-color); color: var(--text-muted); margin-top: 4rem;">
        <p>© 2026 PhoneCompare. All rights reserved.</p>
      </footer>
    `;
  }

  initComponents() {
    renderNavbar(document.getElementById('navbar-container'));
    renderPhoneSelector(document.getElementById('selector-container'));
    renderComparisonTable(document.getElementById('comparison-container'));
    renderRadarChart(document.getElementById('radar-container'));
    renderRatingSection(document.getElementById('rating-container'));
    renderReviewSection(document.getElementById('review-container'));
  }

  updateTheme() {
    const { theme } = store.getState();
    document.body.setAttribute('data-theme', theme);
  }
}

// Initialize the app when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', () => {
  const app = new App();
  app.initApp();
});
