/**
 * tracker-core.js
 * Kjernelogikk for opptrening etter akillesseneruptur.
 * Gjeldende plan: 15. september 2026 – 25. januar 2027.
 */

export const NORWEGIAN_DAYS = [
  'Søndag',
  'Mandag',
  'Tirsdag',
  'Onsdag',
  'Torsdag',
  'Fredag',
  'Lørdag'
];

export const NORWEGIAN_DAYS_SHORT = [
  'Søn',
  'Man',
  'Tir',
  'Ons',
  'Tor',
  'Fre',
  'Lør'
];

export const NORWEGIAN_MONTHS = [
  'januar', 'februar', 'mars', 'april', 'mai', 'juni',
  'juli', 'august', 'september', 'oktober', 'november', 'desember'
];

export const NORWEGIAN_MONTHS_SHORT = [
  'jan', 'feb', 'mar', 'apr', 'mai', 'jun',
  'jul', 'aug', 'sep', 'okt', 'nov', 'des'
];

export const PLAN_START = '2026-09-15';
export const PLAN_END = '2027-01-25';
export const PLAN_START_LABEL = '15. september 2026';
export const PLAN_END_LABEL = '25. januar 2027';
export const CALF_START_CM = 36;
export const CALF_TARGET_CM = 37;

/**
 * To grupper. Avkrysningen i kalenderen hører til en av dem.
 */
export const CATEGORIES = [
  {
    id: 'muskel',
    label: 'Muskelbygging',
    hint: 'Høyre legg 36 → 37 cm. Manual i høyre hånd, 3 × 8, deretter drop-sett.'
  },
  {
    id: 'spenst',
    label: 'Spenst',
    hint: 'Først raske tåhev på gulv, så lave hopp på trappetrinn.'
  }
];

/**
 * Felles øvelsesliste. Den samme listen ligger på hver treningsdag.
 * Dag krysser av det han faktisk gjør. Alt må ikke tas samme økt.
 * Avtalt med fysioterapeut, gjeldende frem til 25. januar 2027.
 */
export const STANDARD_EXERCISES = [
  {
    id: 'ex-manual',
    category: 'muskel',
    name: 'Ett-beins tåhev med manual i høyre hånd',
    description: 'Stå på høyre fot. Hold manualen i høyre hånd. 3 sekunder opp, 2 sekunder hold, 3 sekunder ned. Helt opp på tåballen mot stortåen.',
    target: '3 sett × 8 reps'
  },
  {
    id: 'ex-drop',
    category: 'muskel',
    name: 'Drop-sett til failure',
    description: 'Rett etter siste tåhev-sett: tobeins opp og ett bein ned til failure. Opp med begge bein, rolig ned på høyre bein alene.',
    target: '1 drop-sett'
  },
  {
    id: 'ex-langsom',
    category: 'muskel',
    name: 'Langsom ett-beins tåhev',
    description: 'Samme løft i rolig tempo, uten å jage vekt. Brukes når senen kjennes stram og manualen skal vente.',
    target: '2–3 sett × 8 reps'
  },
  {
    id: 'ex-gulv',
    category: 'spenst',
    name: 'Tobeins raske tåhev på gulv',
    description: 'Oppvarming før hopp. Raske, lave tåhev på begge føtter. Stille landing.',
    target: '2 sett × 10–15'
  },
  {
    id: 'ex-trapp',
    category: 'spenst',
    name: 'Hopp på trappetrinn',
    description: 'Lave hopp opp på et trinn med begge bein. Kort kontakt, myk landing, lav høyde.',
    target: '2–3 sett × 6–8 hopp'
  },
  {
    id: 'ex-landing',
    category: 'spenst',
    name: 'Myk landing fra trinn',
    description: 'Ta imot rolig fra trinnet med bøy i kne og ankel. Klarer du ikke å lande stille, er trinnet for høyt.',
    target: '2 sett × 6'
  },
  {
    id: 'ex-idrett',
    category: 'spenst',
    name: 'Lett skøyteglid eller cageball-touch',
    description: 'Kort, rolig idrettslek mot skøyter og cageball. Bare når morgenen er som vanlig. Ingen maksinnsats.',
    target: '5–10 min rolig'
  }
];

