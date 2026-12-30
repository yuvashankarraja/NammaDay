export type Gender = 'male' | 'female' | 'other';

export type ActivityLevel =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'active'
  | 'very_active';

export type DietPreference =
  | 'vegetarian'
  | 'eggetarian'
  | 'non_vegetarian'
  | 'vegan';

export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';

export type GoalType = 'loss' | 'maintain' | 'gain';

export type DayOfWeek = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export type MealType = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export type TaskCategory = 'task' | 'study' | 'coding' | 'gym' | 'meal' | 'habit';

export type RecurrenceType = 'none' | 'daily' | 'weekdays' | 'weekends';

export type ThemeMode = 'dark' | 'light';

export type TabId = 'today' | 'fuel' | 'train' | 'focus' | 'insights';

export interface UserProfile {
  name: string;
  age: number;
  gender: Gender;
  heightCm: number;
  currentWeightKg: number;
  targetWeightKg: number;
  activityLevel: ActivityLevel;
  dietPreference: DietPreference;
  experience: ExperienceLevel;
  gymDays: DayOfWeek[];
  gymTime: string; // HH:MM
  wakeTime: string; // HH:MM
  sleepTime: string; // HH:MM
  goalType: GoalType;
  paceKgPerWeek: number; // 0.25 - 0.75
  // Optional medical context flags for safety warnings
  medicalFlags: {
    diabetes: boolean;
    kidneyOrHeart: boolean;
    pregnantOrNursing: boolean;
    eatingDisorderHistory: boolean;
  };
  acceptedDisclaimer: boolean;
  onboardingComplete: boolean;
}

export interface CustomTargets {
  useCustomCalories: boolean;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG: number;
  useCustomWater: boolean;
  waterMl: number;
}

export interface CalculatedTargets {
  bmr: number;
  tdee: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG: number;
  waterMl: number;
  deltaKcal: number;
  bmi: number;
  bmiCategory: string;
  proteinPerKg: number;
  warnings: string[];
  explanations: {
    bmr: string;
    tdee: string;
    goal: string;
    macros: string;
    fibre: string;
    water: string;
  };
}

export interface FoodItem {
  id: string;
  name: string;
  regionTag: string; // e.g. 'South Indian', 'North Indian', 'Staple'
  diet: DietPreference[];
  servingLabel: string; // e.g. '1 medium idli (40g)'
  servingGrams: number;
  // Values per servingLabel
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG: number;
  isCustom?: boolean;
}

export interface FoodLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  meal: MealType;
  foodId: string;
  name: string;
  servingLabel: string;
  servings: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG: number;
  timestamp: number;
}

export interface WaterLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  amountMl: number;
  timestamp: number;
}

export interface ExerciseTemplate {
  id: string;
  name: string;
  muscleGroup: string;
  sets: number;
  reps: string; // e.g. '8-12'
  restSec: number;
  notes: string;
  equipment: string;
}

export interface WorkoutDayPlan {
  id: string;
  dayTitle: string;
  focus: string;
  estimatedMin: number;
  exercises: ExerciseTemplate[];
}

export interface LoggedSet {
  setNumber: number;
  weightKg: number;
  reps: number;
  completed: boolean;
}

export interface LoggedExercise {
  exerciseId: string;
  name: string;
  muscleGroup: string;
  sets: LoggedSet[];
}

export interface WorkoutSessionLog {
  id: string;
  date: string; // YYYY-MM-DD
  planDayId: string;
  title: string;
  durationMin: number;
  exercises: LoggedExercise[];
  completedAt: number;
  notes?: string;
}

export interface ActiveWorkout {
  planDayId: string;
  title: string;
  startedAt: number;
  exercises: LoggedExercise[];
}

export interface WeightEntry {
  date: string; // YYYY-MM-DD
  weightKg: number;
  note?: string;
}

export interface TaskChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface ProductivityItem {
  id: string;
  title: string;
  category: TaskCategory;
  recurrence: RecurrenceType;
  dueTime?: string; // HH:MM
  targetDate: string; // YYYY-MM-DD (used for 'none')
  completedDates: string[]; // dates completed
  checklist: TaskChecklistItem[];
  reminderEnabled: boolean;
  notes?: string;
  createdAt: number;
}

export interface FocusSession {
  id: string;
  date: string; // YYYY-MM-DD
  label: string;
  category: 'study' | 'coding' | 'deep_work';
  durationMin: number;
  completedAt: number;
}

export interface ReminderSettings {
  masterEnabled: boolean;
  waterEnabled: boolean;
  waterIntervalMin: number; // e.g. 90 or 120
  waterStartTime: string; // HH:MM
  waterEndTime: string; // HH:MM
  mealsEnabled: boolean;
  breakfastTime: string;
  lunchTime: string;
  snackTime: string;
  dinnerTime: string;
  workoutEnabled: boolean;
  workoutTime: string;
  sleepEnabled: boolean;
  sleepReminderMinutesBefore: number; // e.g. 30
  tasksEnabled: boolean;
}

export type VoiceCategory = 'water' | 'meal' | 'workout' | 'focus' | 'sleep' | 'greeting';

export type VoiceGender = 'female' | 'male';

export type VoiceAccent = 'en-IN' | 'any-en';

export type VoiceProviderMode = 'auto_neural' | 'elevenlabs' | 'custom_endpoint';

export interface VoiceCoachSettings {
  enabled: boolean;
  provider: VoiceProviderMode;
  gender: VoiceGender;
  accent: VoiceAccent;
  selectedVoiceURI: string; // empty = auto-pick best neural/Indian English voice
  fallbackVoiceURI: string; // empty = auto-pick best offline voice
  rate: number; // 0.80 - 1.25 (default 0.96 for warm natural pacing)
  pitch: number; // 0.85 - 1.15 (default 1.0)
  speakOnReminders: boolean;
  speakOnTimers: boolean;
  categories: {
    water: boolean;
    meal: boolean;
    workout: boolean;
    focus: boolean;
    sleep: boolean;
  };
  // Optional user-supplied cloud neural TTS (stored strictly on-device)
  elevenLabsApiKey: string;
  elevenLabsVoiceId: string;
  customEndpointUrl: string;
}

export interface AppState {
  schemaVersion: number;
  theme: ThemeMode;
  profile: UserProfile;
  customTargets: CustomTargets;
  customFoods: FoodItem[];
  foodLogs: FoodLogEntry[];
  waterLogs: WaterLogEntry[];
  workoutLogs: WorkoutSessionLog[];
  activeWorkout: ActiveWorkout | null;
  weightLogs: WeightEntry[];
  tasks: ProductivityItem[];
  focusSessions: FocusSession[];
  reminders: ReminderSettings;
  voice: VoiceCoachSettings;
}
