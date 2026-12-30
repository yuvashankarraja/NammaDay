import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  Check,
  Flame,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Timer,
  Trash2,
} from 'lucide-react';
import { useApp } from '../store/useAppStore';
import type { RecurrenceType, TaskCategory } from '../types';
import { getItemStreak, isTaskDueOnDate } from '../utils/calculations';
import { formatTimer, makeId } from '../utils/date';
import { playChime, vibrateLight } from '../utils/audio';
import { Badge, BottomSheet, Button, Card, InputField, SelectField, Toggle } from './ui/Primitives';

const CATEGORY_META: Record<
  TaskCategory,
  { label: string; color: 'indigo' | 'emerald' | 'sky' | 'amber' | 'rose' | 'violet' }
> = {
  task: { label: 'Task', color: 'slate' as 'indigo' },
  study: { label: 'Study', color: 'sky' },
  coding: { label: 'Coding', color: 'indigo' },
  gym: { label: 'Gym', color: 'emerald' },
  meal: { label: 'Meal', color: 'amber' },
  habit: { label: 'Habit', color: 'violet' },
};

export function FocusModule() {
  const {
    state,
    todayKey,
    addTask,
    toggleTaskCompletion,
    toggleChecklistItem,
    deleteTask,
    toggleTaskReminder,
    addFocusSession,
    speakCoach,
  } = useApp();

  const [filterCat, setFilterCat] = useState<'all' | TaskCategory>('all');
  const [addOpen, setAddOpen] = useState(false);

  // Add Task Form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TaskCategory>('coding');
  const [recurrence, setRecurrence] = useState<RecurrenceType>('daily');
  const [dueTime, setDueTime] = useState('09:00');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [checklistText, setChecklistText] = useState('');

  // Pomodoro Timer
  const [pomoDurationMin, setPomoDurationMin] = useState(25);
  const [pomoRemaining, setPomoRemaining] = useState(25 * 60);
  const [pomoRunning, setPomoRunning] = useState(false);
  const [pomoLabel, setPomoLabel] = useState('Deep coding session');
  const [pomoCategory, setPomoCategory] = useState<'coding' | 'study' | 'deep_work'>('coding');

  useEffect(() => {
    if (!pomoRunning) return;
    const t = window.setInterval(() => {
      setPomoRemaining((prev) => {
        if (prev <= 1) {
          setPomoRunning(false);
          playChime('complete');
          vibrateLight([80, 50, 80]);
          addFocusSession({
            date: todayKey,
            label: pomoLabel.trim() || 'Focus Block',
            category: pomoCategory,
            durationMin: pomoDurationMin,
          });
          if (state.voice.enabled && state.voice.speakOnTimers) {
            speakCoach('focus', {
              customText: `Nice work, ${state.profile.name || 'champ'}! You finished your ${pomoDurationMin} minute focus session. Take a short break and sip some water.`,
            });
          }
          return pomoDurationMin * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [pomoRunning, pomoDurationMin, pomoLabel, pomoCategory, todayKey, addFocusSession, state.voice.enabled, state.voice.speakOnTimers, state.profile.name, speakCoach]);

  const selectPomoPreset = (min: number) => {
    setPomoRunning(false);
    setPomoDurationMin(min);
    setPomoRemaining(min * 60);
  };

  const todayTasks = useMemo(() => {
    return state.tasks.filter((t) => {
      if (!isTaskDueOnDate(t, todayKey)) return false;
      if (filterCat !== 'all' && t.category !== filterCat) return false;
      return true;
    });
  }, [state.tasks, todayKey, filterCat]);

  const allDueToday = useMemo(
    () => state.tasks.filter((t) => isTaskDueOnDate(t, todayKey)),
    [state.tasks, todayKey]
  );
  const doneCount = allDueToday.filter((t) => t.completedDates.includes(todayKey)).length;
  const pct = allDueToday.length > 0 ? Math.round((doneCount / allDueToday.length) * 100) : 0;

  const todayFocusMin = state.focusSessions
    .filter((f) => f.date === todayKey)
    .reduce((sum, f) => sum + f.durationMin, 0);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const checklist = checklistText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((text) => ({ id: makeId('chk'), text, done: false }));

    addTask({
      title: title.trim(),
      category,
      recurrence,
      dueTime: dueTime || undefined,
      targetDate: todayKey,
      checklist,
      reminderEnabled,
    });
    setTitle('');
    setChecklistText('');
    setAddOpen(false);
  };

  return (
    <div className="space-y-4 pb-6 animate-fade-up">
      {/* Header */}
      <div className="flex items-start justify-between pt-1">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Focus & Habits</h1>
          <p className="text-xs text-[var(--text-muted)] tabular-nums">
            {doneCount}/{allDueToday.length} done ({pct}%) · {todayFocusMin} min focused
          </p>
        </div>
        <Button size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="h-3.5 w-3.5" /> New
        </Button>
      </div>

      {/* Completion Progress Bar */}
      <Card className="space-y-2.5 py-3.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold">Today’s completion</span>
          <span className="font-black text-indigo-400 tabular-nums">{pct}%</span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-[var(--surface-3)] overflow-hidden">
          <div
            className="h-full rounded-full bg-indigo-500 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </Card>

      {/* Pomodoro Timer */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Timer className="h-4 w-4 text-indigo-400" />
            <span className="text-sm font-bold">Pomodoro Timer</span>
          </div>
          <div className="flex gap-1">
            {[15, 25, 45].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => selectPomoPreset(m)}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer tabular-nums ${
                  pomoDurationMin === m
                    ? 'bg-indigo-500 text-white'
                    : 'bg-[var(--surface-2)] text-[var(--text-muted)]'
                }`}
              >
                {m}m
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 py-1">
          <div className="text-4xl font-black tracking-tight tabular-nums text-indigo-400">
            {formatTimer(pomoRemaining)}
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              className="bg-indigo-500 hover:bg-indigo-400 text-white"
              onClick={() => setPomoRunning((r) => !r)}
            >
              {pomoRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
              {pomoRunning ? 'Pause' : 'Start'}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setPomoRunning(false);
                setPomoRemaining(pomoDurationMin * 60);
              }}
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex gap-2">
          <input
            value={pomoLabel}
            onChange={(e) => setPomoLabel(e.target.value)}
            placeholder="What are you focusing on?"
            className="flex-1 min-h-[38px] rounded-xl bg-[var(--surface-2)] border border-[var(--border)] px-3 text-xs focus:outline-none focus:border-indigo-500/60"
          />
          <select
            value={pomoCategory}
            onChange={(e) => setPomoCategory(e.target.value as 'coding' | 'study' | 'deep_work')}
            className="min-h-[38px] rounded-xl bg-[var(--surface-2)] border border-[var(--border)] px-2 text-xs"
          >
            <option value="coding">Coding</option>
            <option value="study">Study</option>
            <option value="deep_work">Deep Work</option>
          </select>
        </div>
      </Card>

      {/* Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(['all', 'coding', 'study', 'gym', 'meal', 'habit', 'task'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCat(cat)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap cursor-pointer ${
              filterCat === cat
                ? 'bg-indigo-500/18 border-indigo-500/45 text-indigo-400'
                : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)]'
            }`}
          >
            {cat === 'all' ? 'All' : CATEGORY_META[cat].label}
          </button>
        ))}
      </div>

      {/* Task List */}
      <div className="space-y-2.5">
        {todayTasks.map((task) => {
          const done = task.completedDates.includes(todayKey);
          const streak = getItemStreak(task, todayKey);
          return (
            <Card
              key={task.id}
              className={`space-y-2.5 ${done ? 'opacity-80 border-emerald-500/25' : ''}`}
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => {
                    toggleTaskCompletion(task.id);
                    if (!done) vibrateLight(20);
                  }}
                  aria-label="Complete task"
                  className={`mt-0.5 h-6 w-6 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${
                    done
                      ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                      : 'border-[var(--border-strong)] bg-[var(--surface-2)]'
                  }`}
                >
                  {done && <Check className="h-4 w-4 stroke-[3]" />}
                </button>

                <div className="flex-1 min-w-0">
                  <div
                    className={`text-sm font-semibold leading-snug ${
                      done ? 'line-through text-[var(--text-muted)]' : ''
                    }`}
                  >
                    {task.title}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    <Badge color={CATEGORY_META[task.category].color}>
                      {CATEGORY_META[task.category].label}
                    </Badge>
                    {task.recurrence !== 'none' && (
                      <Badge color="slate">{task.recurrence}</Badge>
                    )}
                    {task.dueTime && (
                      <span className="text-[11px] text-[var(--text-subtle)] tabular-nums">
                        {task.dueTime}
                      </span>
                    )}
                    {streak > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-400 tabular-nums">
                        <Flame className="h-3 w-3" /> {streak}d
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleTaskReminder(task.id)}
                    aria-label="Toggle reminder"
                    className={`p-1.5 rounded-lg cursor-pointer ${
                      task.reminderEnabled
                        ? 'text-emerald-400 hover:bg-emerald-500/10'
                        : 'text-[var(--text-subtle)] hover:bg-[var(--surface-2)]'
                    }`}
                  >
                    {task.reminderEnabled ? (
                      <Bell className="h-4 w-4" />
                    ) : (
                      <BellOff className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTask(task.id)}
                    aria-label="Delete task"
                    className="p-1.5 rounded-lg text-[var(--text-subtle)] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {task.checklist.length > 0 && (
                <div className="pl-9 space-y-1.5 pt-1 border-t border-[var(--border)]">
                  {task.checklist.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleChecklistItem(task.id, item.id)}
                      className="flex items-center gap-2 text-xs text-left w-full cursor-pointer"
                    >
                      <span
                        className={`h-4 w-4 rounded border flex items-center justify-center shrink-0 ${
                          item.done
                            ? 'bg-indigo-500 border-indigo-400 text-white'
                            : 'border-[var(--border-strong)]'
                        }`}
                      >
                        {item.done && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <span className={item.done ? 'line-through text-[var(--text-subtle)]' : 'text-[var(--text-muted)]'}>
                        {item.text}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </Card>
          );
        })}

        {todayTasks.length === 0 && (
          <Card className="text-center py-8 text-xs text-[var(--text-muted)]">
            No items in this view for today. Tap <strong>New</strong> to add a task, study block, coding goal, or habit.
          </Card>
        )}
      </div>

      {/* Add Task Sheet */}
      <BottomSheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Task or Habit"
        subtitle="Supports recurring schedules, checklists, and reminders"
      >
        <form onSubmit={handleAdd} className="space-y-3.5">
          <InputField
            label="Title"
            required
            placeholder="e.g. Solve 2 DSA problems"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
          />

          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Category"
              value={category}
              onChange={(v) => setCategory(v as TaskCategory)}
              options={[
                { value: 'task', label: 'Daily Task' },
                { value: 'study', label: 'Study Session' },
                { value: 'coding', label: 'Coding Goal' },
                { value: 'gym', label: 'Gym Reminder' },
                { value: 'meal', label: 'Meal Reminder' },
                { value: 'habit', label: 'Habit' },
              ]}
            />
            <SelectField
              label="Repeat"
              value={recurrence}
              onChange={(v) => setRecurrence(v as RecurrenceType)}
              options={[
                { value: 'none', label: 'Today only' },
                { value: 'daily', label: 'Every day' },
                { value: 'weekdays', label: 'Weekdays (Mon–Fri)' },
                { value: 'weekends', label: 'Weekends' },
              ]}
            />
          </div>

          <InputField
            label="Reminder time"
            type="time"
            value={dueTime}
            onChange={(e) => setDueTime(e.target.value)}
          />

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Checklist steps (optional, one per line)
            </span>
            <textarea
              rows={3}
              value={checklistText}
              onChange={(e) => setChecklistText(e.target.value)}
              placeholder={'Read problem statement\nImplement & test edge cases'}
              className="w-full rounded-xl bg-[var(--surface-2)] border border-[var(--border)] p-3 text-xs focus:outline-none focus:border-emerald-500/60"
            />
          </label>

          <div className="flex items-center justify-between py-1">
            <span className="text-xs font-medium">Enable Android reminder</span>
            <Toggle checked={reminderEnabled} onChange={setReminderEnabled} />
          </div>

          <Button type="submit" className="w-full">
            Save to Daily Plan
          </Button>
        </form>
      </BottomSheet>
    </div>
  );
}