export const DEFAULT_EXERCISES = {
  0: STANDARD_EXERCISES,
  1: STANDARD_EXERCISES,
  2: STANDARD_EXERCISES,
  3: STANDARD_EXERCISES,
  default: STANDARD_EXERCISES
};

/** Økt-merker som gjør fremdriften synlig uten å fylle skjermen. */
export const SESSION_MILESTONES = [5, 10, 25, 40, 60];

export const GUIDE_SECTIONS = [
  {
    id: 'slik',
    title: 'Slik trener du',
    points: [
      'Planen gjelder fra 15. september 2026 til 25. januar 2027.',
      'Tren annenhver dag. Kryss av øvelsene du faktisk gjør. Du skal ikke ta hele listen hver økt.',
      'Listen med øvelser følger med til neste økt. Kryssene gjelder bare den dagen du står på.',
      'Grønn rute betyr at økten er registrert. Hopp over dag fungerer som før, med eller uten å forskyve resten av planen.',
      '24-timers-regelen: smerte under økten kan ligge på 3–4 av 10. Neste morgen skal senen være tilbake til det vanlige før du trener igjen.',
      'Øk én ting om gangen. Enten litt tyngre manual, eller litt mer spenst. Ikke begge deler samme uke hvis senen er irritert.',
      'Etter seks måneder med opptrening skal treningen nærme seg idretten igjen: cageball og skøyter, rolig og kontrollert.'
    ]
  },
  {
    id: 'muskel',
    title: 'Muskelbygging',
    points: [
      'Høyre legg er 36 cm. Målet er 37 cm, lik venstre bein, innen 25. januar.',
      'Hovedøkt: tåhev på høyre fot med manual i høyre hånd. 8 repetisjoner, 3 sett.',
      'Rett etter siste sett kjører du drop-sett som før: opp med begge bein, rolig ned på høyre bein til failure.',
      'Tempo på styrkeløftene: 3 sekunder opp, 2 sekunder hold på toppen, 3 sekunder kontrollert ned. Helt opp på tåballen mot stortåen.',
      'Mål omkretsen på det tykkeste av leggen av og til, og legg inn tallet under. Da ser du om 36 cm flytter seg mot 37.'
    ]
  },
  {
    id: 'spenst',
    title: 'Spenst',
    points: [
      'Start med raske tåhev på gulvet, begge bein. Det er oppvarmingen før hopp.',
      'Gå deretter til lave hopp opp på et trappetrinn. Få repetisjoner, myk landing, lav høyde.',
      'Landingen er selve øvelsen. Klarer du ikke å lande stille, er trinnet for høyt.',
      'Skøyteglid eller cageball-touch er kort lek på slutten, bare når morgenen er rolig. Ingen maksinnsats.',
      'Er ikke senen tilbake til det vanlige neste morgen, dropp hoppene neste økt og behold tåhev med manual.'
    ]
  }
];

export function categoryOf(exercise) {
  return exercise && exercise.category === 'spenst' ? 'spenst' : 'muskel';
}

export function cloneExerciseSet(list = STANDARD_EXERCISES) {
  return list.map((ex) => ({
    id: ex.id,
    name: ex.name,
    description: ex.description || '',
    target: ex.target || '',
    category: categoryOf(ex)
  }));
}

/**
 * Legger til et antall uker til en gitt dato (YYYY-MM-DD)
 */
export function extendDateByWeeks(dateStr, weeksCount = 4) {
  const date = new Date(dateStr + 'T00:00:00');
  date.setDate(date.getDate() + (weeksCount * 7));
  return formatDateKey(date);
}

/**
 * Øvelseslisten for en dag. Felles liste (exerciseSet) brukes på alle økter.
 * Eldre dag-egne linjer brukes bare når ingen felles liste er lagret.
 */
export function getDayExercises(day, state = {}) {
  if (Array.isArray(state.exerciseSet)) {
    return state.exerciseSet;
  }
  if (state.dayExercises && day && Array.isArray(state.dayExercises[day.dateKey])) {
    return state.dayExercises[day.dateKey];
  }
  return (day && day.exercises) || [];
}

