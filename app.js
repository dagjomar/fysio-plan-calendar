/**
 * app.js
 * Treningskalender for akillesopptrening, frem til 25. januar 2027.
 */

import {
  generatePlan,
  calculateStats,
  isDayTrained,
  getDayExercises,
  getDayProgress,
  extendDateByWeeks,
  formatDateKey,
  formatCount,
  formatCm,
  parseCalfCm,
  parseDateKey,
  formatNorwegianDate,
  recordCalfMeasurement,
  latestCalfMeasurement,
  cloneExerciseSet,
  categoryOf,
  CATEGORIES,
  GUIDE_SECTIONS,
  PLAN_START,
  PLAN_END,
  CALF_START_CM,
  CALF_TARGET_CM
} from './tracker-core.js';

const STORAGE_KEY = 'fysio_plan_akilles_storage_v1';
const START_REHAB_WEEK = 24;

let state = {
  completedDays: {},
  completedExercises: {},
  skippedDays: {},
  dayExercises: {},
  exerciseSet: null,
  calfLog: [],
  listFilter: 'alle',
  theme: 'light',
  selectedDateKey: null,
  endDate: PLAN_END
};

let currentPlan = null;
let pendingSkipDay = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state = { ...state, ...parsed };
    }
  } catch (err) {
    console.warn('Kunne ikke laste tilstand fra localStorage:', err);
  }

  if (!state.endDate || state.endDate < PLAN_END) {
    state.endDate = PLAN_END;
  }
  if (!Array.isArray(state.exerciseSet)) {
    state.exerciseSet = cloneExerciseSet();
  }
  if (!Array.isArray(state.calfLog)) state.calfLog = [];
  if (!state.completedDays) state.completedDays = {};
  if (!state.completedExercises) state.completedExercises = {};
  if (!state.skippedDays) state.skippedDays = {};
  if (state.listFilter !== 'muskel' && state.listFilter !== 'spenst') {
    state.listFilter = 'alle';
  }
  delete state.notes;
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Kunne ikke lagre tilstand til localStorage:', err);
  }
}

function init() {
  loadState();

  const savedTheme = state.theme || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  applyTheme(savedTheme);

  rebuildPlan();

  const todayKey = formatDateKey(new Date());
  const foundToday = currentPlan.days.find((d) => d.dateKey === todayKey);

  if (!(state.selectedDateKey && currentPlan.days.some((d) => d.dateKey === state.selectedDateKey))) {
    state.selectedDateKey = foundToday ? foundToday.dateKey : currentPlan.days[0].dateKey;
  }

  setupEventListeners();
  renderGuide();
  renderAll();
}

function rebuildPlan() {
  const endDate = state.endDate || PLAN_END;
  currentPlan = generatePlan(
    PLAN_START,
    endDate,
    START_REHAB_WEEK,
    {},
    state.skippedDays || {}
  );
}

function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  saveState();
}

function setupEventListeners() {
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });
  }

  const infoToggleBtn = document.getElementById('infoToggleBtn');
  const guideAccordion = document.getElementById('guideAccordion');
  if (infoToggleBtn && guideAccordion) {
    infoToggleBtn.addEventListener('click', () => {
      guideAccordion.open = !guideAccordion.open;
      if (guideAccordion.open) {
        guideAccordion.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }

  const resetBtn = document.getElementById('resetCheckboxesBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (confirm('Vil du nullstille avkrysninger og overhoppede dager? Øvelseslisten og leggmål blir liggende.')) {
        state.completedDays = {};
        state.completedExercises = {};
        state.skippedDays = {};
        state.dayExercises = {};
        rebuildPlan();
        saveState();
        renderAll();
      }
    });
  }

  const extendBtn = document.getElementById('extendCalendarBtn');
  if (extendBtn) {
    extendBtn.addEventListener('click', () => {
      const currentEnd = state.endDate || PLAN_END;
      state.endDate = extendDateByWeeks(currentEnd, 4);
      rebuildPlan();
      saveState();
      renderAll();
    });
  }

  const prevDayBtn = document.getElementById('prevDayBtn');
  if (prevDayBtn) prevDayBtn.addEventListener('click', () => stepDay(-1));

  const nextDayBtn = document.getElementById('nextDayBtn');
  if (nextDayBtn) nextDayBtn.addEventListener('click', () => stepDay(1));

  const todayJumpBtn = document.getElementById('todayJumpBtn');
  if (todayJumpBtn) {
    todayJumpBtn.addEventListener('click', () => {
      const todayKey = formatDateKey(new Date());
      const hasToday = currentPlan.days.find((d) => d.dateKey === todayKey);
      selectDate(hasToday ? todayKey : currentPlan.days[0].dateKey);
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    document.getElementById('skipModal')?.classList.add('hidden');
    document.getElementById('exerciseModal')?.classList.add('hidden');
    pendingSkipDay = null;
  });

  setupModalListeners();
  setupSkipModalListeners();
}

