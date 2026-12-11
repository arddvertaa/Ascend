/**
 * storage.js
 * Single source of truth for persisted app state.
 * All reads/writes to localStorage are funneled through this module
 * so the rest of the app never touches localStorage directly.
 */

const STORAGE_KEY = 'ascend_data_v1';

/** UTBK target date — first day of the exam window. Adjust in Settings later if needed. */
const DEFAULT_TARGET_DATE = '2027-04-15';

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function defaultState() {
  return {
    version: 1,
    user: {
      name: 'Calon Maba',
      targetDate: DEFAULT_TARGET_DATE,
    },
    settings: {
      theme: 'dark', // 'dark' | 'light'
    },
    studyLog: [
      // { id, date: 'YYYY-MM-DD', subject, minutes }
    ],
    schedule: {
      // day key -> array of blocks
      mon: [], tue: [], wed: [], thu: [], fri: [], sat: [], sun: [],
    },
    checklist: [
      // { id, day: 'mon'..'sun', text, done }
    ],
    notes: '',
    tryouts: [
      // { id, date, pu, ppu, pbm, math, indo, english }
    ],
    target: {
      university: '',
      major: '',
      targetScore: null,
    },
    finance: {
      transactions: [
        // { id, type: 'income'|'expense', category, amount, note, date }
      ],
      savingsTarget: null,
    },
    activities: [
      // { id, date(ISO), text, icon }
    ],
  };
}

function migrateTryout(t) {
  // Legacy records stored a single "tps" score. Split it evenly across the
  // three subtests it used to represent so old data keeps showing sensible numbers.
  if (t.pu === undefined && t.tps !== undefined) {
    return { ...t, pu: t.tps, ppu: t.tps, pbm: t.tps };
  }
  return t;
}

function migrate(state) {
  // Defensive merge so new fields introduced later don't break old saves.
  const base = defaultState();
  return {
    ...base,
    ...state,
    user: { ...base.user, ...(state.user || {}) },
    settings: { ...base.settings, ...(state.settings || {}) },
    schedule: { ...base.schedule, ...(state.schedule || {}) },
    target: { ...base.target, ...(state.target || {}) },
    finance: { ...base.finance, ...(state.finance || {}), transactions: (state.finance && state.finance.transactions) || [] },
    studyLog: state.studyLog || [],
    checklist: state.checklist || [],
    tryouts: (state.tryouts || []).map(migrateTryout),
    activities: state.activities || [],
    notes: typeof state.notes === 'string' ? state.notes : '',
  };
}

const Store = {
  _state: null,
  _listeners: new Set(),

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      this._state = raw ? migrate(JSON.parse(raw)) : this._seed();
    } catch (err) {
      console.error('[Ascend] Failed to parse saved data, resetting.', err);
      this._state = this._seed();
    }
    this._save();
    return this._state;
  },

  _seed() {
    // Small starter dataset so the dashboard isn't empty on first run.
    const s = defaultState();
    const today = new Date();
    const iso = (d) => d.toISOString().slice(0, 10);

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      s.studyLog.push({ id: uid(), date: iso(d), subject: ['Matematika', 'Literasi Indonesia', 'TPS', 'Literasi Inggris'][i % 4], minutes: 45 + ((i * 17) % 90) });
    }
    s.tryouts.push(
      { id: uid(), date: iso(new Date(today.getFullYear(), today.getMonth() - 1, 10)), pu: 610, ppu: 600, pbm: 630, math: 580, indo: 640, english: 600 },
      { id: uid(), date: iso(new Date(today.getFullYear(), today.getMonth(), 2)), pu: 640, ppu: 630, pbm: 655, math: 610, indo: 655, english: 630 }
    );
    s.finance.savingsTarget = 5000000;
    s.finance.transactions.push(
      { id: uid(), type: 'income', category: 'Lainnya', amount: 1500000, note: 'Uang saku bulanan', date: iso(new Date(today.getFullYear(), today.getMonth(), 1)) },
      { id: uid(), type: 'expense', category: 'Buku', amount: 150000, note: 'Modul TPS', date: iso(new Date(today.getFullYear(), today.getMonth(), 4)) },
      { id: uid(), type: 'expense', category: 'Kursus', amount: 350000, note: 'Bimbel online', date: iso(new Date(today.getFullYear(), today.getMonth(), 6)) }
    );
    s.activities.push(
      { id: uid(), date: new Date().toISOString(), text: 'Menyelesaikan tryout ke-2', icon: 'file-check-2' },
      { id: uid(), date: new Date(Date.now() - 864e5).toISOString(), text: 'Belajar Matematika 90 menit', icon: 'book-open' }
    );
    s.checklist.push(
      { id: uid(), day: 'mon', text: 'Latihan soal TPS 20 nomor', done: true },
      { id: uid(), day: 'mon', text: 'Review rumus turunan', done: false }
    );
    return s;
  },

  get state() {
    return this._state;
  },

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this._state));
    } catch (err) {
      console.error('[Ascend] Failed to save data.', err);
    }
    this._listeners.forEach((fn) => fn(this._state));
  },

  /** Mutate state via a callback, then persist + notify subscribers. */
  update(mutator) {
    mutator(this._state);
    this._save();
  },

  subscribe(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  },

  logActivity(text, icon = 'sparkles') {
    this._state.activities.unshift({ id: uid(), date: new Date().toISOString(), text, icon });
    this._state.activities = this._state.activities.slice(0, 12);
  },

  reset() {
    localStorage.removeItem(STORAGE_KEY);
    this._state = this._seed();
    this._save();
  },

  exportJSON() {
    return JSON.stringify(this._state, null, 2);
  },

  importJSON(jsonString) {
    const parsed = JSON.parse(jsonString); // throws on invalid JSON — caller handles UI feedback
    this._state = migrate(parsed);
    this._save();
  },
};

window.Store = Store;
window.uid = uid;
