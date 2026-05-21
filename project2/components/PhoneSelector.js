import { store } from '../store.js';

export function renderPhoneSelector(container) {
  let hasRendered = false;
  
  // Local state for the filter
  let searchQuery = '';
  let minPrice = '';
  let maxPrice = '';
  let selectedIdToAdd = null;

  const formatPrice = (price) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price);

  const updateUI = () => {
    const selectedPhones = store.getSelectedPhones();
    let unselectedPhones = store.getUnselectedPhones();

    // Update count
    const countEl = container.querySelector('#selected-count');
    if (countEl) countEl.textContent = `${selectedPhones.length} / 5 Selected`;

    // Render Selected Phones Grid
    const selectedGrid = container.querySelector('#selected-phones-grid');
    if (selectedGrid) {
      selectedGrid.innerHTML = selectedPhones.map(phone => `
        <div class="selector-item card animate-fade-in" style="animation-duration: 0.3s;">
          ${selectedPhones.length > 2 ? `<button class="remove-btn" data-id="${phone.id}"><i data-lucide="x" style="width: 16px; height: 16px;"></i></button>` : ''}
          <div class="phone-img-wrapper" style="height: 150px; width: 100%; padding: 1rem;">
            <img src="${phone.image}" alt="${phone.name}" class="phone-img">
          </div>
          <h3 style="text-align: center; margin-top: 1rem; font-size: 1.1rem;">${phone.brand} ${phone.name}</h3>
        </div>
      `).join('');

      // Reattach remove events
      selectedGrid.querySelectorAll('.remove-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          store.removePhoneFromCompare(e.currentTarget.getAttribute('data-id'));
        });
      });
    }

    // Apply filters
    if (searchQuery) {
      unselectedPhones = unselectedPhones.filter(p => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        p.brand.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    if (minPrice) {
      unselectedPhones = unselectedPhones.filter(p => p.price >= parseInt(minPrice));
    }
    if (maxPrice) {
      unselectedPhones = unselectedPhones.filter(p => p.price <= parseInt(maxPrice));
    }

    // Update Dropdown List
    const dropdownEl = container.querySelector('#dropdown-list');
    if (dropdownEl) {
      if (unselectedPhones.length > 0) {
        dropdownEl.innerHTML = unselectedPhones.map(phone => `
          <div class="dropdown-option ${selectedIdToAdd === phone.id ? 'selected' : ''}" data-id="${phone.id}">
            <div style="font-weight: 500;">${phone.brand} ${phone.name}</div>
            <div style="font-size: 0.8rem; color: var(--text-muted);">${formatPrice(phone.price)}</div>
          </div>
        `).join('');

        // Attach select events
        dropdownEl.querySelectorAll('.dropdown-option').forEach(opt => {
          opt.addEventListener('click', () => {
            selectedIdToAdd = opt.getAttribute('data-id');
            updateUI();
          });
        });
      } else {
        dropdownEl.innerHTML = '<div style="padding: 1rem; text-align: center; color: var(--text-muted); font-size: 0.875rem;">No phones match your filters.</div>';
      }
    }

    // Update Button State & Panel visibility
    const addBtn = container.querySelector('#add-phone-btn');
    if (addBtn) addBtn.disabled = !selectedIdToAdd;

    const addPanel = container.querySelector('#add-phone-panel');
    const maxAlert = container.querySelector('#max-limit-alert');
    
    if (addPanel && maxAlert) {
      if (selectedPhones.length >= 5) {
        addPanel.style.display = 'none';
        maxAlert.style.display = 'flex';
      } else {
        addPanel.style.display = 'flex';
        maxAlert.style.display = 'none';
      }
    }
    
    if (window.lucide) window.lucide.createIcons();
  };

  const initialRender = () => {
    container.innerHTML = `
      <style>
        .dropdown-option {
          padding: 0.5rem 0.75rem;
          cursor: pointer;
          border-bottom: 1px solid var(--border-color);
          transition: background-color 0.2s, padding-left 0.2s;
        }
        .dropdown-option:last-child { border-bottom: none; }
        .dropdown-option:hover { background-color: var(--highlight-bg); padding-left: 1rem; }
        .dropdown-option.selected { background-color: rgba(59, 130, 246, 0.2); border-left: 3px solid var(--primary); padding-left: 1rem; }
        .custom-dropdown::-webkit-scrollbar { width: 4px; }
        .custom-dropdown::-webkit-scrollbar-thumb { background-color: var(--border-color); border-radius: 4px; }
      </style>
      <section class="section container">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
          <h2 class="section-title" style="margin-bottom: 0;">
            <i data-lucide="smartphone"></i> Select Phones to Compare
          </h2>
          <span id="selected-count" style="font-size: 0.875rem; color: var(--text-muted); font-weight: 500;">
            0 / 5 Selected
          </span>
        </div>
        <div class="selector-container">
          <div class="selector-grid">
            <div id="selected-phones-grid" style="display: contents;"></div>
            
            <div id="add-phone-panel" class="selector-item card" style="flex-direction: column; min-height: 250px; border-style: dashed; background: transparent; padding: 1rem;">
              <h4 style="margin-bottom: 1rem; text-align: center; color: var(--text-muted);">Add another phone</h4>
              <div style="display: flex; gap: 0.5rem; margin-bottom: 0.5rem;">
                <div style="position: relative; flex: 1;">
                  <i data-lucide="search" style="position: absolute; left: 8px; top: 8px; width: 16px; height: 16px; color: var(--text-muted);"></i>
                  <input type="text" id="phone-search" class="select-input" placeholder="Search phones..." style="padding-left: 32px; width: 100%;">
                </div>
              </div>
              <div style="display: flex; gap: 0.5rem; margin-bottom: 0.5rem;">
                <input type="number" id="min-price" class="select-input" placeholder="Min ₹" style="width: 50%;">
                <input type="number" id="max-price" class="select-input" placeholder="Max ₹" style="width: 50%;">
              </div>
              <div id="dropdown-list" class="custom-dropdown" style="flex: 1; border: 1px solid var(--border-color); border-radius: 0.5rem; overflow-y: auto; max-height: 150px; background: var(--bg-card); margin-bottom: 1rem;">
              </div>
              <button id="add-phone-btn" class="btn" style="width: 100%; justify-content: center;" disabled>
                <i data-lucide="plus"></i> Add to Compare
              </button>
            </div>

            <div id="max-limit-alert" class="selector-item card" style="display: none; flex-direction: column; justify-content: center; align-items: center; min-height: 250px; border-style: dashed; background: transparent; opacity: 0.5;">
              <i data-lucide="alert-circle" style="width: 32px; height: 32px; margin-bottom: 1rem; color: var(--text-muted);"></i>
              <p style="text-align: center; color: var(--text-muted);">Maximum of 5 phones can be compared at once.</p>
            </div>
          </div>
        </div>
      </section>
    `;

    // Attach static input events ONCE
    container.querySelector('#phone-search').addEventListener('input', (e) => {
      searchQuery = e.target.value;
      updateUI();
    });
    container.querySelector('#min-price').addEventListener('input', (e) => {
      minPrice = e.target.value;
      updateUI();
    });
    container.querySelector('#max-price').addEventListener('input', (e) => {
      maxPrice = e.target.value;
      updateUI();
    });
    container.querySelector('#add-phone-btn').addEventListener('click', () => {
      if (selectedIdToAdd) {
        store.addPhoneToCompare(selectedIdToAdd);
        selectedIdToAdd = null;
        searchQuery = '';
        minPrice = '';
        maxPrice = '';
        container.querySelector('#phone-search').value = '';
        container.querySelector('#min-price').value = '';
        container.querySelector('#max-price').value = '';
        updateUI();
      }
    });
  };

  if (!hasRendered) {
    const state = store.getState();
    if (state.isLoading) return;
    initialRender();
    updateUI();
    store.subscribe(() => {
      updateUI();
    });
    hasRendered = true;
  }
}