function stepDay(offset) {
  const currentIndex = currentPlan.days.findIndex((d) => d.dateKey === state.selectedDateKey);
  if (currentIndex === -1) return;
  const newIndex = currentIndex + offset;
  if (newIndex >= 0 && newIndex < currentPlan.days.length) {
    selectDate(currentPlan.days[newIndex].dateKey);
  }
}

function selectDate(dateKey) {
  state.selectedDateKey = dateKey;
  saveState();
  renderHeatmap();
  renderSelectedDayView();
  const card = document.getElementById('dayActionCard');
  if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function setupModalListeners() {
  const editExercisesBtn = document.getElementById('editExercisesBtn');
  const exerciseModal = document.getElementById('exerciseModal');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const saveExercisesBtn = document.getElementById('saveExercisesBtn');
  const restoreDefaultBtn = document.getElementById('restoreDefaultExercisesBtn');
  const addModalExerciseBtn = document.getElementById('addModalExerciseBtn');

  if (!editExercisesBtn || !exerciseModal) return;

  editExercisesBtn.addEventListener('click', () => {
    populateModalExercises();
    exerciseModal.classList.remove('hidden');
  });

  exerciseModal.addEventListener('click', (event) => {
    if (event.target === exerciseModal) exerciseModal.classList.add('hidden');
  });

  if (closeModalBtn) {
    closeModalBtn.addEventListener('click', () => {
      exerciseModal.classList.add('hidden');
    });
  }

  if (saveExercisesBtn) {
    saveExercisesBtn.addEventListener('click', () => {
      saveModalExercises();
      exerciseModal.classList.add('hidden');
      saveState();
      renderAll();
    });
  }

  if (restoreDefaultBtn) {
    restoreDefaultBtn.addEventListener('click', () => {
      if (confirm('Vil du tilbakestille øvelseslisten til standardopplegget?')) {
        state.exerciseSet = cloneExerciseSet();
        saveState();
        populateModalExercises();
        renderAll();
      }
    });
  }

  if (addModalExerciseBtn) {
    addModalExerciseBtn.addEventListener('click', () => {
      appendModalExerciseCard({
        id: `ex-${Date.now()}`,
        name: '',
        target: '',
        description: '',
        category: 'muskel'
      });
    });
  }
}

function populateModalExercises() {
  const container = document.getElementById('modalExercisesForm');
  if (!container) return;
  container.innerHTML = '';
  const list = Array.isArray(state.exerciseSet) ? state.exerciseSet : cloneExerciseSet();
  list.forEach((exercise) => appendModalExerciseCard(exercise));
}

function appendModalExerciseCard(exercise) {
  const container = document.getElementById('modalExercisesForm');
  if (!container) return;

  const card = document.createElement('div');
  card.className = 'exercise-form-card';
  card.dataset.id = exercise.id;
  card.innerHTML = `
    <div class="form-group">
      <label>Øvelse</label>
      <input type="text" class="modal-ex-name" value="${escapeHtml(exercise.name)}" />
    </div>
    <div class="form-group">
      <label>Mål / sett × repetisjoner</label>
      <input type="text" class="modal-ex-target" value="${escapeHtml(exercise.target || '')}" />
    </div>
    <div class="form-group">
      <label>Kort tips</label>
      <input type="text" class="modal-ex-desc" value="${escapeHtml(exercise.description || '')}" />
    </div>
    <div class="form-group">
      <label>Gruppe</label>
      <select class="modal-ex-cat">
        <option value="muskel" ${categoryOf(exercise) === 'muskel' ? 'selected' : ''}>Muskelbygging</option>
        <option value="spenst" ${categoryOf(exercise) === 'spenst' ? 'selected' : ''}>Spenst</option>
      </select>
    </div>
    <button type="button" class="btn-remove-line modal-ex-remove">Fjern fra listen</button>
  `;
  card.querySelector('.modal-ex-remove').addEventListener('click', () => {
    card.remove();
  });
  container.appendChild(card);
}

function saveModalExercises() {
  const cards = document.querySelectorAll('#modalExercisesForm .exercise-form-card');
  const updated = [];
  cards.forEach((card, index) => {
    const name = card.querySelector('.modal-ex-name').value.trim();
    if (!name) return;
    updated.push({
      id: card.dataset.id || `ex-${Date.now()}-${index}`,
      name,
      target: card.querySelector('.modal-ex-target').value.trim() || 'Etter behov',
      description: card.querySelector('.modal-ex-desc').value.trim(),
      category: categoryOf({ category: card.querySelector('.modal-ex-cat').value })
    });
  });
  state.exerciseSet = updated;
}

function setupSkipModalListeners() {
  const skipModal = document.getElementById('skipModal');
  const closeSkipModalBtn = document.getElementById('closeSkipModalBtn');
  const cancelSkipBtn = document.getElementById('cancelSkipBtn');
  const confirmSkipBtn = document.getElementById('confirmSkipBtn');
  if (!skipModal) return;

  const closeModal = () => {
    skipModal.classList.add('hidden');
    pendingSkipDay = null;
  };

  if (closeSkipModalBtn) closeSkipModalBtn.addEventListener('click', closeModal);
  if (cancelSkipBtn) cancelSkipBtn.addEventListener('click', closeModal);
  skipModal.addEventListener('click', (event) => {
    if (event.target === skipModal) closeModal();
  });

  if (confirmSkipBtn) {
    confirmSkipBtn.addEventListener('click', () => {
      if (!pendingSkipDay) return;
      const selectedRadio = document.querySelector('input[name="skipOptionRadio"]:checked');
      const skipOption = selectedRadio ? selectedRadio.value : 'shift';

      if (!state.skippedDays) state.skippedDays = {};
      state.skippedDays[pendingSkipDay.dateKey] = skipOption;
      if (state.completedDays) delete state.completedDays[pendingSkipDay.dateKey];
      if (state.completedExercises) delete state.completedExercises[pendingSkipDay.dateKey];

      closeModal();
      rebuildPlan();
      saveState();
      renderAll();
    });
  }
}

function openSkipModal(day) {
  pendingSkipDay = day;
  const skipModal = document.getElementById('skipModal');
  const titleEl = document.getElementById('skipModalTitle');
  const introEl = document.getElementById('skipModalIntro');

  if (titleEl) titleEl.textContent = `Hopp over: ${day.formattedDate}`;
  if (introEl) {
    introEl.textContent = `Velg hvordan planen skal justeres for ${day.formattedDate} (uke ${day.rehabWeek}, økt ${day.workoutNumber}):`;
  }

  const shiftRadio = document.querySelector('input[name="skipOptionRadio"][value="shift"]');
  if (shiftRadio) shiftRadio.checked = true;
  if (skipModal) skipModal.classList.remove('hidden');
}

function renderAll() {
  renderHeaderStats();
  renderHeatmap();
  renderSelectedDayView();
}

function renderHeaderStats() {
  const stats = calculateStats(currentPlan, state);
  const label = document.getElementById('compactProgressLabel');
  if (label) {
    label.textContent = `${stats.completedWorkouts} av ${stats.totalWorkouts} økter (${stats.percentage}%)`;
  }

  const badge = document.querySelector('.brand-badge');
  if (badge && currentPlan.days.length > 0) {
    const firstWeek = currentPlan.days[0].rehabWeek;
    const lastWeek = currentPlan.days[currentPlan.days.length - 1].rehabWeek;
    badge.textContent = `Uke ${firstWeek}–${lastWeek}`;
  }

  const heatmapTitle = document.getElementById('heatmapTitle');
  if (heatmapTitle && currentPlan.days.length > 0) {
    const firstDay = currentPlan.days[0];
    const lastDay = currentPlan.days[currentPlan.days.length - 1];
    const firstYear = firstDay.date.getFullYear();
    const lastYear = lastDay.date.getFullYear();
    heatmapTitle.textContent = `Fremdrift ${firstDay.dayNumber}. ${firstDay.monthName.slice(0, 3)} ${firstYear} – ${lastDay.dayNumber}. ${lastDay.monthName.slice(0, 3)} ${lastYear}`;
  }

  renderStatusChips(stats);
  updateCalfReadout();
}

function renderStatusChips(stats) {
  const el = document.getElementById('statusChips');
  if (!el) return;

  const chips = [];
  if (stats.currentStreak > 0) {
    const unit = stats.currentStreak === 1 ? 'økt' : 'økter';
    chips.push(`<span class="status-chip">Serie: ${stats.currentStreak} ${unit}</span>`);
  }

  if (stats.milestone.next) {
    const unit = stats.milestone.remaining === 1 ? 'økt' : 'økter';
    chips.push(`<span class="status-chip">Neste merke: ${stats.milestone.next} · ${stats.milestone.remaining} ${unit} igjen</span>`);
  } else if (stats.milestone.latest) {
    chips.push(`<span class="status-chip">Merke: ${stats.milestone.latest} økter</span>`);
  }

  const calf = latestCalfMeasurement(state);
  if (calf) {
    const done = calf.cm >= CALF_TARGET_CM ? ' is-done' : '';
    chips.push(`<span class="status-chip${done}">Høyre legg ${formatCm(calf.cm)} cm · mål ${CALF_TARGET_CM}</span>`);
  } else {
    chips.push(`<span class="status-chip">Høyre legg ${CALF_START_CM} cm ved start · mål ${CALF_TARGET_CM}</span>`);
  }

  if (stats.nudge) {
    const warn = stats.nudge.type === 'missed' ? ' warn' : '';
    chips.push(`<span class="status-chip${warn}">${escapeHtml(stats.nudge.text)}</span>`);
  }

  el.innerHTML = chips.join('');
}

function renderHeatmap() {
  const grid = document.getElementById('heatmapGrid');
  if (!grid) return;

  grid.innerHTML = '';
  const todayKey = formatDateKey(new Date());

  currentPlan.days.forEach((day) => {
    const trained = isDayTrained(day, state);
    const isSelected = day.dateKey === state.selectedDateKey;
    const isToday = day.dateKey === todayKey;
    const progress = getDayProgress(day, state);

    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'heat-box';
    cell.dataset.dateKey = day.dateKey;

    if (day.isSkipped) cell.classList.add('status-skipped');
    else if (day.isWorkoutDay) cell.classList.add(trained ? 'status-completed' : 'status-workout');
    else cell.classList.add('status-rest');

    if (isSelected) cell.classList.add('is-selected');
    if (isToday) cell.classList.add('is-today');

    const dayShortNor = day.dayNameShort.slice(0, 2);
    cell.innerHTML = `
      <span class="heat-day">${dayShortNor}</span>
      <span class="heat-num">${day.dayNumber}</span>
      ${trained ? '<span class="heat-check">✓</span>' : day.isSkipped ? '<span class="heat-check">✕</span>' : ''}
    `;

    let tooltip = `${day.formattedDate}: `;
    if (day.isSkipped) {
      tooltip += day.skipOption === 'shift' ? 'Hoppet over (forskyv resten)' : 'Hoppet over (ikke forskjøvet)';
    } else if (day.isWorkoutDay) {
      tooltip += trained
        ? `Økt ${day.workoutNumber} trent · ${formatCount(progress.checked, progress.total)}`
        : `Økt ${day.workoutNumber} planlagt · ${formatCount(progress.checked, progress.total)}`;
    } else {
      tooltip += 'Hviledag';
    }
    cell.title = tooltip;
    cell.setAttribute('aria-label', tooltip);

    cell.addEventListener('click', () => selectDate(day.dateKey));
    grid.appendChild(cell);
  });
}

function renderSelectedDayView() {
  const day = currentPlan.days.find((d) => d.dateKey === state.selectedDateKey) || currentPlan.days[0];
  const trained = isDayTrained(day, state);
  const todayKey = formatDateKey(new Date());
  const isToday = day.dateKey === todayKey;
  const progress = getDayProgress(day, state);

  const titleEl = document.getElementById('selectedDayTitle');
  const subEl = document.getElementById('selectedDaySub');
  const todayChip = document.getElementById('todayJumpBtn');

  if (titleEl) titleEl.textContent = day.formattedDate;

  if (subEl) {
    if (day.isSkipped) {
      const modeText = day.skipOption === 'shift' ? 'Planen videre er forskjøvet' : 'Ikke forskjøvet';
      subEl.innerHTML = `Uke ${day.rehabWeek} · <span class="tag-skipped">Hoppet over (${modeText})</span>`;
    } else if (day.isWorkoutDay) {
      subEl.innerHTML = `Uke ${day.rehabWeek} · <strong>Økt ${day.workoutNumber} av ${currentPlan.totalWorkoutDays}</strong>${trained ? ' · <span class="tag-done">Trent</span>' : ''}`;
    } else {
      subEl.innerHTML = `Uke ${day.rehabWeek} · <strong>Hviledag</strong>`;
    }
  }

  if (todayChip) {
    if (isToday) {
      todayChip.classList.add('active-today');
      todayChip.textContent = 'I dag';
    } else {
      todayChip.classList.remove('active-today');
      todayChip.textContent = 'Gå til i dag';
    }
  }

  const dayIndex = currentPlan.days.findIndex((d) => d.dateKey === day.dateKey);
  const prevBtn = document.getElementById('prevDayBtn');
  const nextBtn = document.getElementById('nextDayBtn');
  if (prevBtn) prevBtn.disabled = dayIndex === 0;
  if (nextBtn) nextBtn.disabled = dayIndex === currentPlan.days.length - 1;

  const card = document.getElementById('dayActionCard');
  if (!card) return;

  if (day.isSkipped) {
    const modeDesc = day.skipOption === 'shift'
      ? 'Planen videre er forskjøvet slik at neste hviledag ble treningsdag.'
      : 'Dagen utgikk uten at dagene etter ble flyttet.';
    card.className = 'day-action-card skipped';
    card.innerHTML = `
      <div class="skipped-row">
        <span class="skipped-badge-icon" aria-hidden="true">⏭</span>
        <div class="skipped-row-body">
          <div class="skipped-row-title">Hoppet over treningsdag</div>
          <div class="skipped-row-text">${modeDesc}</div>
        </div>
      </div>
      <div class="card-action-bar">
        <button id="restoreSkippedDayBtn" class="btn-restore-skipped" type="button">
          Angre hopp over
        </button>
      </div>
    `;
    card.querySelector('#restoreSkippedDayBtn').addEventListener('click', () => {
      if (state.skippedDays) delete state.skippedDays[day.dateKey];
      rebuildPlan();
      saveState();
      renderAll();
    });
    return;
  }

  if (!day.isWorkoutDay) {
    card.className = 'day-action-card rest';
    card.innerHTML = `
      <div class="rest-row">
        <span class="rest-badge-icon" aria-hidden="true">○</span>
        <div class="rest-row-body">
          <div class="rest-row-title">Hviledag</div>
          <div class="rest-row-text">
            Senen bruker 36–48 timer mellom øktene. Ingen tung belastning og ingen hopp i dag.
          </div>
        </div>
      </div>
    `;
    return;
  }

  card.className = `day-action-card workout ${trained ? 'is-completed' : ''}`;
  card.innerHTML = `
    <div class="day-counter" aria-live="polite">
      <div class="day-counter-main"><strong>${progress.checked}</strong> av ${progress.total}</div>
      <p class="day-counter-note">Samme liste neste økt. Kryssene gjelder bare denne dagen.</p>
    </div>
    <div class="card-action-bar">
      <button id="toggleWorkoutDoneBtn" type="button" class="btn-master-toggle ${trained ? 'btn-completed' : 'btn-pending'}">
        ${trained ? 'Trening registrert' : 'Marker som trent'}
      </button>
      <button id="openSkipModalBtn" type="button" class="btn-skip-action">Hopp over</button>
    </div>
    <div class="cat-tabs" role="tablist" aria-label="Øvelsesgrupper">
      ${filterTab('alle', 'Alle')}
      ${CATEGORIES.map((category) => filterTab(category.id, `${category.label} ${formatCount(progress.byCategory[category.id].checked, progress.byCategory[category.id].total)}`)).join('')}
    </div>
    ${groupsHtml(day, progress)}
    <form class="add-line-form" id="addDayLineForm">
      <input type="text" class="input-add-name" id="newExerciseName" placeholder="Legg til øvelse i listen…" required autocomplete="off" />
      <input type="text" class="input-add-target" id="newExerciseTarget" placeholder="Mål / reps" autocomplete="off" />
      <select id="newExerciseCategory" class="input-add-category" aria-label="Gruppe">
        <option value="muskel" ${state.listFilter === 'spenst' ? '' : 'selected'}>Muskelbygging</option>
        <option value="spenst" ${state.listFilter === 'spenst' ? 'selected' : ''}>Spenst</option>
      </select>
      <button type="submit" class="btn-add-line">Legg til</button>
    </form>
  `;

  card.querySelectorAll('.cat-tab').forEach((button) => {
    button.addEventListener('click', () => {
      state.listFilter = button.dataset.filter;
      saveState();
      renderSelectedDayView();
    });
  });

  card.querySelectorAll('.compact-ex-check').forEach((checkbox) => {
    checkbox.addEventListener('change', (event) => {
      const exId = event.target.dataset.exId;
      const wasTrained = isDayTrained(day, state);
      if (!state.completedExercises[day.dateKey]) state.completedExercises[day.dateKey] = {};
      if (event.target.checked) state.completedExercises[day.dateKey][exId] = true;
      else delete state.completedExercises[day.dateKey][exId];

      if (!wasTrained && isDayTrained(day, state)) {
        triggerConfetti();
        triggerVibration();
      }
      saveState();
      renderHeaderStats();
      renderHeatmap();
      renderSelectedDayView();
    });
  });

  card.querySelector('#toggleWorkoutDoneBtn').addEventListener('click', () => {
    const currentlyDone = isDayTrained(day, state);
    if (currentlyDone) {
      delete state.completedDays[day.dateKey];
      if (state.completedExercises[day.dateKey]) state.completedExercises[day.dateKey] = {};
    } else {
      state.completedDays[day.dateKey] = true;
      triggerConfetti();
      triggerVibration();
    }
    saveState();
    renderHeaderStats();
    renderHeatmap();
    renderSelectedDayView();
  });

  card.querySelectorAll('.btn-remove-line').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      const exId = button.dataset.exId;
      const exercise = (state.exerciseSet || []).find((item) => item.id === exId);
      const label = exercise ? exercise.name : 'denne øvelsen';
      if (!confirm(`Fjerne «${label}» fra listen på alle økter?`)) return;
      state.exerciseSet = (state.exerciseSet || []).filter((item) => item.id !== exId);
      saveState();
      renderHeaderStats();
      renderHeatmap();
      renderSelectedDayView();
    });
  });

  card.querySelector('#addDayLineForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const name = card.querySelector('#newExerciseName').value.trim();
    const target = card.querySelector('#newExerciseTarget').value.trim();
    const category = card.querySelector('#newExerciseCategory').value;
    if (!name) return;
    state.exerciseSet = (state.exerciseSet || cloneExerciseSet()).concat([{
      id: `ex-${Date.now()}`,
      name,
      target: target || 'Etter behov',
      description: '',
      category: categoryOf({ category })
    }]);
    saveState();
    renderHeaderStats();
    renderHeatmap();
    renderSelectedDayView();
  });

  card.querySelector('#openSkipModalBtn').addEventListener('click', () => openSkipModal(day));
}

