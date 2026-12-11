/**
 * settings.js — Theme toggle, data reset, export/import JSON.
 */

const Settings = {
  render() {
    const theme = Store.state.settings.theme;
    document.querySelectorAll('#theme-toggle button').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.theme === theme);
    });
    document.getElementById('settings-name-input').value = Store.state.user.name;
    document.getElementById('settings-target-date').value = Store.state.user.targetDate;
  },

  setTheme(theme) {
    Store.update((st) => { st.settings.theme = theme; });
    document.documentElement.setAttribute('data-theme', theme);
    this.render();
    // Charts read CSS variables at render time, so redraw the active page's chart.
    App.rerenderCurrentPage();
  },

  saveProfile(name, targetDate) {
    Store.update((st) => {
      st.user.name = name || st.user.name;
      if (targetDate) st.user.targetDate = targetDate;
    });
    Dashboard.render();
    Utils.toast('Profil disimpan', 'success');
  },

  resetData() {
    if (!confirm('Yakin ingin menghapus semua data? Tindakan ini tidak bisa dibatalkan.')) return;
    Store.reset();
    document.documentElement.setAttribute('data-theme', Store.state.settings.theme);
    App.rerenderAll();
    Utils.toast('Semua data telah direset', 'success');
  },

  exportData() {
    const dataStr = Store.exportJSON();
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ascend-backup-${Utils.todayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    Utils.toast('Data berhasil diekspor', 'success');
  },

  importData(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        Store.importJSON(reader.result);
        document.documentElement.setAttribute('data-theme', Store.state.settings.theme);
        App.rerenderAll();
        Utils.toast('Data berhasil diimpor', 'success');
      } catch (err) {
        console.error('[Ascend] Import failed:', err);
        Utils.toast('Gagal mengimpor: file JSON tidak valid', 'danger');
      }
    };
    reader.onerror = () => Utils.toast('Gagal membaca file', 'danger');
    reader.readAsText(file);
  },
};

window.Settings = Settings;
