/**
 * target.js — University Target page: goal input, progress bar, AI-style recommendation.
 */

const Target = {
  render() {
    const s = Store.state;
    document.getElementById('target-university').value = s.target.university || '';
    document.getElementById('target-major').value = s.target.major || '';
    document.getElementById('target-score').value = s.target.targetScore ?? '';

    const currentScore = this._currentAvgScore(s.tryouts);
    const targetScore = s.target.targetScore;

    document.getElementById('target-current-score').textContent = currentScore ?? '-';
    document.getElementById('target-goal-score').textContent = targetScore ?? '-';

    const pct = targetScore && currentScore ? Utils.clamp(Math.round((currentScore / targetScore) * 100), 0, 100) : 0;
    document.getElementById('target-progress-fill').style.width = `${pct}%`;
    document.getElementById('target-progress-pct').textContent = `${pct}%`;

    const recEl = document.getElementById('target-recommendation');
    if (!s.target.university || !targetScore) {
      recEl.innerHTML = `<div class="empty-state"><i data-lucide="target"></i><p>Isi universitas dan skor target untuk mendapatkan rekomendasi.</p></div>`;
    } else if (!currentScore) {
      recEl.innerHTML = `<p style="font-size:12.5px;color:var(--text-secondary);">Tambahkan hasil tryout untuk melihat rekomendasi yang dipersonalisasi.</p>`;
    } else {
      recEl.innerHTML = `<p style="font-size:12.5px;color:var(--text-secondary);line-height:1.7;">${this._buildRecommendation(s, currentScore, targetScore)}</p>`;
    }
    renderIcons();
  },

  _currentAvgScore(tryouts) {
    if (!tryouts.length) return null;
    const latest = [...tryouts].sort((a, b) => new Date(b.date) - new Date(a.date))[0];
    return Utils.avgTryout(latest);
  },

  _buildRecommendation(s, current, target) {
    const gap = target - current;
    if (gap <= 0) {
      return `Skormu (${current}) sudah mencapai atau melampaui target (${target}) untuk ${Utils.escapeHTML(s.target.major)} di ${Utils.escapeHTML(s.target.university)}. Fokus pada menjaga konsistensi dan simulasi ujian penuh secara berkala.`;
    }
    const latest = [...s.tryouts].sort((a, b) => new Date(b.date) - new Date(a.date))[0];
    const subjects = {};
    SUBJECT_FIELDS.forEach((k) => { subjects[SUBJECT_SHORT[k]] = latest[k]; });
    const weakest = Object.entries(subjects).sort((a, b) => a[1] - b[1])[0][0];
    return `Masih perlu ${gap} poin lagi untuk mencapai target ${target} di ${Utils.escapeHTML(s.target.major)}, ${Utils.escapeHTML(s.target.university)}. Fokuskan latihan pada <strong>${weakest}</strong> dan pertahankan performa subtes lain. Target ini realistis dikejar dalam beberapa siklus tryout jika belajar konsisten.`;
  },

  save({ university, major, targetScore }) {
    Store.update((st) => {
      st.target = { university, major, targetScore };
      Store.logActivity(`Menetapkan target ${major || ''} di ${university || 'universitas'}`, 'target');
    });
    this.render();
    Utils.toast('Target universitas disimpan', 'success');
  },
};

window.Target = Target;
