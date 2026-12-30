import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Droplets,
  Dumbbell,
  Flame,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import type {
  ActivityLevel,
  DayOfWeek,
  DietPreference,
  ExperienceLevel,
  Gender,
  GoalType,
  UserProfile,
} from '../types';
import { ACTIVITY_MULTIPLIERS, calculateTargets } from '../utils/calculations';
import { ALL_DAYS, DAY_LABELS } from '../utils/date';
import { Button, Card, InputField, SafetyBanner, Toggle } from './ui/Primitives';
import { NammaDayLogo, NammaDayWordmark } from './ui/Logo';

const STEPS = [
  { id: 'basics', label: 'You', icon: User },
  { id: 'body', label: 'Body & Goal', icon: Flame },
  { id: 'lifestyle', label: 'Activity & Diet', icon: Activity },
  { id: 'schedule', label: 'Gym & Sleep', icon: Clock },
  { id: 'review', label: 'Your Plan', icon: Sparkles },
];

export function Onboarding({
  initialProfile,
  onComplete,
}: {
  initialProfile: UserProfile;
  onComplete: (profile: UserProfile) => void;
}) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<UserProfile>({ ...initialProfile });

  const preview = useMemo(() => calculateTargets(draft), [draft]);

  const update = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const toggleDay = (day: DayOfWeek) => {
    setDraft((prev) => {
      const exists = prev.gymDays.includes(day);
      return {
        ...prev,
        gymDays: exists
          ? prev.gymDays.filter((d) => d !== day)
          : [...prev.gymDays, day],
      };
    });
  };

  const canNext = () => {
    if (step === 0) return draft.name.trim().length >= 1 && draft.age >= 13 && draft.age <= 100;
    if (step === 1) return draft.heightCm >= 120 && draft.currentWeightKg >= 30 && draft.targetWeightKg >= 30;
    if (step === 4) return draft.acceptedDisclaimer;
    return true;
  };

  const handleNext = () => {
    if (step < STEPS.length - 1) setStep((s) => s + 1);
    else if (draft.acceptedDisclaimer) onComplete(draft);
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col">
      <div className="w-full max-w-[520px] mx-auto flex-1 flex flex-col px-5 py-6 safe-top safe-bottom">
        {/* Brand Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <NammaDayLogo size={38} />
            <div>
              <NammaDayWordmark size="md" />
              <div className="text-[11px] text-[var(--text-subtle)] mt-0.5">
                Your day. Your health. Your pace.
              </div>
            </div>
          </div>
          <span className="text-xs font-semibold text-[var(--text-muted)] tabular-nums">
            {step + 1} / {STEPS.length}
          </span>
        </div>

        {/* Progress Bars */}
        <div className="flex gap-1.5 mb-6">
          {STEPS.map((s, idx) => (
            <div
              key={s.id}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                idx <= step ? 'bg-emerald-500' : 'bg-[var(--surface-3)]'
              }`}
            />
          ))}
        </div>

        {/* Step Content */}
        <div className="flex-1 animate-fade-up" key={step}>
          {step === 0 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">
                  Build your daily pulse
                </h1>
                <p className="text-sm text-[var(--text-muted)] mt-1">
                  All personal data stays privately on your device. No account or cloud required.
                </p>
              </div>

              <Card className="space-y-4">
                <InputField
                  label="First name"
                  placeholder="e.g. Aarav, Priya"
                  value={draft.name}
                  onChange={(e) => update('name', e.target.value)}
                  autoFocus
                />

                <div className="grid grid-cols-2 gap-3">
                  <InputField
                    label="Age (years)"
                    type="number"
                    min={13}
                    max={100}
                    value={draft.age || ''}
                    onChange={(e) => update('age', Number(e.target.value))}
                  />
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-[var(--text-muted)]">
                      Biological sex (for BMR)
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'male', label: 'Male' },
                          { id: 'female', label: 'Female' },
                          { id: 'other', label: 'Other' },
                        ] as { id: Gender; label: string }[]
                      ).map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => update('gender', g.id)}
                          className={`min-h-[44px] rounded-xl text-xs font-semibold border cursor-pointer ${
                            draft.gender === g.id
                              ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-400'
                              : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-muted)]'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text)]">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  Optional health safety check
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  Check any that apply so NammaDay adjusts guidance and adds safety reminders.
                </p>
                {[
                  { key: 'diabetes', label: 'Diabetes or blood-sugar condition' },
                  { key: 'kidneyOrHeart', label: 'Kidney or heart condition' },
                  { key: 'pregnantOrNursing', label: 'Pregnant or nursing' },
                  { key: 'eatingDisorderHistory', label: 'History of disordered eating' },
                ].map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3 py-1"
                  >
                    <span className="text-xs text-[var(--text-muted)]">{item.label}</span>
                    <Toggle
                      checked={
                        draft.medicalFlags[item.key as keyof typeof draft.medicalFlags]
                      }
                      onChange={(val) =>
                        update('medicalFlags', {
                          ...draft.medicalFlags,
                          [item.key]: val,
                        })
                      }
                    />
                  </div>
                ))}
              </Card>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">
                  Body metrics & goal
                </h1>
                <p className="text-sm text-[var(--text-muted)] mt-1">
                  Used with the Mifflin-St Jeor equation to estimate starting targets. You can edit anytime.
                </p>
              </div>

              <Card className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <InputField
                    label="Height (cm)"
                    type="number"
                    min={120}
                    max={230}
                    value={draft.heightCm || ''}
                    onChange={(e) => update('heightCm', Number(e.target.value))}
                  />
                  <InputField
                    label="Current (kg)"
                    type="number"
                    step="0.1"
                    min={30}
                    max={250}
                    value={draft.currentWeightKg || ''}
                    onChange={(e) => update('currentWeightKg', Number(e.target.value))}
                  />
                  <InputField
                    label="Target (kg)"
                    type="number"
                    step="0.1"
                    min={30}
                    max={250}
                    value={draft.targetWeightKg || ''}
                    onChange={(e) => update('targetWeightKg', Number(e.target.value))}
                  />
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-medium text-[var(--text-muted)]">
                    Primary goal
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'loss', title: 'Lose Weight', sub: 'Steady fat loss' },
                        { id: 'maintain', title: 'Maintain', sub: 'Recomp & energy' },
                        { id: 'gain', title: 'Gain Muscle', sub: 'Lean surplus' },
                      ] as { id: GoalType; title: string; sub: string }[]
                    ).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => update('goalType', g.id)}
                        className={`p-3 rounded-xl border text-left cursor-pointer ${
                          draft.goalType === g.id
                            ? 'bg-emerald-500/15 border-emerald-500/50'
                            : 'bg-[var(--surface-2)] border-[var(--border)]'
                        }`}
                      >
                        <div className="text-xs font-bold">{g.title}</div>
                        <div className="text-[10px] text-[var(--text-muted)] mt-0.5">
                          {g.sub}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {draft.goalType !== 'maintain' && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-[var(--text-muted)]">
                        Target weekly pace
                      </span>
                      <span className="font-bold text-emerald-400 tabular-nums">
                        {draft.paceKgPerWeek.toFixed(2)} kg / week
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.2"
                      max="0.7"
                      step="0.05"
                      value={draft.paceKgPerWeek}
                      onChange={(e) => update('paceKgPerWeek', Number(e.target.value))}
                      className="w-full accent-emerald-500"
                    />
                    <div className="flex justify-between text-[10px] text-[var(--text-subtle)]">
                      <span>Gentle (0.2)</span>
                      <span>Balanced (0.4)</span>
                      <span>Faster (0.7)</span>
                    </div>
                  </div>
                )}
              </Card>

              <div className="rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] p-3.5 flex items-center justify-between text-xs">
                <span className="text-[var(--text-muted)]">Live BMI estimate</span>
                <span className="font-bold tabular-nums">
                  {preview.bmi} ·{' '}
                  <span className="text-emerald-400">{preview.bmiCategory}</span>
                </span>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">
                  Activity, diet & experience
                </h1>
                <p className="text-sm text-[var(--text-muted)] mt-1">
                  Tailors your calorie estimate, food filter defaults, and workout split.
                </p>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  Activity level
                </span>
                <div className="space-y-2">
                  {(Object.keys(ACTIVITY_MULTIPLIERS) as ActivityLevel[]).map((lvl) => {
                    const info = ACTIVITY_MULTIPLIERS[lvl];
                    const selected = draft.activityLevel === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => update('activityLevel', lvl)}
                        className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between cursor-pointer ${
                          selected
                            ? 'bg-emerald-500/12 border-emerald-500/50'
                            : 'bg-[var(--surface)] border-[var(--border)]'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-semibold">{info.label}</div>
                          <div className="text-xs text-[var(--text-muted)]">{info.desc}</div>
                        </div>
                        {selected && <Check className="h-4 w-4 text-emerald-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <Card className="space-y-4">
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-[var(--text-muted)]">
                    Dietary preference
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'vegetarian', label: 'Vegetarian' },
                        { id: 'eggetarian', label: 'Eggetarian' },
                        { id: 'non_vegetarian', label: 'Non-Vegetarian' },
                        { id: 'vegan', label: 'Vegan' },
                      ] as { id: DietPreference; label: string }[]
                    ).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => update('dietPreference', d.id)}
                        className={`min-h-[42px] rounded-xl text-xs font-semibold border cursor-pointer ${
                          draft.dietPreference === d.id
                            ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-400'
                            : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-muted)]'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-semibold text-[var(--text-muted)]">
                    Workout experience
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'beginner', label: 'Beginner' },
                        { id: 'intermediate', label: 'Intermediate' },
                        { id: 'advanced', label: 'Advanced' },
                      ] as { id: ExperienceLevel; label: string }[]
                    ).map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => update('experience', e.id)}
                        className={`min-h-[42px] rounded-xl text-xs font-semibold border cursor-pointer ${
                          draft.experience === e.id
                            ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-400'
                            : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-muted)]'
                        }`}
                      >
                        {e.label}
                      </button>
                    ))}
                  </div>
                </div>
              </Card>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">
                  Your daily rhythm
                </h1>
                <p className="text-sm text-[var(--text-muted)] mt-1">
                  Powers your workout calendar, recovery days, and smart Android reminder windows.
                </p>
              </div>

              <Card className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)]">
                    <Dumbbell className="h-3.5 w-3.5 text-emerald-400" />
                    Gym training days ({draft.gymDays.length}/week)
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {ALL_DAYS.map((day) => {
                      const active = draft.gymDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleDay(day)}
                          className={`h-11 rounded-xl text-[11px] font-bold border cursor-pointer ${
                            active
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                              : 'bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)]'
                          }`}
                        >
                          {DAY_LABELS[day].slice(0, 2)}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-[var(--text-subtle)]">
                    Unselected days are automatically treated as recovery days.
                  </p>
                </div>

                <InputField
                  label="Preferred gym time"
                  type="time"
                  value={draft.gymTime}
                  onChange={(e) => update('gymTime', e.target.value)}
                />
              </Card>

              <Card className="grid grid-cols-2 gap-3">
                <InputField
                  label="Daily wake-up time"
                  type="time"
                  value={draft.wakeTime}
                  onChange={(e) => update('wakeTime', e.target.value)}
                />
                <InputField
                  label="Target bedtime"
                  type="time"
                  value={draft.sleepTime}
                  onChange={(e) => update('sleepTime', e.target.value)}
                />
              </Card>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">
                  Ready, {draft.name.trim() || 'champ'}
                </h1>
                <p className="text-sm text-[var(--text-muted)] mt-1">
                  Estimated starting targets calculated on your device. Adjust them anytime in Settings or Fuel.
                </p>
              </div>

              <Card className="space-y-4">
                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-xs font-medium text-[var(--text-muted)]">
                      Estimated daily calories
                    </div>
                    <div className="text-4xl font-black tracking-tight tabular-nums text-emerald-400">
                      {preview.calories}
                      <span className="text-sm font-semibold text-[var(--text-muted)] ml-1">
                        kcal
                      </span>
                    </div>
                  </div>
                  <div className="text-right text-xs text-[var(--text-muted)] tabular-nums">
                    <div>BMR: {preview.bmr}</div>
                    <div>TDEE: {preview.tdee}</div>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 pt-2 border-t border-[var(--border)]">
                  {[
                    { label: 'Protein', value: `${preview.proteinG}g`, color: 'text-rose-400' },
                    { label: 'Carbs', value: `${preview.carbsG}g`, color: 'text-amber-400' },
                    { label: 'Fat', value: `${preview.fatG}g`, color: 'text-violet-400' },
                    { label: 'Fibre', value: `${preview.fibreG}g`, color: 'text-lime-400' },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className="rounded-xl bg-[var(--surface-2)] p-2.5 text-center"
                    >
                      <div className={`text-sm font-bold tabular-nums ${m.color}`}>
                        {m.value}
                      </div>
                      <div className="text-[10px] text-[var(--text-subtle)] mt-0.5">
                        {m.label}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between rounded-xl bg-sky-500/10 border border-sky-500/20 px-3.5 py-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-sky-400">
                    <Droplets className="h-4 w-4" />
                    Suggested hydration
                  </div>
                  <span className="text-sm font-bold tabular-nums text-sky-400">
                    {(preview.waterMl / 1000).toFixed(2)} L / day
                  </span>
                </div>
              </Card>

              <SafetyBanner warnings={preview.warnings} />

              <Card className="space-y-3">
                <div className="text-xs font-semibold">Not a medical prescription</div>
                <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                  NammaDay provides general wellness estimates based on public formulas (Mifflin-St Jeor, standard activity multipliers, and ~33 ml/kg baseline hydration). Always consult a qualified doctor or registered dietitian if you have medical conditions, take medication, or experience symptoms.
                </p>
                <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={draft.acceptedDisclaimer}
                    onChange={(e) => update('acceptedDisclaimer', e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-emerald-500 rounded"
                  />
                  <span className="text-xs font-medium leading-snug">
                    I understand these calorie, macro, and water targets are adjustable estimates, not medical prescriptions.
                  </span>
                </label>
              </Card>
            </div>
          )}
        </div>

        {/* Bottom Navigation */}
        <div className="flex items-center gap-3 pt-5 mt-4 border-t border-[var(--border)]">
          {step > 0 && (
            <Button
              variant="secondary"
              onClick={() => setStep((s) => s - 1)}
              className="px-4"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
          <Button
            className="flex-1"
            size="lg"
            disabled={!canNext()}
            onClick={handleNext}
          >
            {step === STEPS.length - 1 ? 'Start NammaDay' : 'Continue'}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
