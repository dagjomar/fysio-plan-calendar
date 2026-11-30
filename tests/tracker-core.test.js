/**
 * tests/tracker-core.test.js
 * Enhetstester for opptreningstrackeren
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  generatePlan,
  calculateStats,
  isDayFullyCompleted,
  isDayTrained,
  getDayExercises,
  getDayProgress,
  extendDateByWeeks,
  formatNorwegianDate,
  formatDateKey,
  formatCount,
  parseCalfCm,
  recordCalfMeasurement,
  latestCalfMeasurement,
  getMotivationalMessage,
  calculateCurrentStreak,
  getTrainingNudge,
  cloneExerciseSet,
  GUIDE_SECTIONS,
  PLAN_END,
  PLAN_END_LABEL,
  CALF_START_CM,
  CALF_TARGET_CM,
  STANDARD_EXERCISES
} from '../tracker-core.js';

test('generatePlan genererer riktig antall dager og uker fra 15. sep til 15. okt når spesifisert', () => {
  const plan = generatePlan('2026-09-15', '2026-10-15', 24);

  // 15. sep til 15. okt er 31 dager (16 dager i sep: 15-30 + 15 dager i okt: 1-15)
  assert.equal(plan.days.length, 31);
  assert.equal(plan.totalDays, 31);

  // Annenhver dag: dag 0, 2, 4, 6... 30 -> 16 treningsdager
  assert.equal(plan.totalWorkoutDays, 16);
  assert.equal(plan.totalRestDays, 15);

  // Første dag er 15. sep (tirsdag) og skal være treningsdag
  assert.equal(plan.days[0].dateKey, '2026-09-15');
  assert.equal(plan.days[0].dayName, 'Tirsdag');
  assert.equal(plan.days[0].isWorkoutDay, true);
  assert.equal(plan.days[0].workoutNumber, 1);
  // Sju valg i to grupper. Ikke alle må tas samme økt.
  assert.equal(plan.days[0].exercises.length, 7);

  // Andre dag er 16. sep (onsdag) og skal være hviledag
  assert.equal(plan.days[1].dateKey, '2026-09-16');
  assert.equal(plan.days[1].dayName, 'Onsdag');
  assert.equal(plan.days[1].isWorkoutDay, false);
  assert.equal(plan.days[1].workoutNumber, null);
  assert.equal(plan.days[1].exercises.length, 0);

  // Siste dag er 15. okt og skal være treningsdag (dag 30)
  assert.equal(plan.days[30].dateKey, '2026-10-15');
  assert.equal(plan.days[30].isWorkoutDay, true);
  assert.equal(plan.days[30].workoutNumber, 16);

  // Skal ha 5 ukesbolker (Uke 24, 25, 26, 27, 28)
  assert.ok(plan.weeks.length >= 4);
  assert.equal(plan.weeks[0].rehabWeek, 24);
});

test('calculateStats beregner fullførte økter og prosentandel korrekt', () => {
  const plan = generatePlan('2026-09-15', '2026-10-15', 24);
  
  // Tom tilstand
  const emptyStats = calculateStats(plan, {});
  assert.equal(emptyStats.completedWorkouts, 0);
  assert.equal(emptyStats.percentage, 0);
  assert.equal(emptyStats.totalWorkouts, 16);

  // Marker første dag (15. sep) fullført via completedDays
  const state1 = {
    completedDays: {
      '2026-09-15': true
    }
  };
  const stats1 = calculateStats(plan, state1);
  assert.equal(stats1.completedWorkouts, 1);
  assert.equal(stats1.percentage, 6); // 1 / 16 = 6.25% -> 6%

  // Marker andre treningsdag (17. sep) ved å krysse av alle øvelser
  const state2 = {
    completedDays: {
      '2026-09-15': true
    },
    completedExercises: {
      '2026-09-17': {
        'ex-manual': true,
        'ex-2': true
      }
    }
  };
  const stats2 = calculateStats(plan, state2);
  assert.equal(stats2.completedWorkouts, 2);
  assert.equal(stats2.percentage, 13); // 2 / 16 = 12.5% -> 13%

  // Én avkrysning er nok til at dagen teller som trent
  const state3 = {
    completedExercises: {
      '2026-09-19': {
        'ex-manual': true
      }
    }
  };
  const stats3 = calculateStats(plan, state3);
  assert.equal(stats3.completedWorkouts, 1);
  assert.equal(stats3.percentage, 6);
});

test('Flere skift og tilbakestilling av skipped dager', () => {
  // To skift:
  // Dag 0 (15. sep): Trening #1
  // Dag 1 (16. sep): Hvile
  // Dag 2 (17. sep): Skift 1 -> blir skip. Dag 3 (18. sep) blir Trening #2. Dag 4 (19. sep) blir Hvile.
  // Dag 5 (20. sep): Trening #3.
  // Hvis Dag 3 (18. sep) også skiftes:
  // Dag 3 blir skip. Dag 4 (19. sep) blir Trening #2. Dag 5 (20. sep) blir Hvile. Dag 6 (21. sep) blir Trening #3.
  const skippedDays = {
    '2026-09-17': 'shift',
    '2026-09-18': 'shift'
  };

  const plan = generatePlan('2026-09-15', '2026-10-15', 24, {}, skippedDays);

  assert.equal(plan.days[0].isWorkoutDay, true); // 15. sep
  assert.equal(plan.days[1].isWorkoutDay, false); // 16. sep
  assert.equal(plan.days[2].isSkipped, true); // 17. sep skipped
  assert.equal(plan.days[3].isSkipped, true); // 18. sep skipped
  assert.equal(plan.days[4].isWorkoutDay, true); // 19. sep Trening #2
  assert.equal(plan.days[4].workoutNumber, 2);
  assert.equal(plan.days[5].isWorkoutDay, false); // 20. sep Hvile
  assert.equal(plan.days[6].isWorkoutDay, true); // 21. sep Trening #3
  assert.equal(plan.days[6].workoutNumber, 3);
});

test('isDayFullyCompleted fungerer for både hele dager og individuelle øvelser', () => {
  const plan = generatePlan('2026-09-15', '2026-10-15', 24);
  const day0 = plan.days[0]; // 15. sep
  const day1 = plan.days[1]; // 16. sep (hviledag)

  assert.equal(isDayFullyCompleted(day1, {}), false);

  const state = {
    completedExercises: {
      '2026-09-15': {
        'ex-manual': true,
        'ex-2': true
      }
    }
  };
  assert.equal(isDayFullyCompleted(day0, state), true);
});

test('Overstyring av ukesøvelser fungerer som forventet', () => {
  const customExercises = {
    1: [
      { id: 'c1', name: 'Spesialøvelse A', description: 'Test', target: '3x10' },
      { id: 'c2', name: 'Spesialøvelse B', description: 'Test', target: '3x10' },
      { id: 'c3', name: 'Spesialøvelse C', description: 'Test', target: '3x10' }
    ]
  };

  const plan = generatePlan('2026-09-12', '2026-10-12', 24, customExercises);
  const week2WorkoutDay = plan.weeks[1].days.find(d => d.isWorkoutDay);

  assert.equal(week2WorkoutDay.exercises[0].name, 'Spesialøvelse A');
  assert.equal(week2WorkoutDay.exercises[1].name, 'Spesialøvelse B');
  assert.equal(week2WorkoutDay.exercises[2].name, 'Spesialøvelse C');
});

test('formatNorwegianDate formaterer datoer korrekt', () => {
  const d = new Date(2026, 8, 12); // 12. september 2026
  assert.equal(formatNorwegianDate(d), 'Lørdag 12. september');
  assert.equal(formatNorwegianDate(d, true), 'Lør 12. sep');
});

test('getMotivationalMessage gir oppmuntrende meldinger', () => {
  assert.ok(getMotivationalMessage(0).length > 10);
  assert.ok(getMotivationalMessage(50).includes('halvveis') || getMotivationalMessage(50).length > 10);
  assert.ok(getMotivationalMessage(100).includes('100%'));
});

test('generatePlan med hoppet over dag (skip and don\'t move)', () => {
  // Standard plan:
  // 15. sep (dag 0): treningsdag #1
  // 16. sep (dag 1): hviledag
  // 17. sep (dag 2): treningsdag #2
  // 18. sep (dag 3): hviledag
  // 19. sep (dag 4): treningsdag #3
  const skippedDays = {
    '2026-09-17': 'no-shift' // Hopp over 17. sep uten å flytte resten
  };

  const plan = generatePlan('2026-09-15', '2026-10-15', 24, {}, skippedDays);
  
  // Dag 0 (15. sep): treningsdag #1
  assert.equal(plan.days[0].dateKey, '2026-09-15');
  assert.equal(plan.days[0].isWorkoutDay, true);
  assert.equal(plan.days[0].workoutNumber, 1);

  // Dag 1 (16. sep): hviledag
  assert.equal(plan.days[1].dateKey, '2026-09-16');
  assert.equal(plan.days[1].isWorkoutDay, false);
  assert.equal(plan.days[1].isSkipped, false);

  // Dag 2 (17. sep): hoppet over (ikke treningsdag)
  assert.equal(plan.days[2].dateKey, '2026-09-17');
  assert.equal(plan.days[2].isWorkoutDay, false);
  assert.equal(plan.days[2].isSkipped, true);
  assert.equal(plan.days[2].skipOption, 'no-shift');
  assert.equal(plan.days[2].workoutNumber, null);

  // Dag 3 (18. sep): forblir hviledag fordi vi valgte no-shift
  assert.equal(plan.days[3].dateKey, '2026-09-18');
  assert.equal(plan.days[3].isWorkoutDay, false);
  assert.equal(plan.days[3].isSkipped, false);

  // Dag 4 (19. sep): forblir treningsdag, men nå treningsdag #2
  assert.equal(plan.days[4].dateKey, '2026-09-19');
  assert.equal(plan.days[4].isWorkoutDay, true);
  assert.equal(plan.days[4].workoutNumber, 2);

  assert.equal(plan.totalSkippedDays, 1);
  assert.equal(plan.totalWorkoutDays, 15);
});

test('generatePlan med hoppet over dag og forskyvning (skip and move all from here)', () => {
  // Standard plan:
  // 15. sep (dag 0): treningsdag #1
  // 16. sep (dag 1): hviledag
  // 17. sep (dag 2): treningsdag
  // 18. sep (dag 3): hviledag -> skal nå bli treningsdag #2!
  // 19. sep (dag 4): treningsdag -> skal nå bli hviledag!
  // 20. sep (dag 5): hviledag -> skal nå bli treningsdag #3!
  const skippedDays = {
    '2026-09-17': 'shift' // Hopp over og forskyv alt fra her
  };

  const plan = generatePlan('2026-09-15', '2026-10-15', 24, {}, skippedDays);

  // Dag 0 (15. sep): treningsdag #1
  assert.equal(plan.days[0].isWorkoutDay, true);
  assert.equal(plan.days[0].workoutNumber, 1);

  // Dag 1 (16. sep): hviledag
  assert.equal(plan.days[1].isWorkoutDay, false);

  // Dag 2 (17. sep): hoppet over dag
  assert.equal(plan.days[2].dateKey, '2026-09-17');
  assert.equal(plan.days[2].isWorkoutDay, false);
  assert.equal(plan.days[2].isSkipped, true);
  assert.equal(plan.days[2].skipOption, 'shift');
  assert.equal(plan.days[2].workoutNumber, null);

  // Dag 3 (18. sep): neste hviledag ble nå treningsdag #2!
  assert.equal(plan.days[3].dateKey, '2026-09-18');
  assert.equal(plan.days[3].isWorkoutDay, true);
  assert.equal(plan.days[3].workoutNumber, 2);

  // Dag 4 (19. sep): tidligere treningsdag ble nå hviledag!
  assert.equal(plan.days[4].dateKey, '2026-09-19');
  assert.equal(plan.days[4].isWorkoutDay, false);
  assert.equal(plan.days[4].workoutNumber, null);

  // Dag 5 (20. sep): tidligere hviledag ble nå treningsdag #3!
  assert.equal(plan.days[5].dateKey, '2026-09-20');
  assert.equal(plan.days[5].isWorkoutDay, true);
  assert.equal(plan.days[5].workoutNumber, 3);
});

test('calculateStats håndterer skippede dager korrekt', () => {
  const skippedDays = {
    '2026-09-17': 'shift'
  };
  const plan = generatePlan('2026-09-15', '2026-10-15', 24, {}, skippedDays);

  const state = {
    skippedDays,
    completedDays: {
      '2026-09-15': true,
      '2026-09-17': true // Skal ignoreres for skipped dag
    }
  };

  const stats = calculateStats(plan, state);
  assert.equal(stats.completedWorkouts, 1);
  assert.equal(isDayFullyCompleted(plan.days[2], state), false);
});

test('isDayFullyCompleted tillater å sette fullført uavhengig av sjekkliste', () => {
  const plan = generatePlan('2026-09-15', '2026-11-15', 24);
  const day0 = plan.days[0]; // 15. sep

  // Uten avkryssede øvelser, men markert i completedDays
  const state = {
    completedDays: {
      '2026-09-15': true
    },
    completedExercises: {
      '2026-09-15': {
        'ex-manual': false
      }
    }
  };
  assert.equal(isDayFullyCompleted(day0, state), true);

  const stats = calculateStats(plan, state);
  assert.equal(stats.completedWorkouts, 1);
});

test('getDayExercises støtter egne linjer og fjerning av linjer per treningsdag', () => {
  const plan = generatePlan('2026-09-15', '2026-11-15', 24);
  const day0 = plan.days[0];

  // Standard gir de sju øvelsene i den nye planen
  const defaultExs = getDayExercises(day0, {});
  assert.equal(defaultExs.length, 7);
  assert.equal(defaultExs[0].name, 'Ett-beins tåhev med manual i høyre hånd');

  // Med egne linjer lagret i state.dayExercises
  const stateWithCustom = {
    dayExercises: {
      '2026-09-15': [
        { id: 'custom-1', name: 'Bulgarsk utfall ekstra tung', target: '4x8' }
      ]
    }
  };
  const customExs = getDayExercises(day0, stateWithCustom);
  assert.equal(customExs.length, 1);
  assert.equal(customExs[0].name, 'Bulgarsk utfall ekstra tung');
});

test('extendDateByWeeks utvider sluttdatoen korrekt', () => {
  const extendedOkt = extendDateByWeeks('2026-10-15', 4);
  // 15. okt + 28 dager = 12. nov 2026
  assert.equal(extendedOkt, '2026-11-12');

  const extendedNov = extendDateByWeeks('2026-11-15', 4);
  // 15. nov + 28 dager = 13. des 2026
  assert.equal(extendedNov, '2026-12-13');
});

test('Standard generatePlan går til 25. januar 2027 (133 dager, 67 økter)', () => {
  const plan = generatePlan();
  assert.equal(plan.startDateStr, '2026-09-15');
  assert.equal(plan.endDateStr, PLAN_END);
  assert.equal(plan.endDateStr, '2027-01-25');
  assert.equal(plan.totalDays, 133);
  assert.equal(plan.totalWorkoutDays, 67);
  assert.equal(plan.totalRestDays, 66);
  assert.equal(plan.weeks.length, 19);
  assert.equal(plan.weeks[0].rehabWeek, 24);
  assert.equal(plan.weeks[plan.weeks.length - 1].rehabWeek, 42);

  const last = plan.days[plan.days.length - 1];
  assert.equal(last.dateKey, '2027-01-25');
  assert.equal(last.dayName, 'Mandag');
  assert.equal(last.isWorkoutDay, true);
  assert.equal(last.workoutNumber, 67);
});

test('generatePlan kan opprette kalender til spesifiserte datoer som 15. nov og 15. des', () => {
  const planNov = generatePlan('2026-09-15', '2026-11-15', 24);
  assert.equal(planNov.totalDays, 62);
  assert.equal(planNov.totalWorkoutDays, 31);
  assert.equal(planNov.totalRestDays, 31);

  const planDes15 = generatePlan('2026-09-15', '2026-12-15', 24);
  assert.equal(planDes15.totalDays, 92);
  assert.equal(planDes15.totalWorkoutDays, 46);
  assert.equal(planDes15.totalRestDays, 46);
});

test('STANDARD_EXERCISES er 5–7 valg fordelt på muskelbygging og spenst', () => {
  assert.ok(STANDARD_EXERCISES.length >= 5 && STANDARD_EXERCISES.length <= 7);
  assert.equal(STANDARD_EXERCISES.length, 7);

  const muskel = STANDARD_EXERCISES.filter((ex) => ex.category === 'muskel');
  const spenst = STANDARD_EXERCISES.filter((ex) => ex.category === 'spenst');
  assert.equal(muskel.length, 3);
  assert.equal(spenst.length, 4);

  assert.equal(STANDARD_EXERCISES[0].id, 'ex-manual');
  assert.equal(STANDARD_EXERCISES[0].name, 'Ett-beins tåhev med manual i høyre hånd');
  assert.match(STANDARD_EXERCISES[0].target, /3 sett × 8/);
  const drop = STANDARD_EXERCISES.find((ex) => ex.id === 'ex-drop');
  assert.ok(drop.description.includes('tobeins opp og ett bein ned til failure'));

  const ids = new Set(STANDARD_EXERCISES.map((ex) => ex.id));
  assert.equal(ids.size, STANDARD_EXERCISES.length);
  assert.ok(STANDARD_EXERCISES.some((ex) => ex.name.includes('trappetrinn')));
  assert.ok(STANDARD_EXERCISES.some((ex) => /cageball/i.test(ex.name) && /skøyte/i.test(ex.name)));
});

test('isDayFullyCompleted og calculateStats håndterer delvis avkrysning med uavhengig fullført', () => {
  const plan = generatePlan();
  const day0 = plan.days[0];

  // Bruker har bare krysset av 1 øvelse, men satt dagen som fullført
  const state = {
    completedDays: {
      [day0.dateKey]: true
    },
    completedExercises: {
      [day0.dateKey]: {
        'ex-manual': true,
        'ex-2': false
      }
    }
  };

  assert.equal(isDayFullyCompleted(day0, state), true);
  const stats = calculateStats(plan, state);
  assert.equal(stats.completedWorkouts, 1);
});

test('getDayExercises returnerer tom liste hvis alle linjer fjernes', () => {
  const plan = generatePlan();
  const day0 = plan.days[0];

  const state = {
    dayExercises: {
      [day0.dateKey]: []
    }
  };

  const exs = getDayExercises(day0, state);
  assert.equal(exs.length, 0);

  // Uten completedDays satt er dagen ikke fullført
  assert.equal(isDayFullyCompleted(day0, state), false);

  // Men hvis completedDays settes til true, er dagen fullført selv med 0 øvelser
  state.completedDays = { [day0.dateKey]: true };
  assert.equal(isDayFullyCompleted(day0, state), true);
});

test('getDayProgress teller avkrysning per dag og per gruppe', () => {
  const plan = generatePlan('2026-09-15', '2026-09-21', 24);
  const first = plan.days[0];
  const second = plan.days[2];

  const state = {
    exerciseSet: cloneExerciseSet(),
    completedExercises: {
      [first.dateKey]: {
        'ex-manual': true,
        'ex-drop': true,
        'ex-gulv': true
      }
    }
  };

  const progress = getDayProgress(first, state);
  assert.equal(progress.total, 7);
  assert.equal(progress.checked, 3);
  assert.equal(formatCount(progress.checked, progress.total), '3 av 7');
  assert.equal(progress.byCategory.muskel.checked, 2);
  assert.equal(progress.byCategory.muskel.total, 3);
  assert.equal(formatCount(progress.byCategory.muskel.checked, progress.byCategory.muskel.total), '2 av 3');
  assert.equal(progress.byCategory.spenst.checked, 1);
  assert.equal(progress.byCategory.spenst.total, 4);

  const nextDay = getDayProgress(second, state);
  assert.equal(nextDay.checked, 0);
  assert.equal(nextDay.total, 7);
  assert.equal(isDayTrained(first, state), true);
  assert.equal(isDayTrained(second, state), false);

  // Samme liste på begge økter
  assert.equal(getDayExercises(first, state).length, getDayExercises(second, state).length);
  assert.equal(getDayExercises(first, state)[0].id, getDayExercises(second, state)[0].id);
});

test('serien teller trente økter og hopper over en uferdig dag i dag', () => {
  const plan = generatePlan('2026-09-15', '2026-10-15', 24);
  const today = new Date(2026, 8, 21); // mandag 21. sep, treningsdag
  const state = {
    completedDays: {
      '2026-09-15': true,
      '2026-09-17': true,
      '2026-09-19': true
    }
  };

  assert.equal(calculateCurrentStreak(plan, state, today), 3);

  const missedMiddle = {
    completedDays: {
      '2026-09-15': true,
      '2026-09-17': true
    }
  };
  assert.equal(calculateCurrentStreak(plan, missedMiddle, today), 0);

  const restDay = new Date(2026, 8, 20); // søndag 20. sep
  assert.equal(calculateCurrentStreak(plan, state, restDay), 3);

  const stats = calculateStats(plan, state, today);
  assert.equal(stats.currentStreak, 3);
  assert.equal(stats.milestone.latest, null);
  assert.equal(stats.milestone.next, 5);
  assert.equal(stats.nudge.type, 'today');
});

test('påminnelse skiller treningsdag i dag fra en økt som ikke er registrert', () => {
  const plan = generatePlan('2026-09-15', '2026-10-15', 24);
  const today = new Date(2026, 8, 17);
  const nudge = getTrainingNudge(plan, {}, today);
  assert.equal(nudge.type, 'today');
  assert.match(nudge.text, /treningsdag/);

  const afterMiss = getTrainingNudge(plan, {}, new Date(2026, 8, 18));
  assert.equal(afterMiss.type, 'missed');
  assert.match(afterMiss.text, /17\. sep/);
});

test('eldre avkrysning utenfor listen holder dagen grønn', () => {
  const plan = generatePlan('2026-09-15', '2026-09-17', 24);
  const day = plan.days[0];
  const state = {
    exerciseSet: cloneExerciseSet(),
    completedExercises: {
      [day.dateKey]: { 'ex-2': true }
    }
  };
  assert.equal(isDayTrained(day, state), true);
  assert.equal(getDayProgress(day, state).checked, 0);
});

test('legg-omkrets godtar komma og holder siste måling', () => {
  assert.equal(parseCalfCm('36,5'), 36.5);
  assert.equal(parseCalfCm('37'), 37);
  assert.equal(parseCalfCm(''), null);
  assert.equal(parseCalfCm('10'), null);

  const log = recordCalfMeasurement([], '2026-11-30', CALF_START_CM);
  const replaced = recordCalfMeasurement(log, '2026-11-30', 36.5);
  const withJanuary = recordCalfMeasurement(replaced, '2027-01-25', CALF_TARGET_CM);
  assert.equal(replaced.length, 1);
  assert.equal(latestCalfMeasurement({ calfLog: withJanuary }).cm, 37);
});

test('guiden nevner perioden, leggen, manualen, spenst og idretten', () => {
  const text = GUIDE_SECTIONS.map((section) => section.points.join(' ')).join(' ');
  assert.match(text, /25\. januar 2027/);
  assert.equal(PLAN_END_LABEL, '25. januar 2027');
  assert.match(text, /36 cm/);
  assert.match(text, /37 cm/);
  assert.match(text, /manual i høyre hånd/);
  assert.match(text, /8 repetisjoner, 3 sett/);
  assert.match(text, /trappetrinn/);
  assert.match(text, /cageball/);
  assert.match(text, /skøyter/);
  assert.equal(GUIDE_SECTIONS.map((section) => section.id).join(','), 'slik,muskel,spenst');
});
