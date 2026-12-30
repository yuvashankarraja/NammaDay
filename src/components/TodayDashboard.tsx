import {
  ArrowRight,
  Check,
  Droplets,
  Dumbbell,
  Flame,
  Plus,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useApp } from '../store/useAppStore';
import type { TabId } from '../types';
import { getGreeting, formatShortDate } from '../utils/date';
import { Badge, Card, SafetyBanner } from './ui/Primitives';
import { MacroBar, ProgressRing } from './ui/Charts';

export function TodayDashboard({
  onNavigate,
  onOpenHydration,
}: {
  onNavigate: (tab: TabId) => void;
  onOpenHydration: () => void;
}) {
  const {
    state,
    todayKey,
    targets,
    todayMacros,
    todayWaterMl,
    todayWorkoutDone,
    isRestDayToday,
    todayTasks,
    todayTasksCompletedCount,
    dailyScore,
    overallStreak,
    addWater,
    toggleTaskCompletion,
  } = useApp();

  const calPct = targets.calories > 0 ? (todayMacros.calories / targets.calories) * 100 : 0;
  const calRemaining = Math.round(targets.calories - todayMacros.calories);
  const waterPct = targets.waterMl > 0 ? Math.min(100, Math.round((todayWaterMl / targets.waterMl) * 100)) : 0;

  const pendingTasks = todayTasks.filter((t) => !t.completedDates.includes(todayKey));

  return (
    <div className="space-y-4 pb-6 animate-fade-up">
      {/* Greeting Header */}
      <div className="flex items-start justify-between gap-3 pt-1">
        <div>
          <p className="text-xs font-medium text-[var(--text-muted)]">
            {formatShortDate(todayKey)} · {getGreeting()}
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">
            {state.profile.name || 'Athlete'}
          </h1>
        </div>
        <Badge color="amber" className="py-1 px-3 text-xs font-bold shrink-0">
          <Flame className="h-3.5 w-3.5" />
          {overallStreak}d streak
        </Badge>
      </div>

      {/* Hero Daily Completion Score Card */}
      <Card className="relative overflow-hidden">
        <div
          className="absolute -right-14 -top-14 h-44 w-44 rounded-full pointer-events-none opacity-25 blur-3xl"
          style={{ backgroundColor: '#10B981' }}
        />
        <div className="relative flex items-center gap-4">
          <ProgressRing size={112} strokeWidth={10} percent={dailyScore} color="#10B981">
            <span className="text-2xl font-black tabular-nums leading-none">
              {dailyScore}%
            </span>
            <span className="text-[10px] font-medium text-[var(--text-muted)] mt-1">
              Day Score
            </span>
          </ProgressRing>

          <div className="flex-1 min-w-0 space-y-2">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                <Sparkles className="h-3.5 w-3.5" />
                {dailyScore >= 85
                  ? 'Locked in today'
                  : dailyScore >= 50
                  ? 'Strong momentum'
                  : 'Ready to pulse'}
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-snug">
                Balanced across calories, protein, water, training, and daily tasks.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-1.5 pt-1">
              <div className="rounded-xl bg-[var(--surface-2)] px-2 py-1.5 text-center">
                <div className="text-xs font-bold tabular-nums">
                  {todayMacros.calories}
                </div>
                <div className="text-[10px] text-[var(--text-subtle)]">kcal</div>
              </div>
              <div className="rounded-xl bg-[var(--surface-2)] px-2 py-1.5 text-center">
                <div className="text-xs font-bold tabular-nums text-sky-400">
                  {(todayWaterMl / 1000).toFixed(1)}L
                </div>
                <div className="text-[10px] text-[var(--text-subtle)]">water</div>
              </div>
              <div className="rounded-xl bg-[var(--surface-2)] px-2 py-1.5 text-center">
                <div className="text-xs font-bold tabular-nums text-indigo-400">
                  {todayTasksCompletedCount}/{todayTasks.length}
                </div>
                <div className="text-[10px] text-[var(--text-subtle)]">tasks</div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Safety Warnings (only if triggered) */}
      {targets.warnings.length > 0 && <SafetyBanner warnings={targets.warnings.slice(0, 2)} />}

      {/* Nutrition Snapshot */}
      <Card className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold tracking-tight">Nutrition Pulse</h2>
            <p className="text-xs text-[var(--text-muted)] tabular-nums">
              {calRemaining >= 0
                ? `${calRemaining} kcal remaining`
                : `${Math.abs(calRemaining)} kcal over target`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('fuel')}
            className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/12 border border-emerald-500/25 px-3 py-1.5 text-xs font-semibold text-emerald-400 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Log Food
          </button>
        </div>

        <div className="space-y-2.5">
          <MacroBar
            label="Calories"
            consumed={todayMacros.calories}
            target={targets.calories}
            color="#10B981"
            unit=" kcal"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 pt-1">
            <MacroBar
              label="Protein"
              consumed={todayMacros.proteinG}
              target={targets.proteinG}
              color="#F43F5E"
            />
            <MacroBar
              label="Carbs"
              consumed={todayMacros.carbsG}
              target={targets.carbsG}
              color="#F59E0B"
            />
            <MacroBar
              label="Fibre"
              consumed={todayMacros.fibreG}
              target={targets.fibreG}
              color="#84CC16"
            />
            <MacroBar
              label="Fat"
              consumed={todayMacros.fatG}
              target={targets.fatG}
              color="#8B5CF6"
            />
          </div>
        </div>
        <div className="text-[10px] text-[var(--text-subtle)] flex items-center justify-between pt-0.5">
          <span>{Math.round(calPct)}% of daily estimate</span>
          <span>Adjustable · Not medical advice</span>
        </div>
      </Card>

      {/* Water Quick Tracker */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onOpenHydration}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <div className="h-9 w-9 rounded-xl bg-sky-500/15 flex items-center justify-center">
              <Droplets className="h-4.5 w-4.5 text-sky-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight">Hydration</h2>
              <p className="text-xs text-[var(--text-muted)] tabular-nums">
                {todayWaterMl} / {targets.waterMl} ml ({waterPct}%)
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={onOpenHydration}
            className="text-xs font-semibold text-sky-400 flex items-center gap-0.5 cursor-pointer"
          >
            Details <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="h-2.5 w-full rounded-full bg-[var(--surface-3)] overflow-hidden">
          <div
            className="h-full rounded-full bg-sky-500 transition-all duration-500"
            style={{ width: `${waterPct}%` }}
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[100, 250, 500].map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => addWater(amt)}
              className="min-h-[38px] rounded-xl bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/20 text-xs font-bold text-sky-400 tabular-nums cursor-pointer"
            >
              +{amt} ml
            </button>
          ))}
        </div>
      </Card>

      {/* Workout Status Card */}
      <Card
        onClick={() => onNavigate('train')}
        className="flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 ${
              todayWorkoutDone
                ? 'bg-emerald-500/18 text-emerald-400'
                : isRestDayToday
                ? 'bg-amber-500/15 text-amber-400'
                : 'bg-indigo-500/15 text-indigo-400'
            }`}
          >
            {isRestDayToday && !todayWorkoutDone ? (
              <Sun className="h-5 w-5" />
            ) : (
              <Dumbbell className="h-5 w-5" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold truncate">
              {todayWorkoutDone
                ? 'Workout Completed'
                : isRestDayToday
                ? 'Recovery Day'
                : state.activeWorkout
                ? 'Workout in Progress'
                : 'Training Day'}
            </div>
            <div className="text-xs text-[var(--text-muted)] truncate">
              {todayWorkoutDone
                ? 'Logged today · Rest & refuel protein'
                : isRestDayToday
                ? 'Light walk, mobility, and sleep'
                : state.activeWorkout
                ? `Resume ${state.activeWorkout.title}`
                : 'Tap to start your session'}
            </div>
          </div>
        </div>
        <ArrowRight className="h-4 w-4 text-[var(--text-subtle)] shrink-0" />
      </Card>

      {/* Pending Tasks Preview */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold tracking-tight">Daily Focus & Habits</h2>
            <p className="text-xs text-[var(--text-muted)]">
              {pendingTasks.length === 0
                ? 'Everything checked off!'
                : `${pendingTasks.length} pending for today`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('focus')}
            className="text-xs font-semibold text-indigo-400 flex items-center gap-0.5 cursor-pointer"
          >
            Open <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="space-y-2">
          {todayTasks.slice(0, 4).map((task) => {
            const done = task.completedDates.includes(todayKey);
            return (
              <button
                key={task.id}
                type="button"
                onClick={() => toggleTaskCompletion(task.id)}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left border cursor-pointer ${
                  done
                    ? 'bg-emerald-500/8 border-emerald-500/20'
                    : 'bg-[var(--surface-2)] border-[var(--border)]'
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-md border flex items-center justify-center shrink-0 ${
                    done
                      ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                      : 'border-[var(--border-strong)]'
                  }`}
                >
                  {done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </span>
                <div className="flex-1 min-w-0">
                  <div
                    className={`text-xs font-semibold truncate ${
                      done ? 'line-through text-[var(--text-muted)]' : ''
                    }`}
                  >
                    {task.title}
                  </div>
                  {task.dueTime && (
                    <div className="text-[10px] text-[var(--text-subtle)] tabular-nums">
                      {task.dueTime} · {task.category}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
          {todayTasks.length === 0 && (
            <p className="text-xs text-[var(--text-muted)] py-2 text-center">
              No tasks scheduled for today. Tap Open to add one.
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}
