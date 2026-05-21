import { store } from '../store.js';

export function renderComparisonTable(container) {
  let hasRendered = false;

  const getBestValues = (phones) => {
    return {
      price: Math.min(...phones.map(p => p.price)),
      ram: Math.max(...phones.map(p => p.ram)),
      storage: Math.max(...phones.map(p => p.storage)),
      camera: Math.max(...phones.map(p => p.camera)),
      battery: Math.max(...phones.map(p => p.battery)),
      refreshRate: Math.max(...phones.map(p => p.refreshRate)),
      displaySize: Math.max(...phones.map(p => p.displaySize)),
      chargerSpeed: Math.max(...phones.map(p => p.chargerSpeed)),
      antutuScore: Math.max(...phones.map(p => p.antutuScore)),
    };
  };

  const formatPrice = (price) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price);
  const formatNumber = (num) => new Intl.NumberFormat('en-IN').format(num);

  const getBadges = (phones, bestValues) => {
    const badges = {};
    phones.forEach(p => badges[p.id] = []);
    
    // Performance King
    const perfKing = phones.find(p => p.antutuScore === bestValues.antutuScore);
    if (perfKing) badges[perfKing.id].push({ text: 'Performance King', color: '#8b5cf6', icon: 'zap' });
    
    // Battery Monster
    const batMonster = phones.find(p => p.battery === bestValues.battery);
    if (batMonster) badges[batMonster.id].push({ text: 'Battery Monster', color: '#10b981', icon: 'battery-charging' });
    
    // Value Champion
    const valueChamp = phones.find(p => p.price === bestValues.price);
    if (valueChamp) badges[valueChamp.id].push({ text: 'Value Champion', color: '#f59e0b', icon: 'award' });

    return badges;
  };

  const render = () => {
    const state = store.getState();
    if (state.isLoading) return; // Don't render while loading

    const phones = store.getSelectedPhones();
    if (phones.length === 0) return;

    const bestValues = getBestValues(phones);
    const badges = getBadges(phones, bestValues);

    const headersHtml = phones.map(p => {
      const phoneBadges = badges[p.id].map(b => `
        <div style="display: inline-flex; align-items: center; gap: 4px; background: ${b.color}20; color: ${b.color}; padding: 2px 6px; border-radius: 4px; font-size: 0.7rem; font-weight: 600; margin-top: 4px;">
          <i data-lucide="${b.icon}" style="width: 12px; height: 12px;"></i> ${b.text}
        </div>
      `).join('');
      
      return `<th>
        <div class="phone-img-wrapper" style="width: 60px; height: 60px; padding: 0.25rem;">
          <img src="${p.image}" class="phone-img" alt="${p.name}">
        </div>
        <div style="font-size: 0.95rem; font-weight: 700; line-height: 1.2; margin-top: 0.5rem;">${p.brand}<br>${p.name}</div>
        <div style="display: flex; flex-direction: column; gap: 4px; align-items: center; justify-content: center; min-height: 30px;">
          ${phoneBadges}
        </div>
      </th>`;
    }).join('');
    
    // Rows
    const priceHtml = phones.map(p => `<td class="${p.price === bestValues.price ? 'best-value' : ''}">${formatPrice(p.price)}</td>`).join('');
    const ramHtml = phones.map(p => `<td class="${p.ram === bestValues.ram ? 'best-value' : ''}">${p.ram} GB</td>`).join('');
    const storageHtml = phones.map(p => `<td class="${p.storage === bestValues.storage ? 'best-value' : ''}">${p.storage} GB</td>`).join('');
    const cameraHtml = phones.map(p => `<td class="${p.camera === bestValues.camera ? 'best-value' : ''}">${p.camera} MP</td>`).join('');
    const batteryHtml = phones.map(p => `<td class="${p.battery === bestValues.battery ? 'best-value' : ''}">${p.battery} mAh</td>`).join('');
    const refreshRateHtml = phones.map(p => `<td class="${p.refreshRate === bestValues.refreshRate ? 'best-value' : ''}">${p.refreshRate} Hz</td>`).join('');
    const resolutionHtml = phones.map(p => `<td>${p.resolution}</td>`).join('');
    const displaySizeHtml = phones.map(p => `<td class="${p.displaySize === bestValues.displaySize ? 'best-value' : ''}">${p.displaySize}"</td>`).join('');
    const chargerInBoxHtml = phones.map(p => `<td>${p.chargerInBox}</td>`).join('');
    const chargerSpeedHtml = phones.map(p => `<td class="${p.chargerSpeed === bestValues.chargerSpeed ? 'best-value' : ''}">${p.chargerSpeed}W</td>`).join('');
    const backTypeHtml = phones.map(p => `<td>${p.backType}</td>`).join('');
    const screenTypeHtml = phones.map(p => `<td>${p.screenType}</td>`).join('');
    const ipRatingHtml = phones.map(p => `<td>${p.ipRating}</td>`).join('');
    const processorHtml = phones.map(p => `<td>${p.processor}</td>`).join('');
    const antutuHtml = phones.map(p => `<td class="${p.antutuScore === bestValues.antutuScore ? 'best-value' : ''}">${formatNumber(p.antutuScore)}</td>`).join('');

    container.innerHTML = `
      <section class="section container">
        <h2 class="section-title">
          <i data-lucide="scale"></i> Specifications Comparison
        </h2>
        <div class="table-wrapper animate-fade-in">
          <table class="comparison-table">
            <thead>
              <tr>
                <th class="sticky-header">Specification</th>
                ${headersHtml}
              </tr>
            </thead>
            <tbody>
              <tr><td>Price</td>${priceHtml}</tr>
              <tr><td>Processor</td>${processorHtml}</tr>
              <tr><td>AnTuTu Score</td>${antutuHtml}</tr>
              <tr><td>RAM</td>${ramHtml}</tr>
              <tr><td>Storage</td>${storageHtml}</tr>
              <tr><td>Camera</td>${cameraHtml}</tr>
              <tr><td>Battery</td>${batteryHtml}</tr>
              <tr><td>Charging Speed</td>${chargerSpeedHtml}</tr>
              <tr><td>Charger in Box</td>${chargerInBoxHtml}</tr>
              <tr><td>Display Size</td>${displaySizeHtml}</tr>
              <tr><td>Resolution</td>${resolutionHtml}</tr>
              <tr><td>Refresh Rate</td>${refreshRateHtml}</tr>
              <tr><td>Screen Type</td>${screenTypeHtml}</tr>
              <tr><td>Back Material</td>${backTypeHtml}</tr>
              <tr><td>IP Rating</td>${ipRatingHtml}</tr>
            </tbody>
          </table>
        </div>
      </section>
    `;

    if (window.lucide) window.lucide.createIcons();
  };

  if (!hasRendered) {
    store.subscribe(render);
    hasRendered = true;
  }
  render();
}
