import type {
  ActivityLevel,
  CalculatedTargets,
  CustomTargets,
  FoodLogEntry,
  ProductivityItem,
  UserProfile,
  WaterLogEntry,
  WorkoutSessionLog,
} from '../types';
import { addDays, isWeekday } from './date';

export const ACTIVITY_MULTIPLIERS: Record<
  ActivityLevel,
  { value: number; label: string; desc: string }
> = {
  sedentary: {
    value: 1.2,
    label: 'Sedentary',
    desc: 'Desk job or student, minimal daily exercise',
  },
  light: {
    value: 1.375,
    label: 'Lightly Active',
    desc: 'Light walks or workouts 1–3 days/week',
  },
  moderate: {
    value: 1.55,
    label: 'Moderately Active',
    desc: 'Consistent training 3–5 days/week',
  },
  active: {
    value: 1.725,
    label: 'Very Active',
    desc: 'Hard workouts or sports 6–7 days/week',
  },
  very_active: {
    value: 1.9,
    label: 'Athlete / Physical Job',
    desc: 'Intense daily training or heavy physical work',
  },
};

export function calculateBMI(weightKg: number, heightCm: number): {
  bmi: number;
  category: string;
} {
  const heightM = Math.max(heightCm, 100) / 100;
  const bmi = weightKg / (heightM * heightM);
  const rounded = Math.round(bmi * 10) / 10;
  let category = 'Normal range';
  if (bmi < 18.5) category = 'Underweight';
  else if (bmi < 25) category = 'Normal range';
  else if (bmi < 30) category = 'Overweight';
  else category = 'Obese range';
  return { bmi: rounded, category };
}

/**
 * Uses the Mifflin-St Jeor equation (1990) for BMR, standard PAL multipliers for TDEE,
 * ~7,700 kcal per kg body weight change approximation, evidence-informed macro splits,
 * IOM/ICMR fibre guidance (~14g per 1000 kcal), and ~33 ml/kg baseline hydration adjusted
 * for activity. All outputs are estimates — never medical prescriptions.
 */
