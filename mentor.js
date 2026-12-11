/**
 * mentor.js — AI Mentor page.
 *
 * "AI" here is a deterministic, rule-based analysis engine that runs
 * entirely client-side against the user's own stored data (no network
 * calls, matching the app's local-only, no-login data model). It reads
 * tryout scores + study hours + target and produces a structured
 * analysis and a suggested weekly schedule.
 */

const SUBJECT_TIPS = {
  pu: 'Latih soal penalaran logis dan analitis 15-20 menit setiap hari, fokus pada tipe soal yang sering salah.',
  ppu: 'Perbanyak baca isu terkini dan latih soal pengetahuan umum secara rutin agar lebih terbiasa dengan polanya.',
  pbm: 'Latih membaca cepat dan menemukan ide pokok, lalu kerjakan soal kebahasaan dengan timer.',
  math: 'Perkuat konsep dasar (aljabar, fungsi, statistika) sebelum mengejar soal HOTS.',
  indo: 'Perbanyak membaca teks panjang dan latih menemukan ide pokok dengan cepat.',
  english: 'Tambah kosakata akademik dan latih reading comprehension dengan timer.',
};

const Mentor = {
  render() {
    const hasResult = this._lastResult !== undefined;
    document.getElementById('mentor-result').classList.toggle('is-visible', !!hasResult);
    if (hasResult) this._paint(this._lastResult);
  },

  analyze() {
    const s = Store.state;
    if (!s.tryouts.length) {
      Utils.toast('Tambahkan minimal satu data tryout dulu, ya.', 'danger');
      return;
    }

    const latest = [...s.tryouts].sort((a, b) => new Date(b.date) - new Date(a.date))[0];
    const scores = {};
    SUBJECT_FIELDS.forEach((k) => { scores[k] = Number(latest[k]) || 0; });
    const entries = Object.entries(scores).sort((a, b) => a[1] - b[1]);
    const weakestKey = entries[0][0];
    const strongestKey = entries[entries.length - 1][0];
    const avgScore = Utils.avgTryout(latest);

    const weekMins = Utils.minutesThisWeek(s.studyLog);
    const weekHours = (weekMins / 60).toFixed(1);
    const targetScore = s.target.targetScore;
    const gap = targetScore ? targetScore - avgScore : null;

    let recommendedHoursPerDay;
    if (gap === null) recommendedHoursPerDay = 2;
    else if (gap <= 0) recommendedHoursPerDay = 1.5;
    else if (gap < 30) recommendedHoursPerDay = 2;
    else if (gap < 60) recommendedHoursPerDay = 2.5;
    else recommendedHoursPerDay = 3.5;

    const overall = gap === null
      ? `Skor rata-rata tryout terakhirmu adalah ${avgScore}. Tambahkan target universitas di halaman University Target agar analisis lebih akurat.`
      : gap <= 0
        ? `Kerja bagus! Skor rata-ratamu (${avgScore}) sudah mencapai target (${targetScore}). Fokus sekarang adalah menjaga konsistensi, bukan menambah beban belajar.`
        : `Skor rata-ratamu saat ini ${avgScore}, masih ${gap} poin dari target ${targetScore}. Ini bisa dikejar dengan belajar terarah pada subtes terlemah selama beberapa minggu ke depan.`;

    const tips = [
      SUBJECT_TIPS[weakestKey],
      weekHours < recommendedHoursPerDay * 5
        ? `Jam belajarmu minggu ini (${weekHours} jam) masih di bawah target realistis. Coba tambah sesi pendek 30 menit di pagi hari.`
        : `Konsistensi jam belajarmu minggu ini (${weekHours} jam) sudah cukup baik — pertahankan.`,
      'Gunakan Pomodoro (25/5) saat mengerjakan subtes terlemah agar tetap fokus tanpa burnout.',
      'Kerjakan tryout penuh minimal 2 minggu sekali untuk melatih stamina ujian.',
    ];

    const result = {
      avgScore, weakestKey, strongestKey, gap, recommendedHoursPerDay, overall, tips,
      schedule: this._buildSchedule(weakestKey, strongestKey, recommendedHoursPerDay),
    };
    this._lastResult = result;
    Store.update(() => { Store.logActivity('Menjalankan analisis AI Mentor', 'brain-circuit'); });
    this._paint(result);
    document.getElementById('mentor-result').classList.add('is-visible');
    document.getElementById('mentor-result').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  },

  _buildSchedule(weakestKey, strongestKey, hoursPerDay) {
    const minutesPerDay = Math.round(hoursPerDay * 60);
    const primaryMins = Math.round(minutesPerDay * 0.55);
    const secondaryMins = minutesPerDay - primaryMins;
    const order = SUBJECT_FIELDS.filter((k) => k !== weakestKey && k !== strongestKey);
    const rotation = [weakestKey, order[0], weakestKey, order[1] || order[0], weakestKey, strongestKey];

    return DAY_KEYS.slice(0, 6).map((day, i) => {
      const secondary = rotation[i];
      return {
        day,
        blocks: [
          { time: '19:00', duration: primaryMins, subject: SUBJECT_SHORT[weakestKey] },
          { time: this._addMinutes('19:00', primaryMins + 15), duration: secondaryMins, subject: SUBJECT_SHORT[secondary] },
          { time: this._addMinutes('19:00', primaryMins + 15 + secondaryMins), duration: null, subject: 'Review kesalahan' },
        ],
      };
    });
  },

  _addMinutes(time, mins) {
    const [h, m] = time.split(':').map(Number);
    const total = h * 60 + m + mins;
    const hh = Math.floor(total / 60) % 24;
    const mm = total % 60;
    return `${hh.toString().padStart(2, '0')}:${mm.toString().padStart(2, '0')}`;
  },

  _paint(result) {
    document.getElementById('mentor-overall').textContent = result.overall;
    document.getElementById('mentor-weakest').textContent = SUBJECT_SHORT[result.weakestKey];
    document.getElementById('mentor-strongest').textContent = SUBJECT_SHORT[result.strongestKey];
    document.getElementById('mentor-hours').textContent = `${result.recommendedHoursPerDay} jam/hari`;

    document.getElementById('mentor-tips').innerHTML = result.tips.map((t) => `
      <li><i data-lucide="check-circle-2"></i><span>${Utils.escapeHTML(t)}</span></li>
    `).join('');
    renderIcons();

    const scheduleEl = document.getElementById('mentor-schedule');
    scheduleEl.innerHTML = result.schedule.map((d) => `
      <div class="mentor-schedule-day">
        <strong>${DAY_LABELS[d.day]}</strong>
        <div class="schedule-mini" style="margin-top:6px;">
          ${d.blocks.map((b) => `
            <div class="schedule-mini__item">
              <span class="schedule-mini__time">${b.time}</span>
              <span class="schedule-mini__subject">${b.subject}${b.duration ? ` (${b.duration}m)` : ''}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `).join('');
  },

  applyScheduleToPlanner() {
    if (!this._lastResult) return;
    Store.update((st) => {
      this._lastResult.schedule.forEach((d) => {
        st.schedule[d.day] = d.blocks
          .filter((b) => b.duration)
          .map((b) => ({ id: uid(), time: b.time, subject: b.subject, duration: b.duration }));
      });
      Store.logActivity('Menerapkan jadwal rekomendasi AI Mentor ke Study Planner', 'sparkles');
    });
    Utils.toast('Jadwal rekomendasi diterapkan ke Study Planner ✨', 'success');
  },
};

window.Mentor = Mentor;
