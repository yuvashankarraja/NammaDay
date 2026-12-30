import { useMemo, useState } from 'react';
import {
  Activity,
  Droplets,
  Dumbbell,
  Flame,
  Scale,
  SlidersHorizontal,
  Sparkles,
  Timer,
} from 'lucide-react';
import { useApp } from '../store/useAppStore';
import type { GoalType } from '../types';
import { isTaskDueOnDate, sumMacros, sumWater } from '../utils/calculations';
import { formatShortDate, getLastNDays } from '../utils/date';
import { Badge, Button, Card, InputField, SafetyBanner } from './ui/Primitives';
import { WeeklyBarChart, WeightTrendChart } from './ui/Charts';

export function InsightsModule({
  onOpenSettings,
}: {
  onOpenSettings: () => void;
}) {
  const {
    state,
    todayKey,
    targets,
    overallStreak,
    logWeight,
    updateProfile,
    updateCustomTargets,
    loadSampleData,
  } = useApp();

  const [newWeight, setNewWeight] = useState(String(state.profile.currentWeightKg));

  const last7 = useMemo(() => getLastNDays(todayKey, 7), [todayKey]);
  const last14 = useMemo(() => getLastNDays(todayKey, 14), [todayKey]);

  const weeklyNutrition = useMemo(() => {
    return last7.map((d) => {
      const logs = state.foodLogs.filter((f) => f.date === d);
      const totals = sumMacros(logs);
      return {
        date: d,
        label: formatShortDate(d).split(' ')[0],
        value: totals.calories,
        protein: totals.proteinG,
        fibre: totals.fibreG,
        highlight: d === todayKey,
      };
    });
  }, [last7, state.foodLogs, todayKey]);

  const weeklyWater = useMemo(() => {
    return last7.map((d) => ({
      date: d,
      label: formatShortDate(d).split(' ')[0],
      value: sumWater(state.waterLogs.filter((w) => w.date === d)),
      highlight: d === todayKey,
    }));
  }, [last7, state.waterLogs, todayKey]);

  const avgCalories = useMemo(() => {
    const logged = weeklyNutrition.filter((x) => x.value > 0);
    if (!logged.length) return 0;
    return Math.round(logged.reduce((s, x) => s + x.value, 0) / logged.length);
  }, [weeklyNutrition]);

  const avgProtein = useMemo(() => {
    const logged = weeklyNutrition.filter((x) => x.value > 0);
    if (!logged.length) return 0;
    return Math.round(logged.reduce((s, x) => s + x.protein, 0) / logged.length);
  }, [weeklyNutrition]);

  const avgWater = useMemo(() => {
    const logged = weeklyWater.filter((x) => x.value > 0);
    if (!logged.length) return 0;
    return Math.round(logged.reduce((s, x) => s + x.value, 0) / logged.length);
  }, [weeklyWater]);

  const workoutsLast14 = useMemo(() => {
    const set = new Set(state.workoutLogs.map((w) => w.date));
    return last14.map((d) => ({ date: d, done: set.has(d) }));
  }, [last14, state.workoutLogs]);

  const weeklyWorkoutsCount = workoutsLast14.slice(7).filter((x) => x.done).length;
  const focusMinutes7d = useMemo(() => {
    const set = new Set(last7);
    return state.focusSessions
      .filter((f) => set.has(f.date))
      .reduce((s, f) => s + f.durationMin, 0);
  }, [last7, state.focusSessions]);

  const taskCompletionRate7d = useMemo(() => {
    let due = 0;
    let done = 0;
    for (const d of last7) {
      for (const t of state.tasks) {
        if (isTaskDueOnDate(t, d)) {
          due++;
          if (t.completedDates.includes(d)) done++;
        }
      }
    }
    return due > 0 ? Math.round((done / due) * 100) : 0;
  }, [last7, state.tasks]);

  const weightDelta = useMemo(() => {
    if (state.weightLogs.length < 2) return null;
    const first = state.weightLogs[0].weightKg;
    const last = state.weightLogs[state.weightLogs.length - 1].weightKg;
    return Math.round((last - first) * 10) / 10;
  }, [state.weightLogs]);

  const setGoalMode = (goalType: GoalType) => {
    updateCustomTargets({ useCustomCalories: false });
    updateProfile({ goalType });
  };

  return (
    <div className="space-y-4 pb-6 animate-fade-up">
      {/* Header */}
      <div className="flex items-start justify-between pt-1">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Progress & Insights</h1>
          <p className="text-xs text-[var(--text-muted)]">
            7-day summary · BMI {targets.bmi} ({targets.bmiCategory})
          </p>
        </div>
        <Button size="sm" variant="secondary" onClick={onOpenSettings}>
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Settings
        </Button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
            <Flame className="h-3.5 w-3.5 text-amber-400" /> Active Streak
          </div>
          <div className="text-2xl font-black tabular-nums">{overallStreak} days</div>
        </Card>
        <Card className="p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
            <Dumbbell className="h-3.5 w-3.5 text-emerald-400" /> Workouts (7d)
          </div>
          <div className="text-2xl font-black tabular-nums">
            {weeklyWorkoutsCount}{' '}
            <span className="text-xs font-medium text-[var(--text-subtle)]">
              / {state.profile.gymDays.length || 3}
            </span>
          </div>
        </Card>
        <Card className="p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
            <Activity className="h-3.5 w-3.5 text-indigo-400" /> Task Rate (7d)
          </div>
          <div className="text-2xl font-black tabular-nums">{taskCompletionRate7d}%</div>
        </Card>
        <Card className="p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
            <Timer className="h-3.5 w-3.5 text-sky-400" /> Deep Focus (7d)
          </div>
          <div className="text-2xl font-black tabular-nums">{focusMinutes7d}m</div>
        </Card>
      </div>

      {/* Weight Trend Graph */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold flex items-center gap-1.5">
              <Scale className="h-4 w-4 text-emerald-400" /> Weight Progress
            </h2>
            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
              Current {state.profile.currentWeightKg} kg · Goal {state.profile.targetWeightKg} kg
              {weightDelta !== null && (
                <span className="ml-1.5 font-semibold text-emerald-400">
                  ({weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg total)
                </span>
              )}
            </p>
          </div>
          {state.weightLogs.length < 3 && (
            <button
              type="button"
              onClick={loadSampleData}
              className="text-[11px] font-semibold text-sky-400 cursor-pointer"
            >
              Preview curve
            </button>
          )}
        </div>

        <WeightTrendChart
          data={state.weightLogs}
          targetWeightKg={state.profile.targetWeightKg}
        />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const val = Number(newWeight);
            if (val >= 25 && val <= 250) logWeight(val, todayKey);
          }}
          className="flex gap-2 pt-2 border-t border-[var(--border)]"
        >
          <InputField
            type="number"
            step="0.1"
            min={25}
            max={250}
            value={newWeight}
            onChange={(e) => setNewWeight(e.target.value)}
            placeholder="Today's kg"
            className="flex-1"
          />
          <Button type="submit" size="sm">
            Log kg
          </Button>
        </form>
      </Card>

      {/* Weekly Nutrition Chart */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold">Nutrition History (7d)</h2>
            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
              Avg {avgCalories} kcal · {avgProtein}g protein/day
            </p>
          </div>
          <Badge color="emerald">Target {targets.calories}</Badge>
        </div>
        <WeeklyBarChart
          data={weeklyNutrition}
          target={targets.calories}
          color="#10B981"
          unit=""
        />
      </Card>

      {/* Weekly Hydration Chart */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold flex items-center gap-1.5">
              <Droplets className="h-4 w-4 text-sky-400" /> Hydration History (7d)
            </h2>
            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
              Avg {avgWater} ml/day
            </p>
          </div>
          <Badge color="sky">Goal {targets.waterMl} ml</Badge>
        </div>
        <WeeklyBarChart
          data={weeklyWater}
          target={targets.waterMl}
          color="#0EA5E9"
          unit=" ml"
        />
      </Card>

      {/* 14-day Workout Consistency */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold">Workout Consistency (14d)</h2>
          <span className="text-[11px] font-semibold text-emerald-400 tabular-nums">
            {workoutsLast14.filter((x) => x.done).length} sessions
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {workoutsLast14.map((d) => (
            <div
              key={d.date}
              className={`rounded-lg py-2 text-center border text-[10px] font-semibold tabular-nums ${
                d.done
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                  : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-subtle)]'
              }`}
              title={d.date}
            >
              {formatShortDate(d.date).split(' ')[0]}
            </div>
          ))}
        </div>
      </Card>

      {/* Quick Goal Adjustment */}
      <Card className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold">
          <Sparkles className="h-4 w-4 text-emerald-400" /> Adjust Goal Phase
        </div>
        <p className="text-xs text-[var(--text-muted)]">
          Switching phases recalculates your estimated daily calories and macros automatically.
        </p>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'loss', label: 'Cut / Loss' },
              { id: 'maintain', label: 'Maintain' },
              { id: 'gain', label: 'Lean Gain' },
            ] as { id: GoalType; label: string }[]
          ).map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGoalMode(g.id)}
              className={`min-h-[42px] rounded-xl text-xs font-semibold border cursor-pointer ${
                state.profile.goalType === g.id && !state.customTargets.useCustomCalories
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-400'
                  : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-muted)]'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </Card>

      <SafetyBanner warnings={targets.warnings} />
    </div>
  );
}