function filterTab(id, label) {
  const selected = state.listFilter === id;
  return `<button type="button" class="cat-tab" role="tab" data-filter="${id}" aria-selected="${selected ? 'true' : 'false'}">${escapeHtml(label)}</button>`;
}

function groupsHtml(day, progress) {
  const exercises = getDayExercises(day, state);
  const visible = CATEGORIES.filter((category) => state.listFilter === 'alle' || state.listFilter === category.id);

  return visible.map((category) => {
    const list = exercises.filter((exercise) => categoryOf(exercise) === category.id);
    if (state.listFilter === 'alle' && list.length === 0) return '';
    const catProgress = progress.byCategory[category.id];
    const rows = list.length
      ? list.map((exercise, index) => exerciseRow(day, exercise, index)).join('')
      : '<div class="no-exercises-msg">Ingen øvelser i denne gruppen. Legg til en under.</div>';
    return `
      <section class="ex-group ex-group-${category.id}">
        <div class="ex-group-head">
          <h3>${escapeHtml(category.label)}</h3>
          <span class="ex-group-count">${formatCount(catProgress.checked, catProgress.total)}</span>
        </div>
        <p class="ex-group-hint">${escapeHtml(category.hint)}</p>
        <div class="compact-exercises-list">${rows}</div>
      </section>
    `;
  }).join('');
}

