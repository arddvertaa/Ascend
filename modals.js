/**
 * modals.js — Generic modal open/close plumbing + specific modal builders.
 */

const BLOCK_SUBJECT_PRESETS = ['Penalaran Umum (PU)', 'Pengetahuan & Pemahaman Umum (PPU)', 'Pemahaman Bacaan & Menulis (PBM)', 'Matematika', 'Literasi Indonesia', 'Literasi Inggris', 'Review Kesalahan'];

const Modals = {
  _overlay: null,

  init() {
    this._overlay = document.getElementById('modal-overlay');
    this._overlay.addEventListener('click', (e) => {
      if (e.target === this._overlay) this.close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.close();
    });
  },

  open(html) {
    document.getElementById('modal-content').innerHTML = html;
    this._overlay.classList.add('is-open');
    renderIcons();
    const firstInput = this._overlay.querySelector('input, select, textarea');
    if (firstInput) firstInput.focus();
  },

  close() {
    this._overlay.classList.remove('is-open');
  },

  /**
   * Add or edit a study session block. Pass `block` (with its `id`) to edit
   * an existing session — the form pre-fills and a Delete button appears.
   */
  openAddBlock(day, block = null) {
    const isEdit = !!block;
    const knownSubject = block && BLOCK_SUBJECT_PRESETS.includes(block.subject);
    const isCustom = block && !knownSubject;

    this.open(`
      <div class="modal">
        <div class="modal__head">
          <h3>${isEdit ? 'Edit' : 'Tambah'} Sesi Belajar — ${DAY_LABELS[day]}</h3>
          <button class="modal__close" data-close><i data-lucide="x"></i></button>
        </div>
        <form id="form-add-block">
          <div class="field-row">
            <div class="field">
              <label>Jam</label>
              <input type="time" name="time" value="${block ? block.time : '19:00'}" required />
            </div>
            <div class="field">
              <label>Durasi (menit, opsional)</label>
              <input type="number" name="duration" min="5" max="480" step="5" placeholder="mis. 45" value="${block && block.duration ? block.duration : ''}" />
            </div>
          </div>
          <div class="field">
            <label>Mata Pelajaran</label>
            <select name="subject" id="block-subject-select">
              ${BLOCK_SUBJECT_PRESETS.map((s) => `<option ${block && block.subject === s ? 'selected' : ''}>${s}</option>`).join('')}
              <option value="__custom__" ${isCustom ? 'selected' : ''}>Lainnya (tulis sendiri)...</option>
            </select>
          </div>
          <div class="field" id="block-custom-wrap" style="display:${isCustom ? '' : 'none'};">
            <label>Nama Kustom</label>
            <input type="text" name="customSubject" placeholder="mis. Diskusi kelompok, Latihan essay..." value="${isCustom ? Utils.escapeHTML(block.subject) : ''}" />
          </div>
          <div class="modal__actions">
            ${isEdit ? '<button type="button" class="btn btn--danger" id="block-delete-btn"><i data-lucide="trash-2"></i></button>' : ''}
            <button type="button" class="btn btn--ghost" data-close style="flex:1;">Batal</button>
            <button type="submit" class="btn btn--primary" style="flex:1;">${isEdit ? 'Simpan' : 'Tambah'}</button>
          </div>
        </form>
      </div>
    `);
    this._bindClose();

    const select = document.getElementById('block-subject-select');
    const customWrap = document.getElementById('block-custom-wrap');
    select.addEventListener('change', () => {
      customWrap.style.display = select.value === '__custom__' ? '' : 'none';
    });

    if (isEdit) {
      document.getElementById('block-delete-btn').addEventListener('click', () => {
        Planner.deleteBlock(day, block.id);
        Modals.close();
        Utils.toast('Sesi belajar dihapus', 'success');
      });
    }

    document.getElementById('form-add-block').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const rawSubject = fd.get('subject');
      const subject = rawSubject === '__custom__' ? (fd.get('customSubject') || '').trim() : rawSubject;
      if (!subject) {
        Utils.toast('Isi nama mata pelajaran kustom dulu, ya.', 'danger');
        return;
      }
      const duration = fd.get('duration') ? Number(fd.get('duration')) : null;
      Planner.saveBlock(day, { id: block ? block.id : null, time: fd.get('time'), subject, duration });
      Modals.close();
      Utils.toast(isEdit ? 'Sesi belajar diperbarui' : 'Sesi belajar ditambahkan', 'success');
    });
  },

  openAddTryout() {
    this.open(`
      <div class="modal" style="max-width:460px;">
        <div class="modal__head">
          <h3>Tambah Hasil Tryout</h3>
          <button class="modal__close" data-close><i data-lucide="x"></i></button>
        </div>
        <form id="form-add-tryout">
          <div class="field">
            <label>Tanggal</label>
            <input type="date" name="date" value="${Utils.todayISO()}" required />
          </div>
          <p style="font-size:11px;color:var(--text-muted);margin:-6px 0 10px;">Subtes TPS</p>
          <div class="field-row">
            <div class="field">
              <label>PU</label>
              <input type="number" name="pu" min="0" max="1000" required />
            </div>
            <div class="field">
              <label>PPU</label>
              <input type="number" name="ppu" min="0" max="1000" required />
            </div>
          </div>
          <div class="field">
            <label>PBM</label>
            <input type="number" name="pbm" min="0" max="1000" required />
          </div>
          <p style="font-size:11px;color:var(--text-muted);margin:2px 0 10px;">Tes Literasi & Matematika</p>
          <div class="field-row">
            <div class="field">
              <label>Matematika</label>
              <input type="number" name="math" min="0" max="1000" required />
            </div>
            <div class="field">
              <label>Literasi Indonesia</label>
              <input type="number" name="indo" min="0" max="1000" required />
            </div>
          </div>
          <div class="field">
            <label>Literasi Inggris</label>
            <input type="number" name="english" min="0" max="1000" required />
          </div>
          <div class="modal__actions">
            <button type="button" class="btn btn--ghost" data-close style="flex:1;">Batal</button>
            <button type="submit" class="btn btn--primary" style="flex:1;">Simpan</button>
          </div>
        </form>
      </div>
    `);
    this._bindClose();
    document.getElementById('form-add-tryout').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      Tryout.add({
        date: fd.get('date'),
        pu: Number(fd.get('pu')),
        ppu: Number(fd.get('ppu')),
        pbm: Number(fd.get('pbm')),
        math: Number(fd.get('math')),
        indo: Number(fd.get('indo')),
        english: Number(fd.get('english')),
      });
      Modals.close();
      Utils.toast('Hasil tryout tersimpan', 'success');
    });
  },

  openAddTransaction() {
    this.open(`
      <div class="modal">
        <div class="modal__head">
          <h3>Tambah Transaksi</h3>
          <button class="modal__close" data-close><i data-lucide="x"></i></button>
        </div>
        <form id="form-add-tx">
          <div class="tx-type-toggle" id="tx-type-toggle">
            <button type="button" data-type="income">Pemasukan</button>
            <button type="button" data-type="expense" class="is-active">Pengeluaran</button>
          </div>
          <input type="hidden" name="type" value="expense" />
          <div class="field">
            <label>Jumlah (Rp)</label>
            <input type="number" name="amount" min="0" required />
          </div>
          <div class="field">
            <label>Kategori</label>
            <select name="category">
              ${FINANCE_CATEGORIES.map((c) => `<option>${c}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label>Catatan (opsional)</label>
            <input type="text" name="note" placeholder="mis. Modul latihan soal" />
          </div>
          <div class="field">
            <label>Tanggal</label>
            <input type="date" name="date" value="${Utils.todayISO()}" required />
          </div>
          <div class="modal__actions">
            <button type="button" class="btn btn--ghost" data-close style="flex:1;">Batal</button>
            <button type="submit" class="btn btn--primary" style="flex:1;">Simpan</button>
          </div>
        </form>
      </div>
    `);
    this._bindClose();

    const toggle = document.getElementById('tx-type-toggle');
    const hiddenType = document.querySelector('#form-add-tx input[name="type"]');
    toggle.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        toggle.querySelectorAll('button').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        hiddenType.value = btn.dataset.type;
      });
    });

    document.getElementById('form-add-tx').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      Finance.add({
        type: fd.get('type'),
        category: fd.get('category'),
        amount: Number(fd.get('amount')),
        note: fd.get('note'),
        date: fd.get('date'),
      });
      Modals.close();
    });
  },

  openSetSavingsTarget() {
    const current = Store.state.finance.savingsTarget;
    this.open(`
      <div class="modal">
        <div class="modal__head">
          <h3>Atur Target Tabungan</h3>
          <button class="modal__close" data-close><i data-lucide="x"></i></button>
        </div>
        <form id="form-savings-target">
          <div class="field">
            <label>Target Tabungan (Rp)</label>
            <input type="number" name="savingsTarget" min="0" step="10000" placeholder="mis. 5000000" value="${current ?? ''}" />
          </div>
          <div class="modal__actions">
            <button type="button" class="btn btn--ghost" data-close style="flex:1;">Batal</button>
            <button type="submit" class="btn btn--primary" style="flex:1;">Simpan</button>
          </div>
        </form>
      </div>
    `);
    this._bindClose();
    document.getElementById('form-savings-target').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const val = fd.get('savingsTarget');
      Finance.setSavingsTarget(val ? Number(val) : null);
      Modals.close();
    });
  },

  _bindClose() {
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => this.close());
    });
  },
};

window.Modals = Modals;