export function calculateTargets(
  profile: UserProfile,
  customTargets?: CustomTargets
): CalculatedTargets {
  const weight = Math.max(30, Math.min(250, profile.currentWeightKg || 70));
  const height = Math.max(120, Math.min(230, profile.heightCm || 170));
  const age = Math.max(13, Math.min(100, profile.age || 24));

  // Mifflin-St Jeor BMR
  const baseBmr = 10 * weight + 6.25 * height - 5 * age;
  const bmrRaw =
    profile.gender === 'male'
      ? baseBmr + 5
      : profile.gender === 'female'
      ? baseBmr - 161
      : baseBmr - 78; // neutral midpoint estimate
  const bmr = Math.round(bmrRaw);

  const act = ACTIVITY_MULTIPLIERS[profile.activityLevel] ?? ACTIVITY_MULTIPLIERS.moderate;
  const tdee = Math.round(bmr * act.value);

  // Goal adjustment: 1 kg ≈ 7700 kcal => 1100 kcal/day per 1 kg/week
  const safePace = Math.max(0.1, Math.min(0.8, profile.paceKgPerWeek || 0.4));
  let deltaKcal = 0;
  if (profile.goalType === 'loss') deltaKcal = -Math.round(safePace * 1100);
  if (profile.goalType === 'gain') deltaKcal = Math.round(safePace * 900); // slightly leaner surplus

  const floorCalories = profile.gender === 'male' ? 1400 : 1200;
  const rawGoalCalories = tdee + deltaKcal;
  let calories = Math.max(floorCalories, Math.round(rawGoalCalories / 10) * 10);

  // Warnings & safety guidance
  const warnings: string[] = [];
  if (rawGoalCalories < floorCalories) {
    warnings.push(
      `Your target was clamped to ${floorCalories} kcal/day as a general safety floor. Very low calorie targets require clinical supervision.`
    );
  }
  if (profile.age < 18) {
    warnings.push(
      'Teens under 18 are still growing. Avoid aggressive deficits and consult a pediatrician or registered dietitian before restricting calories.'
    );
  }
  if (profile.medicalFlags.diabetes) {
    warnings.push(
      'Diabetes noted: Carbohydrate distribution, meal timing, and medication adjustments should be guided by your physician or dietitian.'
    );
  }
  if (profile.medicalFlags.kidneyOrHeart) {
    warnings.push(
      'Kidney or heart condition noted: High protein or high fluid targets may be inappropriate. Follow your doctor’s specific fluid and protein limits.'
    );
  }
  if (profile.medicalFlags.pregnantOrNursing) {
    warnings.push(
      'Pregnancy/nursing noted: Energy, protein, micronutrient, and hydration needs change substantially. Do not follow a weight-loss deficit without medical care.'
    );
  }
  if (profile.medicalFlags.eatingDisorderHistory) {
    warnings.push(
      'History of disordered eating noted: Consider turning off strict calorie/weight targets or working with a qualified healthcare professional.'
    );
  }

  // Protein g/kg (conservative evidence-based range; adjusted for kidney/heart caution)
  let proteinPerKg = 1.6;
  if (profile.medicalFlags.kidneyOrHeart) {
    proteinPerKg = 0.8;
  } else if (profile.goalType === 'loss') {
    proteinPerKg = 1.8;
  } else if (profile.goalType === 'gain') {
    proteinPerKg = 1.7;
  } else {
    proteinPerKg = 1.4;
  }

  let proteinG = Math.round(weight * proteinPerKg);
  let fatCalories = Math.round(calories * (profile.goalType === 'loss' ? 0.25 : 0.27));
  let fatG = Math.max(35, Math.round(fatCalories / 9));
  let remainingForCarbs = calories - proteinG * 4 - fatG * 9;
  let carbsG = Math.max(50, Math.round(remainingForCarbs / 4));

  // Fibre: ~14 g per 1000 kcal (min 25g, max 42g typical adult target)
  let fibreG = Math.min(45, Math.max(22, Math.round((calories / 1000) * 14)));

  // Hydration: ~33 ml per kg baseline + activity bonus (capped safely)
  const activityBonus =
    profile.activityLevel === 'very_active'
      ? 700
      : profile.activityLevel === 'active'
      ? 550
      : profile.activityLevel === 'moderate'
      ? 350
      : profile.activityLevel === 'light'
      ? 150
      : 0;
  let waterMl = Math.round((weight * 33 + activityBonus) / 50) * 50;
  if (profile.medicalFlags.kidneyOrHeart) {
    waterMl = Math.min(waterMl, 2000);
  } else {
    waterMl = Math.min(4500, Math.max(1800, waterMl));
  }

  // Apply user custom overrides
  if (customTargets?.useCustomCalories) {
    calories = Math.max(1000, Math.round(customTargets.calories));
    proteinG = Math.max(30, Math.round(customTargets.proteinG));
    carbsG = Math.max(20, Math.round(customTargets.carbsG));
    fatG = Math.max(20, Math.round(customTargets.fatG));
    fibreG = Math.max(10, Math.round(customTargets.fibreG));
    deltaKcal = calories - tdee;
    proteinPerKg = Math.round((proteinG / weight) * 10) / 10;
  }

  if (customTargets?.useCustomWater) {
    waterMl = Math.max(500, Math.min(6000, Math.round(customTargets.waterMl)));
  }

  const { bmi, category } = calculateBMI(weight, height);

  return {
    bmr,
    tdee,
    calories,
    proteinG,
    carbsG,
    fatG,
    fibreG,
    waterMl,
    deltaKcal,
    bmi,
    bmiCategory: category,
    proteinPerKg: Math.round((proteinG / weight) * 10) / 10,
    warnings,
    explanations: {
      bmr: `Mifflin-St Jeor equation estimates ${bmr} kcal/day at complete rest from your age (${age}), height (${height} cm), and weight (${weight} kg).`,
      tdee: `Multiplied by ${act.value} (${act.label}) to estimate total daily energy expenditure of ${tdee} kcal/day.`,
      goal:
        profile.goalType === 'maintain'
          ? 'Maintenance target keeps estimated intake near your TDEE.'
          : `${profile.goalType === 'loss' ? 'Deficit' : 'Surplus'} of ${Math.abs(deltaKcal)} kcal/day targets roughly ${safePace} kg/week (real-world pace varies with metabolism and adherence).`,
      macros: `Protein set around ${Math.round((proteinG / weight) * 10) / 10} g/kg (${proteinG} g) to support lean mass; fats provide essential hormones & absorption (${fatG} g); carbs fuel workouts & brain energy (${carbsG} g).`,
      fibre: `Based on ~14 g per 1,000 kcal (general dietary guideline) for digestion, satiety, and glycemic balance.`,
      water: `Baseline ~33 ml/kg plus +${activityBonus} ml for your activity level. Adjust upwards in hot weather or heavy sweat sessions, and follow medical limits if applicable.`,
    },
  };
}

