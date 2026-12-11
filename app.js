/**
 * app.js — bootstraps the app: routing between pages, sidebar/topnav
 * behaviour, and static event bindings that live outside individual
 * page render functions.
 */

const PAGES = ['dashboard', 'planner', 'tryout', 'mentor', 'target', 'finance', 'settings'];

const App = {
  currentPage: 'dashboard',

  init() {
    Store.load();
    document.documentElement.setAttribute('data-theme', Store.state.settings.theme);

    Modals.init();
    this._bindNav();
    this._bindTopnav();
    this._bindPlannerControls();
    this._bindTryoutControls();
    this._bindMentorControls();
    this._bindTargetControls();
    this._bindFinanceControls();
    this._bindSettingsControls();

    const initial = (location.hash || '#dashboard').replace('#', '');
    this.goTo(PAGES.includes(initial) ? initial : 'dashboard');
    window.addEventListener('hashchange', () => {
      const page = location.hash.replace('#', '');
      if (PAGES.includes(page)) this.goTo(page, false);
    });
  },

  goTo(page, updateHash = true) {
    this.currentPage = page;
    document.querySelectorAll('.page').forEach((el) => el.classList.toggle('is-active', el.id === `page-${page}`));
    document.querySelectorAll('.nav-item').forEach((el) => el.classList.toggle('is-active', el.dataset.page === page));
    if (updateHash) location.hash = page;
    this.rerenderCurrentPage();

    // Close mobile sidebar after navigating.
    document.getElementById('sidebar').classList.remove('is-open');
    document.getElementById('sidebar-scrim').classList.remove('is-open');
  },

  rerenderCurrentPage() {
    const renderers = {
      dashboard: () => Dashboard.render(),
      planner: () => Planner.render(),
      tryout: () => Tryout.render(),
      mentor: () => Mentor.render(),
      target: () => Target.render(),
      finance: () => Finance.render(),
      settings: () => Settings.render(),
    };
    (renderers[this.currentPage] || (() => {}))();
  },

  rerenderAll() {
    Dashboard.render();
    Planner.render();
    Tryout.render();
    Mentor.render();
    Target.render();
    Finance.render();
    Settings.render();
  },

  _bindNav() {
    document.querySelectorAll('.nav-item').forEach((item) => {
      item.addEventListener('click', () => this.goTo(item.dataset.page));
    });
    document.getElementById('menu-toggle').addEventListener('click', () => {
      document.getElementById('sidebar').classList.add('is-open');
      document.getElementById('sidebar-scrim').classList.add('is-open');
    });
    document.getElementById('sidebar-scrim').addEventListener('click', () => {
      document.getElementById('sidebar').classList.remove('is-open');
      document.getElementById('sidebar-scrim').classList.remove('is-open');
    });
  },

  _bindTopnav() {
    const s = Store.state;
    document.getElementById('countdown-days').textContent = Math.max(Utils.daysUntil(s.user.targetDate), 0);
    document.getElementById('topnav-avatar').textContent = (s.user.name || 'A').trim().charAt(0).toUpperCase();
  },

  _bindPlannerControls() {
    document.getElementById('planner-generate-ai').addEventListener('click', () => Planner.generateWithAI());
    document.getElementById('pomodoro-toggle').addEventListener('click', () => Planner.togglePomodoro());
    document.getElementById('pomodoro-reset').addEventListener('click', () => Planner.resetPomodoro());

    const checklistForm = document.getElementById('form-add-checklist');
    checklistForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('checklist-input');
      Planner.addChecklistItem(input.value);
      input.value = '';
    });

    let notesTimer;
    document.getElementById('planner-notes').addEventListener('input', (e) => {
      clearTimeout(notesTimer);
      notesTimer = setTimeout(() => Planner.saveNotes(e.target.value), 400);
    });
  },

  _bindTryoutControls() {
    document.getElementById('tryout-add-btn').addEventListener('click', () => Modals.openAddTryout());
  },

  _bindMentorControls() {
    document.getElementById('mentor-analyze-btn').addEventListener('click', () => Mentor.analyze());
    document.getElementById('mentor-apply-schedule-btn').addEventListener('click', () => Mentor.applyScheduleToPlanner());
  },

  _bindTargetControls() {
    document.getElementById('form-target').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      Target.save({
        university: fd.get('university').trim(),
        major: fd.get('major').trim(),
        targetScore: fd.get('targetScore') ? Number(fd.get('targetScore')) : null,
      });
    });
  },

  _bindFinanceControls() {
    document.getElementById('finance-add-btn').addEventListener('click', () => Modals.openAddTransaction());
    document.getElementById('finance-savings-target-btn').addEventListener('click', () => Modals.openSetSavingsTarget());
  },

  _bindSettingsControls() {
    document.querySelectorAll('#theme-toggle button').forEach((btn) => {
      btn.addEventListener('click', () => Settings.setTheme(btn.dataset.theme));
    });
    document.getElementById('form-settings-profile').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      Settings.saveProfile(fd.get('name').trim(), fd.get('targetDate'));
      this._bindTopnav();
    });
    document.getElementById('settings-reset-btn').addEventListener('click', () => Settings.resetData());
    document.getElementById('settings-export-btn').addEventListener('click', () => Settings.exportData());
    document.getElementById('settings-import-input').addEventListener('change', (e) => {
      Settings.importData(e.target.files[0]);
      e.target.value = '';
    });
  },
};

document.addEventListener('DOMContentLoaded', () => App.init());
window.App = App;
