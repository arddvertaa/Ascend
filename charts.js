/**
 * charts.js
 * Centralized Chart.js instance management so each page module
 * just calls Charts.renderX(data) without repeating boilerplate.
 */

const Charts = {
  _instances: {},

  _themeColors() {
    const styles = getComputedStyle(document.documentElement);
    return {
      text: styles.getPropertyValue('--text-secondary').trim(),
      grid: styles.getPropertyValue('--border').trim(),
      purple: styles.getPropertyValue('--purple').trim(),
      blue: styles.getPropertyValue('--blue').trim(),
      success: styles.getPropertyValue('--success').trim(),
      danger: styles.getPropertyValue('--danger').trim(),
      warning: styles.getPropertyValue('--warning').trim(),
    };
  },

  _destroy(key) {
    if (this._instances[key]) {
      this._instances[key].destroy();
      delete this._instances[key];
    }
  },

  _makeGradient(ctx, color) {
    const g = ctx.createLinearGradient(0, 0, 0, 260);
    g.addColorStop(0, color + '55');
    g.addColorStop(1, color + '00');
    return g;
  },

  renderWeeklyStudy(canvasId, days) {
    if (typeof Chart === 'undefined') return;
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const c = this._themeColors();
    this._destroy(canvasId);
    const ctx = canvas.getContext('2d');
    this._instances[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: days.map((d) => d.label),
        datasets: [{
          label: 'Menit belajar',
          data: days.map((d) => d.mins),
          backgroundColor: c.purple,
          borderRadius: 8,
          maxBarThickness: 34,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: {
          label: (item) => `${item.parsed.y} menit`,
        } } },
        scales: {
          x: { grid: { display: false }, ticks: { color: c.text, font: { size: 11 } } },
          y: { grid: { color: c.grid }, ticks: { color: c.text, font: { size: 11 } }, beginAtZero: true },
        },
      },
    });
  },

  renderTryoutTrend(canvasId, tryouts) {
    if (typeof Chart === 'undefined') return;
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const c = this._themeColors();
    this._destroy(canvasId);
    const ctx = canvas.getContext('2d');
    const sorted = [...tryouts].sort((a, b) => new Date(a.date) - new Date(b.date));
    const avgScore = (t) => Math.round((t.tps + t.math + t.indo + t.english) / 4);

    this._instances[canvasId] = new Chart(ctx, {
      type: 'line',
      data: {
        labels: sorted.map((t) => Utils.formatDateShort(t.date)),
        datasets: [{
          label: 'Skor rata-rata',
          data: sorted.map(avgScore),
          borderColor: c.purple,
          backgroundColor: this._makeGradient(ctx, c.purple),
          fill: true,
          tension: 0.35,
          pointBackgroundColor: c.purple,
          pointRadius: 4,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: c.text, font: { size: 11 } } },
          y: { grid: { color: c.grid }, ticks: { color: c.text, font: { size: 11 } } },
        },
      },
    });
  },

  renderExpensePie(canvasId, byCategory) {
    if (typeof Chart === 'undefined') return;
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const c = this._themeColors();
    this._destroy(canvasId);
    const ctx = canvas.getContext('2d');
    const palette = [c.purple, c.blue, c.success, c.warning, c.danger, '#EC4899', '#14B8A6'];
    const labels = Object.keys(byCategory);
    const data = Object.values(byCategory);

    this._instances[canvasId] = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: labels.map((_, i) => palette[i % palette.length]),
          borderColor: getComputedStyle(document.documentElement).getPropertyValue('--surface').trim(),
          borderWidth: 3,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '68%',
        plugins: {
          legend: { position: 'bottom', labels: { color: c.text, font: { size: 11 }, boxWidth: 10, padding: 12 } },
          tooltip: { callbacks: { label: (item) => `${item.label}: ${Utils.formatRupiah(item.parsed)}` } },
        },
      },
    });
  },
};

window.Charts = Charts;