function exerciseRow(day, exercise, index) {
  const dayExs = (state.completedExercises && state.completedExercises[day.dateKey]) || {};
  const isChecked = !!dayExs[exercise.id];
  return `
    <div class="compact-ex-row cat-${categoryOf(exercise)} ${isChecked ? 'row-checked' : ''}">
      <label class="compact-ex-check-label">
        <input type="checkbox" class="compact-ex-check" data-ex-id="${escapeHtml(exercise.id)}" ${isChecked ? 'checked' : ''} />
        <span class="ex-idx">${index + 1}</span>
        <span class="ex-main-text" title="${escapeHtml(exercise.description || '')}">
          <strong class="ex-name">${escapeHtml(exercise.name)}</strong>
          <span class="ex-target">${escapeHtml(exercise.target || '')}</span>
        </span>
      </label>
      <button type="button" class="btn-remove-line" data-ex-id="${escapeHtml(exercise.id)}" aria-label="Fjern ${escapeHtml(exercise.name)}">✕</button>
    </div>
  `;
}

function renderGuide() {
  const mount = document.getElementById('guideMount');
  if (!mount || mount.dataset.ready === '1') return;
  mount.dataset.ready = '1';

  const tabs = GUIDE_SECTIONS.map((section, index) => `
    <button type="button" class="cat-tab" role="tab" data-guide="${section.id}" aria-selected="${index === 0 ? 'true' : 'false'}">
      ${escapeHtml(section.title)}
    </button>
  `).join('');

  const panels = GUIDE_SECTIONS.map((section, index) => `
    <div class="guide-panel" data-guide-panel="${section.id}" ${index === 0 ? '' : 'hidden'}>
      <ul>
        ${section.points.map((point) => `<li>${escapeHtml(point)}</li>`).join('')}
      </ul>
      ${section.id === 'muskel' ? calfFormHtml() : ''}
    </div>
  `).join('');

  mount.innerHTML = `<div class="guide-tabs" role="tablist">${tabs}</div>${panels}`;

  mount.querySelectorAll('[data-guide]').forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.dataset.guide;
      mount.querySelectorAll('[data-guide]').forEach((other) => {
        other.setAttribute('aria-selected', other === button ? 'true' : 'false');
      });
      mount.querySelectorAll('[data-guide-panel]').forEach((panel) => {
        panel.hidden = panel.dataset.guidePanel !== id;
      });
    });
  });

  const form = mount.querySelector('#calfForm');
  if (form) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const input = mount.querySelector('#calfCmInput');
      const error = mount.querySelector('#calfError');
      const cm = parseCalfCm(input.value);
      if (cm == null) {
        error.textContent = 'Skriv omkretsen i centimeter, for eksempel 36,5.';
        return;
      }
      error.textContent = '';
      state.calfLog = recordCalfMeasurement(state.calfLog, formatDateKey(new Date()), cm);
      input.value = '';
      saveState();
      renderHeaderStats();
    });
  }
}

