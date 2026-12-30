import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Dumbbell,
  Play,
  RotateCcw,
  Scale,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../store/useAppStore';
import { getWorkoutPlanForLevel } from '../data/workouts';
import type { LoggedExercise, WorkoutDayPlan } from '../types';
import { ALL_DAYS, DAY_LABELS, formatShortDate, formatTimer, getDayOfWeek } from '../utils/date';
import { playChime, vibrateLight } from '../utils/audio';
import { Badge, BottomSheet, Button, Card, InputField } from './ui/Primitives';

export function TrainModule() {
  const {
    state,
    todayKey,
    startWorkout,
    updateActiveWorkout,
    finishWorkout,
    cancelWorkout,
    deleteWorkoutLog,
    logWeight,
    speakCoach,
  } = useApp();

  const plan = useMemo(
    () => getWorkoutPlanForLevel(state.profile.experience),
    [state.profile.experience]
  );

  // Rest timer state
  const [restRemaining, setRestRemaining] = useState(0);
  const [restTotal, setRestTotal] = useState(90);
  const [weightSheetOpen, setWeightSheetOpen] = useState(false);
  const [weightInput, setWeightInput] = useState(String(state.profile.currentWeightKg));
  const [notes, setNotes] = useState('');

  const todayDow = getDayOfWeek(todayKey);
  const isTrainingToday = state.profile.gymDays.includes(todayDow);

  // Rest timer countdown
  useEffect(() => {
    if (restRemaining <= 0) return;
    const t = window.setInterval(() => {
      setRestRemaining((prev) => {
        if (prev <= 1) {
          playChime('complete');
          vibrateLight([60, 40, 60]);
          if (state.voice.enabled && state.voice.speakOnTimers) {
            speakCoach('workout', {
              customText: `Rest is up, ${state.profile.name || 'champ'}! Deep breath, steady form — let's crush your next set.`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [restRemaining > 0, state.voice.enabled, state.voice.speakOnTimers, state.profile.name, speakCoach]);

  const startRest = (sec: number) => {
    setRestTotal(sec);
    setRestRemaining(sec);
  };

  const handleBeginPlan = (day: WorkoutDayPlan) => {
    const exercises: LoggedExercise[] = day.exercises.map((ex) => ({
      exerciseId: ex.id,
      name: ex.name,
      muscleGroup: ex.muscleGroup,
      sets: Array.from({ length: ex.sets }, (_, i) => ({
        setNumber: i + 1,
        weightKg: ex.equipment === 'Bodyweight' ? 0 : 10,
        reps: parseInt(ex.reps, 10) || 10,
        completed: false,
      })),
    }));
    startWorkout({
      planDayId: day.id,
      title: day.dayTitle,
      startedAt: Date.now(),
      exercises,
    });
  };

  const toggleSet = (exIdx: number, setIdx: number) => {
    if (!state.activeWorkout) return;
    const next = structuredClone(state.activeWorkout);
    const target = next.exercises[exIdx].sets[setIdx];
    target.completed = !target.completed;
    updateActiveWorkout(next);
    if (target.completed) {
      vibrateLight(25);
      // Match exercise template rest time
      const planDay = plan.days.find((d) => d.id === state.activeWorkout?.planDayId);
      const exMeta = planDay?.exercises.find((e) => e.id === next.exercises[exIdx].exerciseId);
      startRest(exMeta?.restSec ?? 75);
    }
  };

  const updateSetField = (
    exIdx: number,
    setIdx: number,
    field: 'weightKg' | 'reps',
    value: number
  ) => {
    if (!state.activeWorkout) return;
    const next = structuredClone(state.activeWorkout);
    next.exercises[exIdx].sets[setIdx][field] = Math.max(0, value);
    updateActiveWorkout(next);
  };

  const addSetToExercise = (exIdx: number) => {
    if (!state.activeWorkout) return;
    const next = structuredClone(state.activeWorkout);
    const ex = next.exercises[exIdx];
    const last = ex.sets[ex.sets.length - 1];
    ex.sets.push({
      setNumber: ex.sets.length + 1,
      weightKg: last?.weightKg ?? 10,
      reps: last?.reps ?? 10,
      completed: false,
    });
    updateActiveWorkout(next);
  };

  const completedSetsCount = state.activeWorkout
    ? state.activeWorkout.exercises.reduce(
        (acc, ex) => acc + ex.sets.filter((s) => s.completed).length,
        0
      )
    : 0;
  const totalSetsCount = state.activeWorkout
    ? state.activeWorkout.exercises.reduce((acc, ex) => acc + ex.sets.length, 0)
    : 0;

  return (
    <div className="space-y-4 pb-6 animate-fade-up">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 pt-1">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Training</h1>
          <p className="text-xs text-[var(--text-muted)]">
            {plan.planName} · {plan.frequencyLabel}
          </p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setWeightInput(String(state.profile.currentWeightKg));
            setWeightSheetOpen(true);
          }}
        >
          <Scale className="h-3.5 w-3.5 text-emerald-400" />
          Log Weight
        </Button>
      </div>

      {/* Live Rest Timer Pill */}
      {restRemaining > 0 && (
        <Card className="border-emerald-500/40 bg-emerald-500/10 flex items-center justify-between gap-3 animate-pop-in">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-emerald-400">Rest Timer</div>
              <div className="text-xl font-black tabular-nums leading-none mt-0.5">
                {formatTimer(restRemaining)}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="secondary" onClick={() => setRestRemaining((r) => r + 15)}>
              +15s
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setRestRemaining(0)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      )}

      {/* Active Workout Logger */}
      {state.activeWorkout ? (
        <div className="space-y-3">
          <Card className="space-y-2 border-emerald-500/35">
            <div className="flex items-center justify-between">
              <div>
                <Badge color="emerald">Active Session</Badge>
                <h2 className="text-lg font-extrabold mt-1">{state.activeWorkout.title}</h2>
              </div>
              <span className="text-xs font-bold tabular-nums text-[var(--text-muted)]">
                {completedSetsCount}/{totalSetsCount} sets
              </span>
            </div>
            <div className="h-2 rounded-full bg-[var(--surface-3)] overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{
                  width: `${totalSetsCount ? (completedSetsCount / totalSetsCount) * 100 : 0}%`,
                }}
              />
            </div>
          </Card>

          {state.activeWorkout.exercises.map((ex, exIdx) => (
            <Card key={ex.exerciseId} className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold">{ex.name}</h3>
                  <span className="text-[11px] text-[var(--text-subtle)]">{ex.muscleGroup}</span>
                </div>
                <button
                  type="button"
                  onClick={() => addSetToExercise(exIdx)}
                  className="text-xs font-semibold text-emerald-400 cursor-pointer"
                >
                  + Set
                </button>
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-[36px_1fr_1fr_44px] gap-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-1">
                  <span>Set</span>
                  <span>kg</span>
                  <span>Reps</span>
                  <span className="text-center">Done</span>
                </div>
                {ex.sets.map((s, setIdx) => (
                  <div
                    key={s.setNumber}
                    className={`grid grid-cols-[36px_1fr_1fr_44px] gap-2 items-center rounded-xl p-1 ${
                      s.completed ? 'bg-emerald-500/10' : ''
                    }`}
                  >
                    <span className="text-xs font-bold text-center text-[var(--text-muted)] tabular-nums">
                      {s.setNumber}
                    </span>
                    <input
                      type="number"
                      step="0.5"
                      value={s.weightKg}
                      onChange={(e) =>
                        updateSetField(exIdx, setIdx, 'weightKg', Number(e.target.value))
                      }
                      className="min-h-[38px] w-full rounded-lg bg-[var(--surface-2)] border border-[var(--border)] px-2 text-center text-sm font-semibold tabular-nums"
                    />
                    <input
                      type="number"
                      value={s.reps}
                      onChange={(e) =>
                        updateSetField(exIdx, setIdx, 'reps', Number(e.target.value))
                      }
                      className="min-h-[38px] w-full rounded-lg bg-[var(--surface-2)] border border-[var(--border)] px-2 text-center text-sm font-semibold tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => toggleSet(exIdx, setIdx)}
                      aria-label="Toggle set complete"
                      className={`h-[38px] w-[38px] mx-auto rounded-lg flex items-center justify-center border cursor-pointer ${
                        s.completed
                          ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                          : 'bg-[var(--surface-2)] border-[var(--border-strong)] text-[var(--text-muted)]'
                      }`}
                    >
                      <Check className="h-4 w-4 stroke-[3]" />
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          ))}

          <Card className="space-y-3">
            <InputField
              label="Session notes (optional)"
              placeholder="e.g. Felt strong on squats, increase +2.5kg next week"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <div className="flex gap-2">
              <Button variant="danger" onClick={cancelWorkout}>
                Discard
              </Button>
              <Button
                className="flex-1"
                onClick={() => {
                  finishWorkout(notes.trim() || undefined);
                  setNotes('');
                  setRestRemaining(0);
                }}
              >
                Finish & Save Workout
              </Button>
            </div>
          </Card>
        </div>
      ) : (
        <>
          {/* Weekly Schedule & Recovery Strip */}
          <Card className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold">Weekly Rhythm</span>
              <Badge color={isTrainingToday ? 'emerald' : 'amber'}>
                {isTrainingToday ? 'Training day' : 'Recovery day'}
              </Badge>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {ALL_DAYS.map((day) => {
                const isGym = state.profile.gymDays.includes(day);
                const isToday = day === todayDow;
                return (
                  <div
                    key={day}
                    className={`rounded-xl py-2.5 text-center border ${
                      isToday
                        ? 'border-emerald-500 bg-emerald-500/15'
                        : 'border-[var(--border)] bg-[var(--surface-2)]'
                    }`}
                  >
                    <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                      {DAY_LABELS[day].slice(0, 2)}
                    </div>
                    <div className="mt-1 text-[10px] font-semibold">
                      {isGym ? (
                        <span className="text-emerald-400">Lift</span>
                      ) : (
                        <span className="text-[var(--text-subtle)]">Rest</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">{plan.description}</p>
          </Card>

          {/* Standalone Quick Rest Timer */}
          <Card className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <RotateCcw className="h-4 w-4 text-emerald-400" />
              Quick rest timer
            </div>
            <div className="flex gap-1.5">
              {[45, 60, 90, 120].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => startRest(sec)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer tabular-nums ${
                    restTotal === sec && restRemaining > 0
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-muted)]'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </Card>

          {/* Workout Plan Cards */}
          <div className="space-y-3">
            {plan.days.map((day) => (
              <Card key={day.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold">{day.dayTitle}</h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      {day.focus} · ~{day.estimatedMin} min · {day.exercises.length} exercises
                    </p>
                  </div>
                  <Button size="sm" onClick={() => handleBeginPlan(day)}>
                    <Play className="h-3.5 w-3.5 fill-current" /> Start
                  </Button>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-[var(--border)]">
                  {day.exercises.map((ex) => (
                    <div
                      key={ex.id}
                      className="flex items-center justify-between text-xs py-1"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="font-medium truncate">{ex.name}</div>
                        <div className="text-[10px] text-[var(--text-subtle)] truncate">
                          {ex.notes}
                        </div>
                      </div>
                      <span className="shrink-0 text-[11px] font-semibold text-[var(--text-muted)] tabular-nums">
                        {ex.sets} × {ex.reps}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>

          {/* Recent Workout History */}
          {state.workoutLogs.length > 0 && (
            <div className="space-y-2.5 pt-1">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Dumbbell className="h-4 w-4 text-emerald-400" /> Recent Sessions
              </h3>
              {state.workoutLogs.slice(0, 5).map((log) => {
                const setsDone = log.exercises.reduce(
                  (a, e) => a + e.sets.filter((s) => s.completed).length,
                  0
                );
                return (
                  <Card key={log.id} className="flex items-center justify-between gap-2 py-3">
                    <div>
                      <div className="text-sm font-bold">{log.title}</div>
                      <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                        {formatShortDate(log.date)} · {log.durationMin} min · {setsDone} sets completed
                      </div>
                      {log.notes && (
                        <div className="text-[11px] text-[var(--text-subtle)] mt-0.5 italic">
                          “{log.notes}”
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteWorkoutLog(log.id)}
                      aria-label="Delete workout log"
                      className="p-2 rounded-xl text-[var(--text-subtle)] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Weight Log Modal */}
      <BottomSheet
        open={weightSheetOpen}
        onClose={() => setWeightSheetOpen(false)}
        title="Log Body Weight"
        subtitle="Track weekly averages — daily fluctuations are normal"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const val = Number(weightInput);
            if (val >= 25 && val <= 250) {
              logWeight(val, todayKey);
              setWeightSheetOpen(false);
            }
          }}
          className="space-y-4"
        >
          <InputField
            label="Weight (kg)"
            type="number"
            step="0.1"
            min={25}
            max={250}
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
            autoFocus
          />
          <Button type="submit" className="w-full">
            Save Weigh-in
          </Button>
        </form>
      </BottomSheet>
    </div>
  );
}
