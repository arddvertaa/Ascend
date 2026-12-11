/**
 * planner.js — Study Planner page: editable weekly schedule, daily checklist,
 * pomodoro timer, and notes.
 */

const CHECKLIST_PRESETS = [
  'Latihan soal 20 nomor',
  'Review rumus penting',
  'Baca 1 modul materi',
  'Kerjakan 1 paket tryout',
  'Evaluasi kesalahan tryout terakhir',
  'Hafalan kosakata Bahasa Inggris',
  'Rangkum materi hari ini',
];

const Planner = {
  _pomodoro: {
    mode: 'focus', // 'focus' | 'break'
    secondsLeft: 25 * 60,
    running: false,
    timer: null,
  },

  render() {
    this._renderWeek();
    this._renderChecklist();
    this._renderPomodoro();
    this._renderNotes();
  },

  _renderWeek() {
    const s = Store.state;
    const todayKey = Utils.todayDayKey();
    const grid = document.getElementById('planner-week-grid');
    grid.innerHTML = DAY_KEYS.map((day) => {
      const blocks = (s.schedule[day] || []).slice().sort((a, b) => a.time.localeCompare(b.time));
      return `
        <div class="day-col ${day === todayKey ? 'is-today' : ''}">
          <div class="day-col__head">
            <strong>${DAY_LABELS[day]}</strong>
            <button type="button" data-add-block="${day}" title="Tambah sesi belajar"><i data-lucide="plus" style="width:15px;height:15px;"></i></button>
          </div>
          ${blocks.map((b) => `
            <div class="block" data-edit-block="${day}|${b.id}" title="Klik untuk edit">
              <button class="block__del" data-del-block="${day}|${b.id}" title="Hapus cepat"><i data-lucide="x" style="width:12px;height:12px;"></i></button>
              <div class="block__time">${b.time}${b.duration ? ` · ${b.duration}m` : ''}</div>
              <div class="block__subject">${Utils.escapeHTML(b.subject)}</div>
            </div>
          `).join('') || '<p style="font-size:11px;color:var(--text-muted);">Belum ada sesi</p>'}
        </div>
      `;
    }).join('');
    renderIcons();

    grid.querySelectorAll('[data-add-block]').forEach((btn) => {
      btn.addEventListener('click', () => Modals.openAddBlock(btn.dataset.addBlock));
    });
    grid.querySelectorAll('[data-edit-block]').forEach((el) => {
      el.addEventListener('click', () => {
        const [day, id] = el.dataset.editBlock.split('|');
        const block = Store.state.schedule[day].find((b) => b.id === id);
        if (block) Modals.openAddBlock(day, block);
      });
    });
    grid.querySelectorAll('[data-del-block]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation(); // don't trigger the parent block's edit-open handler
        const [day, id] = btn.dataset.delBlock.split('|');
        Planner.deleteBlock(day, id);
        Utils.toast('Sesi belajar dihapus', 'success');
      });
    });
  },

  /** Create a new block, or update an existing one when payload.id is set. */
  saveBlock(day, { id, time, subject, duration }) {
    Store.update((st) => {
      if (id) {
        const block = st.schedule[day].find((b) => b.id === id);
        if (block) { block.time = time; block.subject = subject; block.duration = duration; }
      } else {
        st.schedule[day].push({ id: uid(), time, subject, duration });
        Store.logActivity(`Menambahkan sesi ${subject} di ${DAY_LABELS[day]}`, 'calendar-plus');
      }
    });
    this._renderWeek();
  },

  deleteBlock(day, id) {
    Store.update((st) => {
      st.schedule[day] = st.schedule[day].filter((b) => b.id !== id);
    });
    this._renderWeek();
  },

  _renderChecklist() {
    const s = Store.state;
    const todayKey = Utils.todayDayKey();
    const items = s.checklist.filter((c) => c.day === todayKey);

    const presetsEl = document.getElementById('planner-checklist-presets');
    if (presetsEl) {
      const activeTexts = new Set(items.map((c) => c.text));
      presetsEl.innerHTML = CHECKLIST_PRESETS
        .filter((p) => !activeTexts.has(p))
        .map((p) => `<button type="button" class="checklist-chip" data-preset="${Utils.escapeHTML(p)}">+ ${p}</button>`)
        .join('');
      presetsEl.querySelectorAll('[data-preset]').forEach((btn) => {
        btn.addEventListener('click', () => Planner.addChecklistItem(btn.dataset.preset));
      });
    }

    const list = document.getElementById('planner-checklist');
    if (!items.length) {
      list.innerHTML = `<div class="empty-state"><i data-lucide="list-checks"></i><p>Belum ada checklist. Pilih dari saran di bawah atau tulis sendiri.</p></div>`;
      renderIcons();
      return;
    }
    list.innerHTML = items.map((c) => `
      <div class="checklist-item ${c.done ? 'is-done' : ''}">
        <input type="checkbox" data-check="${c.id}" ${c.done ? 'checked' : ''} />
        <span>${Utils.escapeHTML(c.text)}</span>
        <button class="checklist-item__del" data-check-del="${c.id}"><i data-lucide="trash-2" style="width:13px;height:13px;"></i></button>
      </div>
    `).join('');
    renderIcons();

    list.querySelectorAll('[data-check]').forEach((cb) => {
      cb.addEventListener('change', () => {
        Store.update((st) => {
          const item = st.checklist.find((c) => c.id === cb.dataset.check);
          if (item) item.done = cb.checked;
        });
        this._renderChecklist();
      });
    });
    list.querySelectorAll('[data-check-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.update((st) => { st.checklist = st.checklist.filter((c) => c.id !== btn.dataset.checkDel); });
        this._renderChecklist();
      });
    });
  },

  addChecklistItem(text) {
    if (!text.trim()) return;
    Store.update((st) => {
      st.checklist.push({ id: uid(), day: Utils.todayDayKey(), text: text.trim(), done: false });
    });
    this._renderChecklist();
  },

  _renderNotes() {
    const textarea = document.getElementById('planner-notes');
    textarea.value = Store.state.notes || '';
  },

  saveNotes(value) {
    Store.update((st) => { st.notes = value; });
  },

  // ---------------- Pomodoro ----------------
  _renderPomodoro() {
    const el = document.getElementById('pomodoro-time');
    const modeEl = document.getElementById('pomodoro-mode');
    const m = Math.floor(this._pomodoro.secondsLeft / 60).toString().padStart(2, '0');
    const sec = (this._pomodoro.secondsLeft % 60).toString().padStart(2, '0');
    if (el) el.textContent = `${m}:${sec}`;
    if (modeEl) modeEl.textContent = this._pomodoro.mode === 'focus' ? 'Fokus' : 'Istirahat';
  },

  togglePomodoro() {
    const p = this._pomodoro;
    p.running = !p.running;
    const btn = document.getElementById('pomodoro-toggle');
    if (btn) btn.innerHTML = p.running ? '<i data-lucide="pause"></i> Jeda' : '<i data-lucide="play"></i> Mulai';
    renderIcons();

    if (p.running) {
      p.timer = setInterval(() => {
        p.secondsLeft--;
        if (p.secondsLeft <= 0) {
          const wasFocus = p.mode === 'focus';
          if (wasFocus) {
            Store.update((st) => {
              const today = Utils.todayISO();
              st.studyLog.push({ id: uid(), date: today, subject: 'Sesi Pomodoro', minutes: 25 });
              Store.logActivity('Menyelesaikan 1 sesi Pomodoro (25 menit)', 'timer');
            });
            Dashboard.render();
          }
          p.mode = wasFocus ? 'break' : 'focus';
          p.secondsLeft = wasFocus ? 5 * 60 : 25 * 60;
          Utils.toast(wasFocus ? 'Waktunya istirahat 5 menit!' : 'Kembali fokus, semangat!', 'success');
        }
        this._renderPomodoro();
      }, 1000);
    } else {
      clearInterval(p.timer);
    }
  },

  resetPomodoro() {
    const p = this._pomodoro;
    clearInterval(p.timer);
    p.running = false;
    p.mode = 'focus';
    p.secondsLeft = 25 * 60;
    const btn = document.getElementById('pomodoro-toggle');
    if (btn) btn.innerHTML = '<i data-lucide="play"></i> Mulai';
    renderIcons();
    this._renderPomodoro();
  },

  generateWithAI() {
    // Rule-based generator: distributes sessions across weekdays,
    // prioritizing the weakest tryout subject if data exists.
    const s = Store.state;
    let priority = SUBJECT_FIELDS.map((k) => SUBJECT_SHORT[k]);
    const lastTryout = [...s.tryouts].sort((a, b) => new Date(b.date) - new Date(a.date))[0];
    if (lastTryout) {
      const scored = SUBJECT_FIELDS
        .map((k) => ({ subject: SUBJECT_SHORT[k], score: Number(lastTryout[k]) || 0 }))
        .sort((a, b) => a.score - b.score);
      priority = scored.map((x) => x.subject);
    }

    const slots = ['19:00', '20:15'];
    Store.update((st) => {
      DAY_KEYS.slice(0, 6).forEach((day, i) => { // Mon-Sat, Sunday stays free
        st.schedule[day] = [
          { id: uid(), time: slots[0], subject: priority[i % priority.length], duration: 60 },
          { id: uid(), time: slots[1], subject: priority[(i + 1) % priority.length], duration: 45 },
        ];
      });
      Store.logActivity('Membuat jadwal belajar dengan AI', 'sparkles');
    });
    this._renderWeek();
    Utils.toast('Jadwal mingguan berhasil dibuat oleh AI ✨', 'success');
  },
};

window.Planner = Planner;