export function sumMacros(logs: FoodLogEntry[]) {
  return logs.reduce(
    (acc, item) => ({
      calories: acc.calories + item.calories,
      proteinG: acc.proteinG + item.proteinG,
      carbsG: acc.carbsG + item.carbsG,
      fatG: acc.fatG + item.fatG,
      fibreG: acc.fibreG + item.fibreG,
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fibreG: 0 }
  );
}

export function sumWater(logs: WaterLogEntry[]): number {
  return logs.reduce((acc, item) => acc + item.amountMl, 0);
}

export function isTaskDueOnDate(item: ProductivityItem, dateKey: string): boolean {
  if (item.recurrence === 'daily') return true;
  if (item.recurrence === 'weekdays') return isWeekday(dateKey);
  if (item.recurrence === 'weekends') return !isWeekday(dateKey);
  return item.targetDate === dateKey;
}

export function getItemStreak(item: ProductivityItem, todayKey: string): number {
  const completed = new Set(item.completedDates);
  let streak = 0;
  let cursor = todayKey;

  // If not done today yet, allow streak to continue from yesterday
  if (!completed.has(cursor)) {
    cursor = addDays(cursor, -1);
  }

  for (let i = 0; i < 365; i++) {
    if (!isTaskDueOnDate(item, cursor)) {
      cursor = addDays(cursor, -1);
      continue;
    }
    if (completed.has(cursor)) {
      streak++;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

export function calculateOverallStreak(
  todayKey: string,
  foodLogs: FoodLogEntry[],
  waterLogs: WaterLogEntry[],
  workoutLogs: WorkoutSessionLog[],
  tasks: ProductivityItem[]
): number {
  const foodDays = new Set(foodLogs.map((f) => f.date));
  const waterDays = new Set(waterLogs.map((w) => w.date));
  const workoutDays = new Set(workoutLogs.map((w) => w.date));
  const taskDays = new Set<string>();
  tasks.forEach((t) => t.completedDates.forEach((d) => taskDays.add(d)));

  let streak = 0;
  let cursor = todayKey;
  const activeToday =
    foodDays.has(cursor) ||
    waterDays.has(cursor) ||
    workoutDays.has(cursor) ||
    taskDays.has(cursor);
  if (!activeToday) {
    cursor = addDays(cursor, -1);
  }

  for (let i = 0; i < 365; i++) {
    const active =
      foodDays.has(cursor) ||
      waterDays.has(cursor) ||
      workoutDays.has(cursor) ||
      taskDays.has(cursor);
    if (active) {
      streak++;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

export function calculateDailyCompletionScore(params: {
  caloriesConsumed: number;
  caloriesTarget: number;
  proteinConsumed: number;
  proteinTarget: number;
  waterConsumed: number;
  waterTarget: number;
  tasksCompleted: number;
  tasksTotal: number;
  workoutDone: boolean;
  isRestDay: boolean;
}): number {
  const calRatio =
    params.caloriesTarget > 0
      ? Math.min(1, params.caloriesConsumed / params.caloriesTarget)
      : 0;
  // Penalize huge overshoot slightly for balanced score
  const calScore =
    params.caloriesConsumed > params.caloriesTarget * 1.15
      ? Math.max(0.4, 1 - (params.caloriesConsumed / params.caloriesTarget - 1.15))
      : calRatio;
  const proteinScore =
    params.proteinTarget > 0
      ? Math.min(1, params.proteinConsumed / params.proteinTarget)
      : 0;
  const waterScore =
    params.waterTarget > 0
      ? Math.min(1, params.waterConsumed / params.waterTarget)
      : 0;
  const taskScore =
    params.tasksTotal > 0 ? params.tasksCompleted / params.tasksTotal : 0.7;
  const workoutScore = params.workoutDone ? 1 : params.isRestDay ? 1 : 0;

  const total =
    calScore * 20 +
    proteinScore * 20 +
    waterScore * 20 +
    taskScore * 20 +
    workoutScore * 20;
  return Math.round(Math.min(100, Math.max(0, total)));
}
