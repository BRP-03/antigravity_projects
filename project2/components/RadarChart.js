import { store } from '../store.js';

let chartInstance = null;

export function renderRadarChart(container) {
  let hasRendered = false;

  const chartColors = [
    'rgba(59, 130, 246, 0.8)', // blue
    'rgba(139, 92, 246, 0.8)', // purple
    'rgba(16, 185, 129, 0.8)', // green
    'rgba(245, 158, 11, 0.8)', // amber
    'rgba(236, 72, 153, 0.8)'  // pink
  ];

  const render = () => {
    const state = store.getState();
    if (state.isLoading) return;

    const phones = store.getSelectedPhones();
    if (phones.length === 0) {
      if (chartInstance) {
        chartInstance.destroy();
        chartInstance = null;
      }
      container.innerHTML = '';
      return;
    }

    if (!document.getElementById('radar-canvas-container')) {
      container.innerHTML = `
        <section class="section container">
          <h2 class="section-title">
            <i data-lucide="pie-chart"></i> Performance Radar
          </h2>
          <div class="card animate-fade-in" style="display: flex; justify-content: center; align-items: center; padding: 2rem;">
            <div id="radar-canvas-container" style="position: relative; height: 400px; width: 100%; max-width: 600px;">
              <canvas id="phone-radar-chart"></canvas>
            </div>
          </div>
        </section>
      `;
      if (window.lucide) window.lucide.createIcons();
    }

    const canvas = document.getElementById('phone-radar-chart');
    if (!canvas) return;

    // Calculate normalized scores (0-100)
    // We normalize against the max in the current dataset to stretch the graph
    const allPhones = state.phones;
    const maxAntutu = Math.max(...allPhones.map(p => p.antutuScore));
    const maxBattery = Math.max(...allPhones.map(p => p.battery));
    const maxCamera = Math.max(...allPhones.map(p => p.camera));
    const maxRefresh = Math.max(...allPhones.map(p => p.refreshRate));
    const maxCharge = Math.max(...allPhones.map(p => p.chargerSpeed));

    const datasets = phones.map((p, index) => {
      const color = chartColors[index % chartColors.length];
      return {
        label: p.name,
        data: [
          (p.antutuScore / maxAntutu) * 100,
          (p.battery / maxBattery) * 100,
          (p.camera / maxCamera) * 100,
          (p.refreshRate / maxRefresh) * 100,
          (p.chargerSpeed / maxCharge) * 100
        ],
        backgroundColor: color.replace('0.8', '0.2'),
        borderColor: color.replace('0.8', '1'),
        pointBackgroundColor: color.replace('0.8', '1'),
        borderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6
      };
    });

    const isDarkMode = state.theme === 'dark';
    const gridColor = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
    const textColor = isDarkMode ? '#e2e8f0' : '#1e293b';

    const config = {
      type: 'radar',
      data: {
        labels: ['Raw Performance', 'Battery Capacity', 'Camera Specs', 'Display Fluidity', 'Charging Speed'],
        datasets: datasets
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: textColor, font: { family: 'Inter', size: 13 } }
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const metric = context.label;
                const phone = phones[context.datasetIndex];
                if (metric === 'Raw Performance') return ` ${phone.name}: ${new Intl.NumberFormat().format(phone.antutuScore)} AnTuTu`;
                if (metric === 'Battery Capacity') return ` ${phone.name}: ${phone.battery} mAh`;
                if (metric === 'Camera Specs') return ` ${phone.name}: ${phone.camera} MP`;
                if (metric === 'Display Fluidity') return ` ${phone.name}: ${phone.refreshRate} Hz`;
                if (metric === 'Charging Speed') return ` ${phone.name}: ${phone.chargerSpeed}W`;
                return `${phone.name}: ${context.raw.toFixed(1)}%`;
              }
            }
          }
        },
        scales: {
          r: {
            angleLines: { color: gridColor },
            grid: { color: gridColor },
            pointLabels: { color: textColor, font: { family: 'Inter', size: 12, weight: '500' } },
            ticks: { display: false, min: 0, max: 100 }
          }
        },
        animation: {
          duration: 750,
          easing: 'easeOutQuart'
        }
      }
    };

    if (chartInstance) {
      chartInstance.data = config.data;
      chartInstance.options = config.options;
      chartInstance.update();
    } else {
      chartInstance = new Chart(canvas, config);
    }
  };

  if (!hasRendered) {
    store.subscribe(render);
    hasRendered = true;
  }
  
  // Need to wait slightly if Chart.js is loading via CDN
  if (window.Chart) {
    render();
  } else {
    setTimeout(render, 500); // Hacky fallback if chart.js isn't ready immediately
  }
}
