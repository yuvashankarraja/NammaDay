import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Info,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useApp } from '../store/useAppStore';
import { INDIAN_FOODS } from '../data/foods';
import type { FoodItem, MealType } from '../types';
import { addDays, formatDisplayDate } from '../utils/date';
import { sumMacros } from '../utils/calculations';
import { Badge, BottomSheet, Button, Card, InputField, SelectField } from './ui/Primitives';
import { MacroBar, ProgressRing } from './ui/Charts';

const MEALS: { id: MealType; label: string; hint: string }[] = [
  { id: 'breakfast', label: 'Breakfast', hint: 'Morning fuel' },
  { id: 'lunch', label: 'Lunch', hint: 'Midday meal' },
  { id: 'snack', label: 'Snacks', hint: 'Pre / post workout' },
  { id: 'dinner', label: 'Dinner', hint: 'Evening recovery' },
];

export function FuelModule() {
  const {
    state,
    todayKey,
    targets,
    logFood,
    deleteFoodLog,
    addCustomFood,
    updateCustomTargets,
  } = useApp();

  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [searchOpen, setSearchOpen] = useState(false);
  const [targetMeal, setTargetMeal] = useState<MealType>('breakfast');
  const [query, setQuery] = useState('');
  const [dietFilterOnly, setDietFilterOnly] = useState(false);
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [servings, setServings] = useState('1');
  const [showFormula, setShowFormula] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [editTargetsOpen, setEditTargetsOpen] = useState(false);

  // Custom food form
  const [cfName, setCfName] = useState('');
  const [cfServing, setCfServing] = useState('1 serving (100g)');
  const [cfCal, setCfCal] = useState('');
  const [cfPro, setCfPro] = useState('');
  const [cfCarb, setCfCarb] = useState('');
  const [cfFat, setCfFat] = useState('');
  const [cfFib, setCfFib] = useState('');

  // Custom macro targets form
  const [tCal, setTCal] = useState(String(targets.calories));
  const [tPro, setTPro] = useState(String(targets.proteinG));
  const [tCarb, setTCarb] = useState(String(targets.carbsG));
  const [tFat, setTFat] = useState(String(targets.fatG));
  const [tFib, setTFib] = useState(String(targets.fibreG));

  const dayLogs = useMemo(
    () => state.foodLogs.filter((f) => f.date === selectedDate),
    [state.foodLogs, selectedDate]
  );
  const totals = useMemo(() => sumMacros(dayLogs), [dayLogs]);
  const allFoods = useMemo(
    () => [...state.customFoods, ...INDIAN_FOODS],
    [state.customFoods]
  );

  const filteredFoods = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allFoods.filter((f) => {
      if (dietFilterOnly && !f.diet.includes(state.profile.dietPreference)) {
        return false;
      }
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.regionTag.toLowerCase().includes(q)
      );
    });
  }, [allFoods, query, dietFilterOnly, state.profile.dietPreference]);

  const calPct = targets.calories > 0 ? Math.round((totals.calories / targets.calories) * 100) : 0;
  const remaining = Math.round(targets.calories - totals.calories);

  const openLogger = (meal: MealType) => {
    setTargetMeal(meal);
    setSelectedFood(null);
    setServings('1');
    setSearchOpen(true);
  };

  const handleSaveCustomFood = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cfName.trim() || !cfCal) return;
    addCustomFood({
      name: cfName.trim(),
      regionTag: 'Custom',
      diet: [state.profile.dietPreference],
      servingLabel: cfServing.trim() || '1 serving',
      servingGrams: 100,
      calories: Number(cfCal) || 0,
      proteinG: Number(cfPro) || 0,
      carbsG: Number(cfCarb) || 0,
      fatG: Number(cfFat) || 0,
      fibreG: Number(cfFib) || 0,
    });
    setCfName('');
    setCfCal('');
    setCfPro('');
    setCfCarb('');
    setCfFat('');
    setCfFib('');
    setCustomOpen(false);
  };

  const handleSaveTargets = (e: React.FormEvent) => {
    e.preventDefault();
    updateCustomTargets({
      useCustomCalories: true,
      calories: Math.max(1000, Number(tCal) || targets.calories),
      proteinG: Math.max(30, Number(tPro) || targets.proteinG),
      carbsG: Math.max(20, Number(tCarb) || targets.carbsG),
      fatG: Math.max(20, Number(tFat) || targets.fatG),
      fibreG: Math.max(10, Number(tFib) || targets.fibreG),
    });
    setEditTargetsOpen(false);
  };

  return (
    <div className="space-y-4 pb-6 animate-fade-up">
      {/* Header + Date Switch */}
      <div className="flex items-center justify-between pt-1">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Nutrition</h1>
          <p className="text-xs text-[var(--text-muted)]">
            Indian & everyday foods · Offline database
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-xl bg-[var(--surface)] border border-[var(--border)] p-1">
          <button
            type="button"
            onClick={() => setSelectedDate(addDays(selectedDate, -1))}
            className="px-2 py-1 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
          >
            ‹
          </button>
          <span className="px-1.5 text-xs font-bold min-w-[68px] text-center">
            {formatDisplayDate(selectedDate)}
          </span>
          <button
            type="button"
            onClick={() => setSelectedDate(addDays(selectedDate, 1))}
            disabled={selectedDate >= todayKey}
            className="px-2 py-1 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-30 cursor-pointer"
          >
            ›
          </button>
        </div>
      </div>

      {/* Summary Card */}
      <Card className="space-y-4">
        <div className="flex items-center gap-4">
          <ProgressRing
            size={104}
            strokeWidth={9}
            percent={calPct}
            color={remaining < 0 ? '#F43F5E' : '#10B981'}
          >
            <div className="text-lg font-black tabular-nums leading-none">
              {Math.abs(remaining)}
            </div>
            <div className="text-[10px] text-[var(--text-muted)] mt-1">
              {remaining >= 0 ? 'kcal left' : 'kcal over'}
            </div>
          </ProgressRing>

          <div className="flex-1 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Target</span>
              <span className="font-bold tabular-nums">{targets.calories} kcal</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Consumed</span>
              <span className="font-bold tabular-nums text-emerald-400">
                {totals.calories} kcal
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Mode</span>
              <Badge color={state.customTargets.useCustomCalories ? 'indigo' : 'emerald'}>
                {state.customTargets.useCustomCalories ? 'Custom' : state.profile.goalType}
              </Badge>
            </div>
            <button
              type="button"
              onClick={() => {
                setTCal(String(targets.calories));
                setTPro(String(targets.proteinG));
                setTCarb(String(targets.carbsG));
                setTFat(String(targets.fatG));
                setTFib(String(targets.fibreG));
                setEditTargetsOpen(true);
              }}
              className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 cursor-pointer"
            >
              <SlidersHorizontal className="h-3 w-3" /> Adjust targets
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 pt-2 border-t border-[var(--border)]">
          <MacroBar label="Protein" consumed={totals.proteinG} target={targets.proteinG} color="#F43F5E" />
          <MacroBar label="Carbs" consumed={totals.carbsG} target={targets.carbsG} color="#F59E0B" />
          <MacroBar label="Fat" consumed={totals.fatG} target={targets.fatG} color="#8B5CF6" />
          <MacroBar label="Fibre" consumed={totals.fibreG} target={targets.fibreG} color="#84CC16" />
        </div>

        {/* Formula Explanation Accordion */}
        <div className="pt-1 border-t border-[var(--border)]">
          <button
            type="button"
            onClick={() => setShowFormula((v) => !v)}
            className="w-full flex items-center justify-between text-xs text-[var(--text-muted)] py-1 cursor-pointer"
          >
            <span className="flex items-center gap-1.5 font-medium">
              <Info className="h-3.5 w-3.5 text-emerald-400" />
              How your estimate is calculated
            </span>
            {showFormula ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          {showFormula && (
            <div className="mt-2 space-y-1.5 text-[11px] text-[var(--text-muted)] leading-relaxed bg-[var(--surface-2)] rounded-xl p-3">
              <p>• <strong>BMR:</strong> {targets.explanations.bmr}</p>
              <p>• <strong>TDEE:</strong> {targets.explanations.tdee}</p>
              <p>• <strong>Goal:</strong> {targets.explanations.goal}</p>
              <p>• <strong>Macros:</strong> {targets.explanations.macros}</p>
              <p>• <strong>Fibre:</strong> {targets.explanations.fibre}</p>
              <p className="text-[var(--text-subtle)] italic pt-1">
                Estimates are educational wellness tools, not medical prescriptions. Consult a dietitian or physician for clinical conditions.
              </p>
            </div>
          )}
        </div>
      </Card>

      {/* Meal Sections */}
      <div className="space-y-3">
        {MEALS.map((meal) => {
          const items = dayLogs.filter((f) => f.meal === meal.id);
          const mealKcal = items.reduce((sum, i) => sum + i.calories, 0);
          return (
            <Card key={meal.id} className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold">{meal.label}</h3>
                  <p className="text-[11px] text-[var(--text-subtle)] tabular-nums">
                    {items.length > 0 ? `${mealKcal} kcal logged` : meal.hint}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openLogger(meal.id)}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/12 border border-emerald-500/25 px-3 py-1.5 text-xs font-semibold text-emerald-400 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>

              {items.length > 0 && (
                <div className="space-y-1.5 pt-1 border-t border-[var(--border)]">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 py-1.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{item.name}</div>
                        <div className="text-[11px] text-[var(--text-subtle)] tabular-nums">
                          {item.servings}× {item.servingLabel} · P {item.proteinG}g · C {item.carbsG}g · F {item.fatG}g · Fib {item.fibreG}g
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-bold tabular-nums">{item.calories}</span>
                        <button
                          type="button"
                          onClick={() => deleteFoodLog(item.id)}
                          aria-label="Remove food entry"
                          className="p-1.5 rounded-lg text-[var(--text-subtle)] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Add Food Bottom Sheet */}
      <BottomSheet
        open={searchOpen}
        onClose={() => {
          setSearchOpen(false);
          setSelectedFood(null);
        }}
        title={selectedFood ? selectedFood.name : `Add to ${targetMeal}`}
        subtitle={
          selectedFood
            ? selectedFood.servingLabel
            : 'Search idli, dosa, rice, eggs, chicken, milk, curd, dal, soya...'
        }
      >
        {!selectedFood ? (
          <div className="space-y-3">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-[var(--text-subtle)] absolute left-3 top-3.5" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search foods..."
                  className="w-full min-h-[44px] rounded-xl bg-[var(--surface-2)] border border-[var(--border)] pl-9 pr-3 text-sm focus:outline-none focus:border-emerald-500/60"
                  autoFocus
                />
              </div>
              <Button variant="secondary" size="sm" onClick={() => setCustomOpen(true)}>
                <Plus className="h-3.5 w-3.5" /> Custom
              </Button>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--text-subtle)]">
                {filteredFoods.length} items (offline)
              </span>
              <button
                type="button"
                onClick={() => setDietFilterOnly((v) => !v)}
                className={`px-2.5 py-1 rounded-full border font-medium cursor-pointer ${
                  dietFilterOnly
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                    : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-muted)]'
                }`}
              >
                My diet only
              </button>
            </div>

            <div className="space-y-2 max-h-[52vh] overflow-y-auto pr-1">
              {filteredFoods.map((food) => (
                <button
                  key={food.id}
                  type="button"
                  onClick={() => {
                    setSelectedFood(food);
                    setServings('1');
                  }}
                  className="w-full rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border)] px-3.5 py-3 text-left flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{food.name}</div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate">
                      {food.servingLabel} · {food.regionTag}
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-sm font-bold text-emerald-400">
                      {food.calories} kcal
                    </div>
                    <div className="text-[10px] text-[var(--text-subtle)]">
                      P {food.proteinG}g · Fb {food.fibreG}g
                    </div>
                  </div>
                </button>
              ))}
              {filteredFoods.length === 0 && (
                <p className="text-xs text-center text-[var(--text-muted)] py-6">
                  No match found. Try creating a custom food entry.
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <SelectField
              label="Meal"
              value={targetMeal}
              onChange={(v) => setTargetMeal(v as MealType)}
              options={MEALS.map((m) => ({ value: m.id, label: m.label }))}
            />

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-[var(--text-muted)]">Servings</span>
                <span className="text-[var(--text-subtle)]">{selectedFood.servingLabel}</span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {['0.5', '1', '1.5', '2', '3'].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setServings(val)}
                    className={`min-h-[38px] rounded-xl text-xs font-bold border cursor-pointer ${
                      servings === val
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)]'
                    }`}
                  >
                    {val}×
                  </button>
                ))}
              </div>
              <InputField
                type="number"
                step="0.25"
                min="0.25"
                max="20"
                value={servings}
                onChange={(e) => setServings(e.target.value)}
                placeholder="Custom servings"
              />
            </div>

            {(() => {
              const s = Math.max(0.25, Number(servings) || 1);
              return (
                <div className="grid grid-cols-5 gap-1.5 rounded-2xl bg-[var(--surface-2)] p-3 text-center">
                  <div>
                    <div className="text-sm font-black text-emerald-400 tabular-nums">
                      {Math.round(selectedFood.calories * s)}
                    </div>
                    <div className="text-[10px] text-[var(--text-subtle)]">kcal</div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-rose-400 tabular-nums">
                      {Math.round(selectedFood.proteinG * s * 10) / 10}g
                    </div>
                    <div className="text-[10px] text-[var(--text-subtle)]">Pro</div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-amber-400 tabular-nums">
                      {Math.round(selectedFood.carbsG * s * 10) / 10}g
                    </div>
                    <div className="text-[10px] text-[var(--text-subtle)]">Carb</div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-violet-400 tabular-nums">
                      {Math.round(selectedFood.fatG * s * 10) / 10}g
                    </div>
                    <div className="text-[10px] text-[var(--text-subtle)]">Fat</div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-lime-400 tabular-nums">
                      {Math.round(selectedFood.fibreG * s * 10) / 10}g
                    </div>
                    <div className="text-[10px] text-[var(--text-subtle)]">Fibre</div>
                  </div>
                </div>
              );
            })()}

            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setSelectedFood(null)}>
                Back
              </Button>
              <Button
                className="flex-1"
                onClick={() => {
                  logFood(selectedFood, targetMeal, Number(servings) || 1, selectedDate);
                  setSearchOpen(false);
                  setSelectedFood(null);
                }}
              >
                Log Food
              </Button>
            </div>
          </div>
        )}
      </BottomSheet>

      {/* Custom Food Sheet */}
      <BottomSheet
        open={customOpen}
        onClose={() => setCustomOpen(false)}
        title="Create Custom Food"
        subtitle="Saved offline on your device for reuse"
      >
        <form onSubmit={handleSaveCustomFood} className="space-y-3">
          <InputField label="Food name" required value={cfName} onChange={(e) => setCfName(e.target.value)} placeholder="e.g. Homemade Protein Shake" />
          <InputField label="Serving label" value={cfServing} onChange={(e) => setCfServing(e.target.value)} placeholder="e.g. 1 glass (300ml)" />
          <div className="grid grid-cols-2 gap-3">
            <InputField label="Calories (kcal)" type="number" required value={cfCal} onChange={(e) => setCfCal(e.target.value)} />
            <InputField label="Protein (g)" type="number" step="0.1" value={cfPro} onChange={(e) => setCfPro(e.target.value)} />
            <InputField label="Carbs (g)" type="number" step="0.1" value={cfCarb} onChange={(e) => setCfCarb(e.target.value)} />
            <InputField label="Fat (g)" type="number" step="0.1" value={cfFat} onChange={(e) => setCfFat(e.target.value)} />
          </div>
          <InputField label="Fibre (g)" type="number" step="0.1" value={cfFib} onChange={(e) => setCfFib(e.target.value)} />
          <Button type="submit" className="w-full">Save Custom Food</Button>
        </form>
      </BottomSheet>

      {/* Custom Targets Sheet */}
      <BottomSheet
        open={editTargetsOpen}
        onClose={() => setEditTargetsOpen(false)}
        title="Adjust Nutrition Targets"
        subtitle="Override calculated estimates anytime"
      >
        <form onSubmit={handleSaveTargets} className="space-y-3">
          <InputField label="Daily Calories (kcal)" type="number" min={1000} max={6000} value={tCal} onChange={(e) => setTCal(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <InputField label="Protein (g)" type="number" value={tPro} onChange={(e) => setTPro(e.target.value)} />
            <InputField label="Carbs (g)" type="number" value={tCarb} onChange={(e) => setTCarb(e.target.value)} />
            <InputField label="Fat (g)" type="number" value={tFat} onChange={(e) => setTFat(e.target.value)} />
            <InputField label="Fibre (g)" type="number" value={tFib} onChange={(e) => setTFib(e.target.value)} />
          </div>
          <div className="flex gap-2 pt-2">
            {state.customTargets.useCustomCalories && (
              <Button
                variant="secondary"
                onClick={() => {
                  updateCustomTargets({ useCustomCalories: false });
                  setEditTargetsOpen(false);
                }}
              >
                Use Auto
              </Button>
            )}
            <Button type="submit" className="flex-1">Save Custom Targets</Button>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
}
