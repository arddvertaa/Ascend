/**
 * dashboard.js — renders the Dashboard page from current Store state.
 */

const QUOTES = [
  { text: 'Progres kecil yang konsisten mengalahkan usaha besar yang tidak menentu.', author: 'Tim Ascend' },
  { text: 'Kamu tidak butuh motivasi setiap hari, kamu butuh sistem yang bisa diandalkan.', author: 'Tim Ascend' },
  { text: 'Setiap soal yang kamu latih hari ini adalah investasi untuk hari-H.', author: 'Tim Ascend' },
  { text: 'Kalau kamu belum mampu melakukan semuanya, lakukan apa yang masih bisa kamu lakukan hari ini.', author: 'zuku Midoriya' },
{ text: 'Jangan membandingkan langkahmu dengan orang lain. Yang penting, kamu terus berkembang.', author: 'Shoyo Hinata' },
{ text: 'Masa depan dibangun dari keputusan kecil yang kamu ambil hari ini.', author: 'Gintoki Sakata' },
{ text: 'Katanya mau UGM?', author: 'Someone' },
];

const Dashboard = {
  render() {
    const s = Store.state;
    this._renderGreeting(s);
    this._renderCountdown(s);
    this._renderUniversityCard(s);
    this._renderStats(s);
    this._renderChart(s);
    this._renderSchedule(s);
    this._renderQuote();
    this._renderActivities(s);
    this._renderSavings(s);
  },

  _renderGreeting(s) {
    const hour = new Date().getHours();
    const greet = hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 18 ? 'Selamat sore' : 'Selamat malam';
    const el = document.getElementById('topnav-greeting');
    if (el) el.textContent = `${greet}, ${s.user.name} 👋`;
    const dateEl = document.getElementById('topnav-date');
    if (dateEl) dateEl.textContent = Utils.formatDateLong();
  },

  _renderStats(s) {
    const todayMins = Utils.minutesToday(s.studyLog);
    const weekMins = Utils.minutesThisWeek(s.studyLog);
    const streak = Utils.computeStreak(s.studyLog);
    const lastTryout = [...s.tryouts].sort((a, b) => new Date(b.date) - new Date(a.date))[0];
    const lastScore = lastTryout ? Utils.avgTryout(lastTryout) : null;
    const prevTryout = [...s.tryouts].sort((a, b) => new Date(b.date) - new Date(a.date))[1];
    const prevScore = prevTryout ? Utils.avgTryout(prevTryout) : null;
    const delta = lastScore !== null && prevScore !== null ? lastScore - prevScore : null;

    const weeklyGoalMins = 7 * 120; // 2h/day soft target
    const weeklyPct = Utils.clamp(Math.round((weekMins / weeklyGoalMins) * 100), 0, 100);

    const stats = [
      { icon: 'clock', label: 'Jam Belajar Hari Ini', value: Utils.formatMinutes(todayMins) },
      { icon: 'flame', label: 'Study Streak', value: `${streak} hari` },
      { icon: 'file-check-2', label: 'Skor Tryout Terakhir', value: lastScore ?? '-', delta },
      { icon: 'trending-up', label: 'Progres Mingguan', value: `${weeklyPct}%` },
    ];

    const grid = document.getElementById('dashboard-stats');
    grid.innerHTML = stats.map((st) => `
      <div class="card stat-card">
        <div class="stat-card__icon"><i data-lucide="${st.icon}"></i></div>
        <span class="stat-card__label">${st.label}</span>
        <span class="stat-card__value">${st.value}</span>
        ${st.delta !== undefined && st.delta !== null ? `<span class="stat-card__delta ${st.delta >= 0 ? 'up' : 'down'}"><i data-lucide="${st.delta >= 0 ? 'arrow-up-right' : 'arrow-down-right'}" style="width:12px;height:12px;"></i>${Math.abs(st.delta)} poin vs sebelumnya</span>` : ''}
      </div>
    `).join('');
    renderIcons();
  },

  _renderCountdown(s) {
    const days = Utils.daysUntil(s.user.targetDate);
    const totalWindow = 365; // visual scale: a year out looks "full"
    const pct = Utils.clamp(1 - days / totalWindow, 0.03, 1);
    const circumference = 2 * Math.PI * 38;
    const offset = circumference * (1 - pct);
    const fillEl = document.getElementById('countdown-ring-fill');
    if (fillEl) {
      fillEl.style.strokeDasharray = `${circumference}`;
      fillEl.style.strokeDashoffset = `${offset}`;
    }
    const label = document.getElementById('countdown-ring-days');
    if (label) label.textContent = Math.max(days, 0);
    const dateLabel = document.getElementById('countdown-target-date');
    if (dateLabel) dateLabel.textContent = Utils.formatDateShort(s.user.targetDate);
  },

  _renderUniversityCard(s) {
    const el = document.getElementById('dashboard-university-card');
    const { university, major, targetScore } = s.target;
    const lastTryout = [...s.tryouts].sort((a, b) => new Date(b.date) - new Date(a.date))[0];
    const currentScore = lastTryout ? Utils.avgTryout(lastTryout) : null;

    if (!university && !targetScore) {
      el.innerHTML = `
        <div class="section-title" style="margin-bottom:6px;">Universitas Impian</div>
        <div class="empty-state" style="padding:14px 4px;text-align:left;">
          <p style="margin-bottom:10px;">Belum ada target universitas.</p>
          <button class="btn btn--primary btn--sm" data-goto="target"><i data-lucide="target"></i> Atur Target</button>
        </div>
      `;
      renderIcons();
      this._bindGotoButtons();
      return;
    }

    const pct = targetScore && currentScore ? Utils.clamp(Math.round((currentScore / targetScore) * 100), 0, 100) : 0;
    el.innerHTML = `
      <div class="section-title" style="margin-bottom:2px;">
        Universitas Impian
        <button class="btn btn--ghost btn--sm" data-goto="target"><i data-lucide="pencil"></i></button>
      </div>
      <strong style="font-family:var(--font-display);font-size:16px;display:block;margin-top:6px;">${Utils.escapeHTML(university || 'Belum diisi')}</strong>
      <span style="font-size:12px;color:var(--text-muted);">${Utils.escapeHTML(major || 'Program studi belum diisi')}</span>
      ${targetScore ? `
        <div class="target-scores" style="margin-top:14px;">
          <div><strong>${currentScore ?? '-'}</strong><span>Skor Saat Ini</span></div>
          <div><strong>${targetScore}</strong><span>Skor Target</span></div>
        </div>
        <div class="progress-bar"><div class="progress-bar__fill" style="width:${pct}%;"></div></div>
        <p style="text-align:right;font-size:11px;color:var(--text-muted);">${pct}% tercapai</p>
      ` : `<p style="font-size:11.5px;color:var(--text-muted);margin-top:12px;">Belum ada skor target.</p>`}
    `;
    renderIcons();
    this._bindGotoButtons();
  },

  _bindGotoButtons() {
    document.querySelectorAll('#page-dashboard [data-goto]').forEach((btn) => {
      btn.addEventListener('click', () => App.goTo(btn.dataset.goto));
    });
  },

  _renderChart(s) {
    Charts.renderWeeklyStudy('dashboard-week-chart', Utils.last7DaysMinutes(s.studyLog));
  },

  _renderActivities(s) {
    const list = document.getElementById('dashboard-activities');
    if (!s.activities.length) {
      list.innerHTML = `<div class="empty-state"><i data-lucide="inbox"></i><p>Belum ada aktivitas.</p></div>`;
      renderIcons();
      return;
    }
    list.innerHTML = s.activities.slice(0, 4).map((a) => `
      <div class="activity-item activity-item--compact">
        <div class="activity-item__icon"><i data-lucide="${a.icon}"></i></div>
        <span class="activity-item__text">${Utils.escapeHTML(a.text)}</span>
        <span class="activity-item__time">${timeAgo(a.date)}</span>
      </div>
    `).join('');
    renderIcons();
  },

  _renderSchedule(s) {
    const todayKey = Utils.todayDayKey();
    const blocks = (s.schedule[todayKey] || []).slice().sort((a, b) => a.time.localeCompare(b.time));
    const el = document.getElementById('dashboard-today-schedule');
    if (!blocks.length) {
      el.innerHTML = `<div class="empty-state"><i data-lucide="calendar-x"></i><p>Tidak ada jadwal hari ini. Yuk atur di Study Planner.</p></div>`;
      renderIcons();
      return;
    }
    el.innerHTML = blocks.map((b) => `
      <div class="schedule-mini__item">
        <span class="schedule-mini__time">${b.time}</span>
        <span class="schedule-mini__subject">${Utils.escapeHTML(b.subject)}${b.duration ? ` <span style="color:var(--text-muted);">· ${b.duration}m</span>` : ''}</span>
      </div>
    `).join('');
  },

  _renderQuote() {
    const q = QUOTES[Math.floor(Math.random() * QUOTES.length)];
    document.getElementById('dashboard-quote-text').textContent = `"${q.text}"`;
    document.getElementById('dashboard-quote-author').textContent = `— ${q.author}`;
  },

  _renderSavings(s) {
    const el = document.getElementById('dashboard-savings-wrap');
    const balance = s.finance.transactions.reduce((sum, t) => sum + (t.type === 'income' ? t.amount : -t.amount), 0);
    const target = s.finance.savingsTarget;

    if (!target) {
      el.innerHTML = `<p style="font-size:12.5px;color:var(--text-secondary);">Saldo saat ini: <strong>${Utils.formatRupiah(balance)}</strong></p><p style="font-size:11.5px;color:var(--text-muted);margin-top:6px;">Atur target tabungan di halaman Finance.</p>`;
      this._bindGotoButtons();
      return;
    }
    const pct = Utils.clamp(Math.round((balance / target) * 100), 0, 100);
    const remaining = Math.max(target - balance, 0);
    el.innerHTML = `
      <div class="target-scores" style="margin-bottom:0;">
        <div><strong>${Utils.formatRupiah(balance)}</strong><span>Saat Ini</span></div>
        <div><strong>${Utils.formatRupiah(target)}</strong><span>Target</span></div>
      </div>
      <div class="progress-bar"><div class="progress-bar__fill" style="width:${pct}%;"></div></div>
      <p style="text-align:right;font-size:11.5px;color:var(--text-muted);">${pct}% · ${remaining > 0 ? `kurang ${Utils.formatRupiah(remaining)}` : 'Target tercapai! 🎉'}</p>
    `;
    this._bindGotoButtons();
  },
};

function timeAgo(iso) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'baru saja';
  if (mins < 60) return `${mins} menit lalu`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} jam lalu`;
  const days = Math.floor(hrs / 24);
  return `${days} hari lalu`;
}

function renderIcons() {
  if (window.lucide) lucide.createIcons();
}

window.Dashboard = Dashboard;
window.renderIcons = renderIcons;
window.timeAgo = timeAgo;