/**
 * Formaterer en dato til YYYY-MM-DD
 */
export function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey) {
  const [y, m, d] = String(dateKey).split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * Returnerer pen norsk dato (f.eks. "Lørdag 12. september")
 */
export function formatNorwegianDate(date, short = false) {
  const dayName = short ? NORWEGIAN_DAYS_SHORT[date.getDay()] : NORWEGIAN_DAYS[date.getDay()];
  const dayNum = date.getDate();
  const monthName = short ? NORWEGIAN_MONTHS_SHORT[date.getMonth()] : NORWEGIAN_MONTHS[date.getMonth()];
  return `${dayName} ${dayNum}. ${monthName}`;
}

export function formatCount(checked, total) {
  return `${checked} av ${total}`;
}

export function formatCm(cm) {
  return String(cm).replace('.', ',');
}

/**
 * Godtar "36,5" og "36.5". Utenfor 20–60 cm regnes som ugyldig.
 */
export function parseCalfCm(value) {
  if (value == null) return null;
  const normalized = String(value).trim().replace(',', '.');
  if (!normalized) return null;
  const cm = Number(normalized);
  if (!Number.isFinite(cm)) return null;
  const rounded = Math.round(cm * 10) / 10;
  if (rounded < 20 || rounded > 60) return null;
  return rounded;
}

export function recordCalfMeasurement(log, dateKey, cm) {
  const next = (Array.isArray(log) ? log : []).filter((entry) => entry && entry.dateKey !== dateKey);
  next.push({ dateKey, cm });
  next.sort((a, b) => String(a.dateKey).localeCompare(String(b.dateKey)));
  return next;
}

export function latestCalfMeasurement(state = {}) {
  const log = Array.isArray(state.calfLog) ? state.calfLog.filter((entry) => entry && entry.dateKey) : [];
  if (log.length === 0) return null;
  const sorted = [...log].sort((a, b) => String(a.dateKey).localeCompare(String(b.dateKey)));
  return sorted[sorted.length - 1];
}

/**
 * Genererer planen for perioden.
 * @param {string} startDateStr - standard "2026-09-15"
 * @param {string} endDateStr - standard "2027-01-25"
 * @param {number} startRehabWeek - standard 24
 * @param {Object} customWeeklyExercises - overstyrte øvelser per ukeindeks
 */
export function generatePlan(
  startDateStr = PLAN_START,
  endDateStr = PLAN_END,
  startRehabWeek = 24,
  customWeeklyExercises = {},
  skippedDays = {}
) {
  const start = new Date(startDateStr + 'T00:00:00');
  const end = new Date(endDateStr + 'T00:00:00');

  const days = [];
  const curr = new Date(start);
  let dayIndex = 0;
  let workoutNumber = 1;
  let scheduleOffset = 0;

  while (curr <= end) {
    const dateKey = formatDateKey(curr);
    const dateObj = new Date(curr);
    const skipOption = skippedDays[dateKey];
    const isSkipped = !!skipOption;

    // Standard annenhver dag, justert for akkumulerte forskyvninger
    const rawPatternWorkout = (dayIndex + scheduleOffset) % 2 === 0;

    let isWorkoutDay = false;
    if (isSkipped) {
      isWorkoutDay = false;
      // Hopp over en treningsdag med 'shift': neste dag bytter rolle,
      // slik at annenhver-dag-rytmen beholdes.
      if (skipOption === 'shift' && rawPatternWorkout) {
        scheduleOffset = (scheduleOffset + 1) % 2;
      }
    } else {
      isWorkoutDay = rawPatternWorkout;
    }

    const weekIndex = Math.floor(dayIndex / 7);
    const rehabWeek = startRehabWeek + weekIndex;
    const weekExercises = customWeeklyExercises[weekIndex]
      || DEFAULT_EXERCISES[weekIndex]
      || DEFAULT_EXERCISES.default
      || STANDARD_EXERCISES;

    days.push({
      index: dayIndex,
      dateKey,
      date: dateObj,
      dayName: NORWEGIAN_DAYS[dateObj.getDay()],
      dayNameShort: NORWEGIAN_DAYS_SHORT[dateObj.getDay()],
      dayNumber: dateObj.getDate(),
      monthName: NORWEGIAN_MONTHS[dateObj.getMonth()],
      formattedDate: formatNorwegianDate(dateObj),
      formattedDateShort: formatNorwegianDate(dateObj, true),
      isWorkoutDay,
      isSkipped,
      skipOption: skipOption || null,
      workoutNumber: isWorkoutDay ? workoutNumber++ : null,
      weekIndex,
      rehabWeek,
      exercises: isWorkoutDay ? weekExercises : []
    });

    curr.setDate(curr.getDate() + 1);
    dayIndex++;
  }

  const weeks = [];
  days.forEach((day) => {
    if (!weeks[day.weekIndex]) {
      weeks[day.weekIndex] = {
        weekIndex: day.weekIndex,
        rehabWeek: day.rehabWeek,
        title: `Uke ${day.rehabWeek} (Uke ${day.weekIndex + 1} i perioden)`,
        days: []
      };
    }
    weeks[day.weekIndex].days.push(day);
  });

  return {
    startDateStr,
    endDateStr,
    startRehabWeek,
    days,
    weeks,
    totalDays: days.length,
    totalWorkoutDays: days.filter((d) => d.isWorkoutDay).length,
    totalRestDays: days.filter((d) => !d.isWorkoutDay && !d.isSkipped).length,
    totalSkippedDays: days.filter((d) => d.isSkipped).length
  };
}

/**
 * En treningsdag er registrert (grønn) når den er markert som trent,
 * eller når minst én øvelse er krysset av. Hele listen må ikke tas.
 */
export function isDayTrained(day, state = {}) {
  if (!day || !day.isWorkoutDay || day.isSkipped) return false;
  const completedDays = state.completedDays || {};
  if (completedDays[day.dateKey]) return true;

  const exercises = getDayExercises(day, state);
  const dayExs = (state.completedExercises && state.completedExercises[day.dateKey]) || {};
  if (exercises.some((ex) => !!dayExs[ex.id])) return true;

  // Eldre avkrysning som ikke finnes i listen lenger, skal fortsatt gjøre dagen grønn.
  const knownIds = new Set(exercises.map((ex) => ex.id));
  return Object.entries(dayExs).some(([id, value]) => !!value && !knownIds.has(id));
}

/** Samme regel som isDayTrained. Navnet beholdes for eldre kall. */
export function isDayFullyCompleted(day, state = {}) {
  return isDayTrained(day, state);
}

export function getDayProgress(day, state = {}) {
  const byCategory = {};
  CATEGORIES.forEach((category) => {
    byCategory[category.id] = {
      id: category.id,
      label: category.label,
      checked: 0,
      total: 0
    };
  });

  if (!day || !day.isWorkoutDay || day.isSkipped) {
    return { checked: 0, total: 0, byCategory };
  }

  const exercises = getDayExercises(day, state);
  const dayExs = (state.completedExercises && state.completedExercises[day.dateKey]) || {};
  let checked = 0;

  exercises.forEach((ex) => {
    const categoryId = categoryOf(ex);
    byCategory[categoryId].total += 1;
    if (dayExs[ex.id]) {
      checked += 1;
      byCategory[categoryId].checked += 1;
    }
  });

  return {
    checked,
    total: exercises.length,
    byCategory
  };
}

/**
 * Sammenhengende trente økter bakover fra i dag.
 * Dagens økt teller ikke imot før den er registrert, så serien
 * ikke nullstilles om morgenen på en treningsdag.
 */
export function calculateCurrentStreak(plan, state = {}, today = new Date()) {
  const todayKey = formatDateKey(today);
  const workouts = plan.days.filter((day) => day.isWorkoutDay && !day.isSkipped && day.dateKey <= todayKey);
  let streak = 0;

  for (let i = workouts.length - 1; i >= 0; i--) {
    const day = workouts[i];
    const done = isDayTrained(day, state);
    if (!done && day.dateKey === todayKey) continue;
    if (!done) break;
    streak += 1;
  }

  return streak;
}

export function getMilestoneStatus(completedWorkouts) {
  let latest = null;
  SESSION_MILESTONES.forEach((milestone) => {
    if (completedWorkouts >= milestone) latest = milestone;
  });
  const next = SESSION_MILESTONES.find((milestone) => milestone > completedWorkouts) || null;
  return {
    latest,
    next,
    remaining: next == null ? 0 : next - completedWorkouts
  };
}

/**
 * Kort påminnelse: i dag er øktdag, eller forrige økt er ikke registrert.
 */
export function getTrainingNudge(plan, state = {}, today = new Date()) {
  const todayKey = formatDateKey(today);
  const todayDay = plan.days.find((day) => day.dateKey === todayKey);

  if (todayDay && todayDay.isWorkoutDay && !todayDay.isSkipped && !isDayTrained(todayDay, state)) {
    return { type: 'today', text: 'I dag er treningsdag' };
  }

  const past = plan.days.filter((day) => day.isWorkoutDay && !day.isSkipped && day.dateKey < todayKey);
  const last = past[past.length - 1];
  if (last && !isDayTrained(last, state)) {
    return {
      type: 'missed',
      text: `Siste økt ${last.formattedDateShort} er ikke registrert`
    };
  }

  return null;
}

/**
 * Beregner fremdrift og serie.
 */
export function calculateStats(plan, state = {}, today = new Date()) {
  const workoutDays = plan.days.filter((d) => d.isWorkoutDay);
  const totalWorkouts = workoutDays.length;

  let completedWorkouts = 0;
  workoutDays.forEach((day) => {
    if (isDayTrained(day, state)) completedWorkouts += 1;
  });

  const percentage = totalWorkouts > 0 ? Math.round((completedWorkouts / totalWorkouts) * 100) : 0;

  let maxStreak = 0;
  let tempStreak = 0;
  workoutDays.forEach((day) => {
    if (isDayTrained(day, state)) {
      tempStreak += 1;
      if (tempStreak > maxStreak) maxStreak = tempStreak;
    } else {
      tempStreak = 0;
    }
  });

  const weekStats = plan.weeks.map((week) => {
    const weekWorkoutDays = week.days.filter((d) => d.isWorkoutDay);
    const weekCompleted = weekWorkoutDays.filter((d) => isDayTrained(d, state)).length;
    return {
      weekIndex: week.weekIndex,
      rehabWeek: week.rehabWeek,
      total: weekWorkoutDays.length,
      completed: weekCompleted,
      isFullyCompleted: weekWorkoutDays.length > 0 && weekCompleted === weekWorkoutDays.length
    };
  });

  return {
    totalWorkouts,
    completedWorkouts,
    remainingWorkouts: totalWorkouts - completedWorkouts,
    percentage,
    maxStreak,
    currentStreak: calculateCurrentStreak(plan, state, today),
    milestone: getMilestoneStatus(completedWorkouts),
    nudge: getTrainingNudge(plan, state, today),
    weekStats
  };
}

export function getMotivationalMessage(percentage) {
  if (percentage === 0) {
    return 'Klar for økten. Høyre legg skal fra 36 til 37 cm innen 25. januar. Kryss av det du gjør.';
  } else if (percentage < 25) {
    return 'Flott start. Hold annenhver dag, og la senen være tilbake til det vanlige neste morgen.';
  } else if (percentage < 50) {
    return 'God rytme. Manualen bygger leggen, og hviledagen er en del av opptreningen.';
  } else if (percentage < 75) {
    return 'Over halvveis mot 25. januar. Øk enten vekten eller spensten, ikke begge deler samme uke.';
  } else if (percentage < 100) {
    return 'Sluttspurt mot 25. januar. Cageball og skøyter skal kjennes nærmere, fortsatt rolig.';
  } else {
    return '100% av øktene i perioden er registrert. Sterkt arbeid frem til 25. januar.';
  }
}