function calfFormHtml() {
  return `
    <form id="calfForm" class="calf-form">
      <label for="calfCmInput">Ny måling, høyre legg (cm)</label>
      <div class="calf-form-row">
        <input id="calfCmInput" inputmode="decimal" placeholder="36,5" autocomplete="off" />
        <button type="submit" class="btn-add-line">Lagre måling</button>
      </div>
      <p id="calfError" class="calf-error" role="alert"></p>
      <p id="calfLatest" class="calf-latest"></p>
    </form>
  `;
}

function updateCalfReadout() {
  const el = document.getElementById('calfLatest');
  if (!el) return;
  const latest = latestCalfMeasurement(state);
  if (!latest) {
    el.textContent = `Ingen ny måling lagret. Utgangspunktet er ${CALF_START_CM} cm, målet er ${CALF_TARGET_CM} cm innen 25. januar.`;
    return;
  }
  const when = formatNorwegianDate(parseDateKey(latest.dateKey), true);
  if (latest.cm >= CALF_TARGET_CM) {
    el.textContent = `Siste måling ${when}: ${formatCm(latest.cm)} cm. Målet på ${CALF_TARGET_CM} cm er nådd.`;
    return;
  }
  const left = Math.round((CALF_TARGET_CM - latest.cm) * 10) / 10;
  el.textContent = `Siste måling ${when}: ${formatCm(latest.cm)} cm. ${formatCm(left)} cm igjen til ${CALF_TARGET_CM}.`;
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

let confettiAnimId = null;
let confettiSafetyTimeout = null;

function triggerConfetti() {
  const canvas = document.getElementById('confettiCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  if (confettiAnimId) {
    cancelAnimationFrame(confettiAnimId);
    confettiAnimId = null;
  }
  if (confettiSafetyTimeout) {
    clearTimeout(confettiSafetyTimeout);
    confettiSafetyTimeout = null;
  }

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const particles = [];
  const colors = ['#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6'];

  for (let i = 0; i < 45; i++) {
    particles.push({
      x: window.innerWidth / 2 + (Math.random() - 0.5) * 200,
      y: window.innerHeight / 3,
      vx: (Math.random() - 0.5) * 10,
      vy: Math.random() * -8 - 3,
      size: Math.random() * 6 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * 360,
      rotSpeed: (Math.random() - 0.5) * 10,
      gravity: 0.35,
      alpha: 1
    });
  }

  function cleanUp() {
    if (confettiAnimId) {
      cancelAnimationFrame(confettiAnimId);
      confettiAnimId = null;
    }
    if (confettiSafetyTimeout) {
      clearTimeout(confettiSafetyTimeout);
      confettiSafetyTimeout = null;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  confettiSafetyTimeout = setTimeout(cleanUp, 3000);

  function animate() {
    try {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let active = false;

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.rotation += p.rotSpeed;
        p.alpha -= 0.015;

        if (p.alpha > 0) {
          active = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rotation * Math.PI) / 180);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
          ctx.restore();
        }
      });

      if (active) confettiAnimId = requestAnimationFrame(animate);
      else cleanUp();
    } catch (err) {
      console.error('Konfetti animasjonsfeil:', err);
      cleanUp();
    }
  }

  confettiAnimId = requestAnimationFrame(animate);
}

function triggerVibration() {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate([30, 40, 30]);
    } catch (e) {
      // Vibrasjon er valgfritt.
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    init();
    registerServiceWorker();
  });
} else {
  init();
  registerServiceWorker();
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch((err) => {
        console.log('ServiceWorker registrering feilet:', err);
      });
    });
  }
}
