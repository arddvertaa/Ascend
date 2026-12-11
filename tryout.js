/**
 * tryout.js — Tryout scores input, stats, trend chart, and history table.
 * Tracks 6 subtests: PU, PPU, PBM, Matematika, Literasi Indonesia, Literasi Inggris.
 */

const Tryout = {
  render() {
    const s = Store.state;
    this._renderStats(s.tryouts);
    Charts.renderTryoutTrend('tryout-trend-chart', s.tryouts);
    this._renderHistory(s.tryouts);
  },

  avgOf(t) {
    return Utils.avgTryout(t);
  },

  _renderStats(tryouts) {
    const el = document.getElementById('tryout-stats');
    if (!tryouts.length) {
      el.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><i data-lucide="clipboard-list"></i><p>Belum ada data tryout. Tambahkan hasil tryout pertamamu.</p></div>`;
      renderIcons();
      return;
    }
    const sorted = [...tryouts].sort((a, b) => new Date(a.date) - new Date(b.date));
    const avgs = sorted.map(this.avgOf);
    const highest = Math.max(...avgs);
    const average = Utils.avg(avgs);
    const improvement = avgs.length > 1 ? avgs[avgs.length - 1] - avgs[0] : 0;

    const cards = [
      { label: 'Rata-rata Skor', value: average, icon: 'bar-chart-3' },
      { label: 'Skor Tertinggi', value: highest, icon: 'trophy' },
      { label: 'Peningkatan', value: `${improvement >= 0 ? '+' : ''}${improvement}`, icon: 'trending-up' },
      { label: 'Total Tryout', value: tryouts.length, icon: 'file-check-2' },
    ];
    el.innerHTML = cards.map((c) => `
      <div class="card stat-card">
        <div class="stat-card__icon"><i data-lucide="${c.icon}"></i></div>
        <span class="stat-card__label">${c.label}</span>
        <span class="stat-card__value">${c.value}</span>
      </div>
    `).join('');
    renderIcons();
  },

  _renderHistory(tryouts) {
    const el = document.getElementById('tryout-history-body');
    if (!tryouts.length) {
      el.innerHTML = `<tr><td colspan="9"><div class="empty-state"><i data-lucide="inbox"></i><p>Belum ada riwayat.</p></div></td></tr>`;
      renderIcons();
      return;
    }
    const sorted = [...tryouts].sort((a, b) => new Date(b.date) - new Date(a.date));
    el.innerHTML = sorted.map((t) => `
      <tr>
        <td>${Utils.formatDateShort(t.date)}</td>
        <td>${t.pu}</td>
        <td>${t.ppu}</td>
        <td>${t.pbm}</td>
        <td>${t.math}</td>
        <td>${t.indo}</td>
        <td>${t.english}</td>
        <td><span class="badge badge--purple">${this.avgOf(t)}</span></td>
        <td><button class="icon-btn" data-del-tryout="${t.id}" title="Hapus" style="width:28px;height:28px;"><i data-lucide="trash-2" style="width:13px;height:13px;"></i></button></td>
      </tr>
    `).join('');
    renderIcons();
    el.querySelectorAll('[data-del-tryout]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.update((st) => { st.tryouts = st.tryouts.filter((t) => t.id !== btn.dataset.delTryout); });
        Tryout.render();
        Utils.toast('Data tryout dihapus', 'success');
      });
    });
  },

  add({ date, pu, ppu, pbm, math, indo, english }) {
    Store.update((st) => {
      st.tryouts.push({ id: uid(), date, pu, ppu, pbm, math, indo, english });
      Store.logActivity(`Menambahkan hasil tryout tanggal ${Utils.formatDateShort(date)}`, 'file-check-2');
    });
    this.render();
  },
};

window.Tryout = Tryout;
