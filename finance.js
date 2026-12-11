/**
 * finance.js — Personal finance tracker: income/expense CRUD, summary, pie chart.
 */

const FINANCE_CATEGORIES = ['Makanan', 'Joki', 'Dikasih', 'Barang', 'Hiburan', 'Lainnya'];

const Finance = {
  render() {
    const s = Store.state;
    const tx = s.finance.transactions;
    const balance = tx.reduce((sum, t) => sum + (t.type === 'income' ? t.amount : -t.amount), 0);

    const now = new Date();
    const monthTx = tx.filter((t) => {
      const d = new Date(t.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
    const monthIncome = monthTx.filter((t) => t.type === 'income').reduce((s2, t) => s2 + t.amount, 0);
    const monthExpense = monthTx.filter((t) => t.type === 'expense').reduce((s2, t) => s2 + t.amount, 0);

    document.getElementById('finance-balance').textContent = Utils.formatRupiah(balance);
    document.getElementById('finance-income').textContent = Utils.formatRupiah(monthIncome);
    document.getElementById('finance-expense').textContent = Utils.formatRupiah(monthExpense);

    this._renderSavingsTarget(s.finance.savingsTarget, balance);

    const byCategory = {};
    tx.filter((t) => t.type === 'expense').forEach((t) => {
      byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
    });
    if (Object.keys(byCategory).length) {
      document.getElementById('finance-chart-wrap').style.display = '';
      document.getElementById('finance-chart-empty').style.display = 'none';
      Charts.renderExpensePie('finance-pie-chart', byCategory);
    } else {
      document.getElementById('finance-chart-wrap').style.display = 'none';
      document.getElementById('finance-chart-empty').style.display = '';
    }

    this._renderList(tx);
  },

  _renderSavingsTarget(target, balance) {
    const wrap = document.getElementById('finance-savings-wrap');
    if (!wrap) return;
    if (!target) {
      wrap.innerHTML = `<p style="font-size:12px;color:var(--text-muted);">Belum ada target tabungan.</p>`;
      return;
    }
    const pct = Utils.clamp(Math.round((balance / target) * 100), 0, 100);
    const remaining = Math.max(target - balance, 0);
    wrap.innerHTML = `
      <div class="target-scores" style="margin-bottom:0;">
        <div><strong>${Utils.formatRupiah(balance)}</strong><span>Saat Ini</span></div>
        <div><strong>${Utils.formatRupiah(target)}</strong><span>Target</span></div>
      </div>
      <div class="progress-bar"><div class="progress-bar__fill" style="width:${pct}%;"></div></div>
      <p style="text-align:right;font-size:11.5px;color:var(--text-muted);">${pct}% · ${remaining > 0 ? `kurang ${Utils.formatRupiah(remaining)}` : 'Target tercapai! 🎉'}</p>
    `;
  },

  setSavingsTarget(amount) {
    Store.update((st) => { st.finance.savingsTarget = amount; });
    this.render();
    Utils.toast('Target tabungan disimpan', 'success');
  },

  _renderList(tx) {
    const el = document.getElementById('finance-tx-list');
    if (!tx.length) {
      el.innerHTML = `<div class="empty-state"><i data-lucide="receipt"></i><p>Belum ada transaksi.</p></div>`;
      renderIcons();
      return;
    }
    const sorted = [...tx].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 20);
    el.innerHTML = sorted.map((t) => `
      <div class="activity-item">
        <div class="activity-item__icon" style="background:${t.type === 'income' ? 'var(--success-dim)' : 'var(--danger-dim)'};color:${t.type === 'income' ? 'var(--success)' : 'var(--danger)'};">
          <i data-lucide="${t.type === 'income' ? 'arrow-down-left' : 'arrow-up-right'}"></i>
        </div>
        <div>
          <div class="activity-item__text">${Utils.escapeHTML(t.note || t.category)}</div>
          <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">${t.category} · ${Utils.formatDateShort(t.date)}</div>
        </div>
        <span class="activity-item__time" style="color:${t.type === 'income' ? 'var(--success)' : 'var(--danger)'};font-weight:600;">
          ${t.type === 'income' ? '+' : '-'}${Utils.formatRupiah(t.amount)}
        </span>
        <button class="icon-btn" data-del-tx="${t.id}" style="width:26px;height:26px;margin-left:6px;"><i data-lucide="x" style="width:12px;height:12px;"></i></button>
      </div>
    `).join('');
    renderIcons();
    el.querySelectorAll('[data-del-tx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.update((st) => { st.finance.transactions = st.finance.transactions.filter((t) => t.id !== btn.dataset.delTx); });
        Finance.render();
      });
    });
  },

  add({ type, category, amount, note, date }) {
    Store.update((st) => {
      st.finance.transactions.push({ id: uid(), type, category, amount, note, date });
      Store.logActivity(`${type === 'income' ? 'Menambahkan pemasukan' : 'Menambahkan pengeluaran'} ${Utils.formatRupiah(amount)}`, type === 'income' ? 'wallet' : 'shopping-bag');
    });
    this.render();
    Utils.toast('Transaksi disimpan', 'success');
  },
};

window.FINANCE_CATEGORIES = FINANCE_CATEGORIES;
window.Finance = Finance;
