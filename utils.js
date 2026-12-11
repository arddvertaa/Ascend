/**
 * utils.js
 * Small, pure helper functions shared across page modules.
 */

const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const DAY_LABELS = { mon: 'Senin', tue: 'Selasa', wed: 'Rabu', thu: 'Kamis', fri: 'Jumat', sat: 'Sabtu', sun: 'Minggu' };
const MONTHS_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

/** The 6 scored subtests a tryout tracks. TPS is split into PU / PPU / PBM per UTBK's actual structure. */
const SUBJECT_FIELDS = ['pu', 'ppu', 'pbm', 'math', 'indo', 'english'];
const SUBJECT_LABELS = {
  pu: 'Penalaran Umum (PU)',
  ppu: 'Pengetahuan & Pemahaman Umum (PPU)',
  pbm: 'Pemahaman Bacaan & Menulis (PBM)',
  math: 'Matematika',
  indo: 'Literasi Indonesia',
  english: 'Literasi Inggris',
};
const SUBJECT_SHORT = { pu: 'PU', ppu: 'PPU', pbm: 'PBM', math: 'Matematika', indo: 'Literasi ID', english: 'Literasi EN' };

const Utils = {
  todayISO() {
    return new Date().toISOString().slice(0, 10);
  },

  todayDayKey() {
    // JS getDay(): 0 = Sunday ... 6 = Saturday. Rotate so 0 = Monday.
    const idx = (new Date().getDay() + 6) % 7;
    return DAY_KEYS[idx];
  },

  formatDateLong(dateInput = new Date()) {
    const d = new Date(dateInput);
    return `${d.getDate()} ${MONTHS_ID[d.getMonth()]} ${d.getFullYear()}`;
  },

  formatDateShort(isoStr) {
    if (!isoStr) return '-';
    const d = new Date(isoStr);
    return `${d.getDate()} ${MONTHS_ID[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
  },

  formatRupiah(n) {
    const num = Number(n) || 0;
    return 'Rp' + num.toLocaleString('id-ID');
  },

  formatMinutes(mins) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m} menit`;
    if (m === 0) return `${h} jam`;
    return `${h} jam ${m} menit`;
  },

  daysUntil(targetDateISO) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const target = new Date(targetDateISO);
    const diffMs = target - today;
    return Math.ceil(diffMs / 864e5);
  },

  /** Consecutive-day study streak, counting back from today. */
  computeStreak(studyLog) {
    const datesWithStudy = new Set(studyLog.filter((l) => l.minutes > 0).map((l) => l.date));
    let streak = 0;
    const cursor = new Date();
    // If nothing logged today yet, still allow yesterday's streak to count.
    if (!datesWithStudy.has(this.todayISO())) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (true) {
      const iso = cursor.toISOString().slice(0, 10);
      if (datesWithStudy.has(iso)) {
        streak++;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  },

  minutesToday(studyLog) {
    const today = this.todayISO();
    return studyLog.filter((l) => l.date === today).reduce((sum, l) => sum + l.minutes, 0);
  },

  minutesThisWeek(studyLog) {
    const now = new Date();
    const start = new Date(now);
    start.setDate(now.getDate() - ((now.getDay() + 6) % 7)); // Monday of this week
    start.setHours(0, 0, 0, 0);
    return studyLog
      .filter((l) => new Date(l.date) >= start)
      .reduce((sum, l) => sum + l.minutes, 0);
  },

  last7DaysMinutes(studyLog) {
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const mins = studyLog.filter((l) => l.date === iso).reduce((s, l) => s + l.minutes, 0);
      out.push({ label: DAY_LABELS[DAY_KEYS[(d.getDay() + 6) % 7]].slice(0, 3), mins, iso });
    }
    return out;
  },

  avg(nums) {
    if (!nums.length) return 0;
    return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
  },

  /** Average score across all 6 subtests for one tryout record. */
  avgTryout(t) {
    return this.avg(SUBJECT_FIELDS.map((k) => Number(t[k]) || 0));
  },

  clamp(n, min, max) {
    return Math.min(Math.max(n, min), max);
  },

  escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str ?? '';
    return div.innerHTML;
  },

  toast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast toast--${type}`;
    el.textContent = message;
    container.appendChild(el);
    requestAnimationFrame(() => el.classList.add('toast--show'));
    setTimeout(() => {
      el.classList.remove('toast--show');
      setTimeout(() => el.remove(), 250);
    }, 3000);
  },
};

window.Utils = Utils;
window.DAY_KEYS = DAY_KEYS;
window.DAY_LABELS = DAY_LABELS;
window.SUBJECT_FIELDS = SUBJECT_FIELDS;
window.SUBJECT_LABELS = SUBJECT_LABELS;
window.SUBJECT_SHORT = SUBJECT_SHORT;
