import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type {
  ActiveWorkout,
  AppState,
  CalculatedTargets,
  CustomTargets,
  FocusSession,
  FoodItem,
  FoodLogEntry,
  MealType,
  ProductivityItem,
  ReminderSettings,
  ThemeMode,
  UserProfile,
  VoiceCategory,
  VoiceCoachSettings,
  WorkoutSessionLog,
} from '../types';
import {
  calculateDailyCompletionScore,
  calculateOverallStreak,
  calculateTargets,
  isTaskDueOnDate,
  sumMacros,
  sumWater,
} from '../utils/calculations';
import { getDayOfWeek, getTodayKey, makeId } from '../utils/date';
import {
  clearAllStorage,
  createInitialState,
  createSampleHistory,
  loadState,
  saveState,
} from '../utils/storage';
import {
  registerNotificationVoiceListener,
  syncAllReminders,
} from '../utils/notifications';
import { speakCoachAnnouncement, type SpeakResult } from '../utils/voiceCoach';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning';
}

interface AppContextValue {
  state: AppState;
  ready: boolean;
  todayKey: string;
  targets: CalculatedTargets;
  todayMacros: {
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    fibreG: number;
  };
  todayWaterMl: number;
  todayWorkoutDone: boolean;
  isRestDayToday: boolean;
  todayTasks: ProductivityItem[];
  todayTasksCompletedCount: number;
  dailyScore: number;
  overallStreak: number;
  allFoods: FoodItem[];
  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  setTheme: (theme: ThemeMode) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  completeOnboarding: (profile: UserProfile) => void;
  updateCustomTargets: (patch: Partial<CustomTargets>) => void;
  logFood: (item: FoodItem, meal: MealType, servings: number, date?: string) => void;
  deleteFoodLog: (id: string) => void;
  addCustomFood: (food: Omit<FoodItem, 'id' | 'isCustom'>) => void;
  deleteCustomFood: (id: string) => void;
  addWater: (amountMl: number, date?: string) => void;
  undoLastWater: (date?: string) => void;
  startWorkout: (workout: ActiveWorkout) => void;
  updateActiveWorkout: (workout: ActiveWorkout) => void;
  finishWorkout: (notes?: string) => void;
  cancelWorkout: () => void;
  deleteWorkoutLog: (id: string) => void;
  logWeight: (weightKg: number, date?: string, note?: string) => void;
  deleteWeightLog: (date: string) => void;
  addTask: (item: Omit<ProductivityItem, 'id' | 'completedDates' | 'createdAt'>) => void;
  toggleTaskCompletion: (taskId: string, date?: string) => void;
  toggleChecklistItem: (taskId: string, checkId: string) => void;
  deleteTask: (taskId: string) => void;
  toggleTaskReminder: (taskId: string) => void;
  addFocusSession: (session: Omit<FocusSession, 'id' | 'completedAt'>) => void;
  updateReminders: (patch: Partial<ReminderSettings>) => void;
  updateVoiceSettings: (patch: Partial<VoiceCoachSettings>) => void;
  speakCoach: (
    category: VoiceCategory,
    options?: { customText?: string; context?: string; bypassCategoryCheck?: boolean }
  ) => Promise<SpeakResult>;
  syncRemindersNow: () => Promise<string>;
  importState: (newState: AppState) => void;
  loadSampleData: () => void;
  resetAllData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => createInitialState());
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const todayKey = getTodayKey();

  const showToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'success') => {
      const id = makeId('toast');
      setToast({ id, text, tone });
      window.setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 2800);
    },
    []
  );

  // Hydrate persisted state
  useEffect(() => {
    let mounted = true;
    loadState().then((loaded) => {
      if (!mounted) return;
      setState(loaded);
      setReady(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Apply theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', '#080B10');
    } else {
      root.classList.remove('dark');
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', '#F4F6F8');
    }
  }, [state.theme]);

  // Persist every change automatically (offline-first)
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      saveState(state);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [state, ready]);

  // Derived values
  const targets = useMemo(
    () => calculateTargets(state.profile, state.customTargets),
    [state.profile, state.customTargets]
  );

  const todayFoodLogs = useMemo(
    () => state.foodLogs.filter((f) => f.date === todayKey),
    [state.foodLogs, todayKey]
  );
  const todayMacros = useMemo(() => sumMacros(todayFoodLogs), [todayFoodLogs]);

  const todayWaterMl = useMemo(
    () => sumWater(state.waterLogs.filter((w) => w.date === todayKey)),
    [state.waterLogs, todayKey]
  );

  const todayWorkoutDone = useMemo(
    () => state.workoutLogs.some((w) => w.date === todayKey),
    [state.workoutLogs, todayKey]
  );

  const isRestDayToday = useMemo(() => {
    const dow = getDayOfWeek(todayKey);
    return !state.profile.gymDays.includes(dow);
  }, [state.profile.gymDays, todayKey]);

  const todayTasks = useMemo(
    () => state.tasks.filter((t) => isTaskDueOnDate(t, todayKey)),
    [state.tasks, todayKey]
  );

  const todayTasksCompletedCount = useMemo(
    () => todayTasks.filter((t) => t.completedDates.includes(todayKey)).length,
    [todayTasks, todayKey]
  );

  const dailyScore = useMemo(
    () =>
      calculateDailyCompletionScore({
        caloriesConsumed: todayMacros.calories,
        caloriesTarget: targets.calories,
        proteinConsumed: todayMacros.proteinG,
        proteinTarget: targets.proteinG,
        waterConsumed: todayWaterMl,
        waterTarget: targets.waterMl,
        tasksCompleted: todayTasksCompletedCount,
        tasksTotal: todayTasks.length,
        workoutDone: todayWorkoutDone,
        isRestDay: isRestDayToday,
      }),
    [
      todayMacros,
      targets,
      todayWaterMl,
      todayTasksCompletedCount,
      todayTasks.length,
      todayWorkoutDone,
      isRestDayToday,
    ]
  );

  const overallStreak = useMemo(
    () =>
      calculateOverallStreak(
        todayKey,
        state.foodLogs,
        state.waterLogs,
        state.workoutLogs,
        state.tasks
      ),
    [todayKey, state.foodLogs, state.waterLogs, state.workoutLogs, state.tasks]
  );

  // Actions
  const setTheme = useCallback((theme: ThemeMode) => {
    setState((prev) => ({ ...prev, theme }));
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...patch,
        medicalFlags: {
          ...prev.profile.medicalFlags,
          ...(patch.medicalFlags ?? {}),
        },
      },
    }));
  }, []);

  const completeOnboarding = useCallback(
    (profile: UserProfile) => {
      const today = getTodayKey();
      setState((prev) => {
        const hasWeightToday = prev.weightLogs.some((w) => w.date === today);
        const weightLogs = hasWeightToday
          ? prev.weightLogs
          : [
              ...prev.weightLogs,
              { date: today, weightKg: profile.currentWeightKg, note: 'Starting weight' },
            ];
        return {
          ...prev,
          profile: { ...profile, onboardingComplete: true },
          weightLogs,
          reminders: {
            ...prev.reminders,
            workoutTime: profile.gymTime,
            waterStartTime: profile.wakeTime,
          },
        };
      });
      showToast('Profile ready! Welcome to NammaDay.');
    },
    [showToast]
  );

  const updateCustomTargets = useCallback((patch: Partial<CustomTargets>) => {
    setState((prev) => ({
      ...prev,
      customTargets: { ...prev.customTargets, ...patch },
    }));
  }, []);

  const logFood = useCallback(
    (item: FoodItem, meal: MealType, servings: number, date?: string) => {
      const entryDate = date ?? getTodayKey();
      const s = Math.max(0.25, servings);
      const entry: FoodLogEntry = {
        id: makeId('foodlog'),
        date: entryDate,
        meal,
        foodId: item.id,
        name: item.name,
        servingLabel: item.servingLabel,
        servings: Math.round(s * 100) / 100,
        calories: Math.round(item.calories * s),
        proteinG: Math.round(item.proteinG * s * 10) / 10,
        carbsG: Math.round(item.carbsG * s * 10) / 10,
        fatG: Math.round(item.fatG * s * 10) / 10,
        fibreG: Math.round(item.fibreG * s * 10) / 10,
        timestamp: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        foodLogs: [entry, ...prev.foodLogs],
      }));
      showToast(`Added ${item.name} (${entry.calories} kcal)`);
    },
    [showToast]
  );

  const deleteFoodLog = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      foodLogs: prev.foodLogs.filter((f) => f.id !== id),
    }));
  }, []);

  const addCustomFood = useCallback(
    (food: Omit<FoodItem, 'id' | 'isCustom'>) => {
      const newFood: FoodItem = {
        ...food,
        id: makeId('cfood'),
        isCustom: true,
      };
      setState((prev) => ({
        ...prev,
        customFoods: [newFood, ...prev.customFoods],
      }));
      showToast(`Saved custom food "${food.name}"`);
    },
    [showToast]
  );

  const deleteCustomFood = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      customFoods: prev.customFoods.filter((f) => f.id !== id),
    }));
  }, []);

  const addWater = useCallback(
    (amountMl: number, date?: string) => {
      const entryDate = date ?? getTodayKey();
      setState((prev) => ({
        ...prev,
        waterLogs: [
          ...prev.waterLogs,
          { id: makeId('water'), date: entryDate, amountMl, timestamp: Date.now() },
        ],
      }));
      showToast(`+${amountMl} ml water logged`, 'info');
    },
    [showToast]
  );

  const undoLastWater = useCallback(
    (date?: string) => {
      const entryDate = date ?? getTodayKey();
      setState((prev) => {
        const idx = [...prev.waterLogs]
          .reverse()
          .findIndex((w) => w.date === entryDate);
        if (idx === -1) return prev;
        const removeIdx = prev.waterLogs.length - 1 - idx;
        return {
          ...prev,
          waterLogs: prev.waterLogs.filter((_, i) => i !== removeIdx),
        };
      });
      showToast('Removed last water entry', 'info');
    },
    [showToast]
  );

  const startWorkout = useCallback((workout: ActiveWorkout) => {
    setState((prev) => ({ ...prev, activeWorkout: workout }));
  }, []);

  const updateActiveWorkout = useCallback((workout: ActiveWorkout) => {
    setState((prev) => ({ ...prev, activeWorkout: workout }));
  }, []);

  const finishWorkout = useCallback(
    (notes?: string) => {
      setState((prev) => {
        if (!prev.activeWorkout) return prev;
        const elapsedMin = Math.max(
          5,
          Math.round((Date.now() - prev.activeWorkout.startedAt) / 60000)
        );
        const session: WorkoutSessionLog = {
          id: makeId('wlog'),
          date: getTodayKey(),
          planDayId: prev.activeWorkout.planDayId,
          title: prev.activeWorkout.title,
          durationMin: elapsedMin,
          exercises: prev.activeWorkout.exercises,
          completedAt: Date.now(),
          notes,
        };
        return {
          ...prev,
          activeWorkout: null,
          workoutLogs: [session, ...prev.workoutLogs],
        };
      });
      showToast('Workout saved! Great consistency.');
    },
    [showToast]
  );

  const cancelWorkout = useCallback(() => {
    setState((prev) => ({ ...prev, activeWorkout: null }));
  }, []);

  const deleteWorkoutLog = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      workoutLogs: prev.workoutLogs.filter((w) => w.id !== id),
    }));
  }, []);

  const logWeight = useCallback(
    (weightKg: number, date?: string, note?: string) => {
      const entryDate = date ?? getTodayKey();
      const rounded = Math.round(weightKg * 10) / 10;
      setState((prev) => {
        const filtered = prev.weightLogs.filter((w) => w.date !== entryDate);
        const nextWeights = [...filtered, { date: entryDate, weightKg: rounded, note }].sort(
          (a, b) => a.date.localeCompare(b.date)
        );
        const isLatest = nextWeights[nextWeights.length - 1]?.date === entryDate;
        return {
          ...prev,
          weightLogs: nextWeights,
          profile: isLatest
            ? { ...prev.profile, currentWeightKg: rounded }
            : prev.profile,
        };
      });
      showToast(`Logged weight: ${rounded} kg`);
    },
    [showToast]
  );

  const deleteWeightLog = useCallback((date: string) => {
    setState((prev) => ({
      ...prev,
      weightLogs: prev.weightLogs.filter((w) => w.date !== date),
    }));
  }, []);

  const addTask = useCallback(
    (item: Omit<ProductivityItem, 'id' | 'completedDates' | 'createdAt'>) => {
      const newTask: ProductivityItem = {
        ...item,
        id: makeId('task'),
        completedDates: [],
        createdAt: Date.now(),
      };
      setState((prev) => ({ ...prev, tasks: [newTask, ...prev.tasks] }));
      showToast('Added to your daily plan');
    },
    [showToast]
  );

  const toggleTaskCompletion = useCallback((taskId: string, date?: string) => {
    const entryDate = date ?? getTodayKey();
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const done = t.completedDates.includes(entryDate);
        return {
          ...t,
          completedDates: done
            ? t.completedDates.filter((d) => d !== entryDate)
            : [...t.completedDates, entryDate],
        };
      }),
    }));
  }, []);

  const toggleChecklistItem = useCallback((taskId: string, checkId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id !== taskId
          ? t
          : {
              ...t,
              checklist: t.checklist.map((c) =>
                c.id === checkId ? { ...c, done: !c.done } : c
              ),
            }
      ),
    }));
  }, []);

  const deleteTask = useCallback((taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
  }, []);

  const toggleTaskReminder = useCallback((taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, reminderEnabled: !t.reminderEnabled } : t
      ),
    }));
  }, []);

  const addFocusSession = useCallback(
    (session: Omit<FocusSession, 'id' | 'completedAt'>) => {
      setState((prev) => ({
        ...prev,
        focusSessions: [
          { ...session, id: makeId('focus'), completedAt: Date.now() },
          ...prev.focusSessions,
        ],
      }));
      showToast(`Focus session saved (${session.durationMin}m)`);
    },
    [showToast]
  );

  const updateReminders = useCallback((patch: Partial<ReminderSettings>) => {
    setState((prev) => ({
      ...prev,
      reminders: { ...prev.reminders, ...patch },
    }));
  }, []);

  const updateVoiceSettings = useCallback((patch: Partial<VoiceCoachSettings>) => {
    setState((prev) => ({
      ...prev,
      voice: {
        ...prev.voice,
        ...patch,
        categories: {
          ...prev.voice.categories,
          ...(patch.categories ?? {}),
        },
      },
    }));
  }, []);

  const speakCoach = useCallback(
    async (
      category: VoiceCategory,
      options?: { customText?: string; context?: string; bypassCategoryCheck?: boolean }
    ) => {
      return speakCoachAnnouncement({
        category,
        name: state.profile.name || 'Yuva',
        settings: state.voice,
        customText: options?.customText,
        context: options?.context,
        bypassCategoryCheck: options?.bypassCategoryCheck,
      });
    },
    [state.profile.name, state.voice]
  );

  // Listen for native Android notification reception/taps to play AI coach voice
  useEffect(() => {
    if (!ready) return;
    let cleanup = () => {};
    registerNotificationVoiceListener((category, spokenText) => {
      if (state.voice.enabled && state.voice.speakOnReminders) {
        speakCoachAnnouncement({
          category,
          name: state.profile.name || 'Yuva',
          settings: state.voice,
          customText: spokenText,
        });
      }
    }).then((fn) => {
      cleanup = fn;
    });
    return () => cleanup();
  }, [ready, state.profile.name, state.voice]);

  const syncRemindersNow = useCallback(async () => {
    const res = await syncAllReminders(state.reminders, state.profile, state.tasks);
    showToast(res.message, res.granted ? 'success' : 'info');
    return res.message;
  }, [state.reminders, state.profile, state.tasks, showToast]);

  const importState = useCallback(
    (newState: AppState) => {
      setState(newState);
      showToast('Backup restored successfully!');
    },
    [showToast]
  );

  const loadSampleData = useCallback(() => {
    setState((prev) => {
      const sampleWeights = createSampleHistory(prev.profile.currentWeightKg);
      return {
        ...prev,
        weightLogs: sampleWeights,
      };
    });
    showToast('Loaded sample weight trend for preview', 'info');
  }, [showToast]);

  const resetAllData = useCallback(async () => {
    await clearAllStorage();
    setState(createInitialState());
    showToast('All local data cleared', 'info');
  }, [showToast]);

  // Empty customFoods merge happens in consumers using INDIAN_FOODS
  const value: AppContextValue = {
    state,
    ready,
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
    allFoods: state.customFoods,
    toast,
    showToast,
    setTheme,
    updateProfile,
    completeOnboarding,
    updateCustomTargets,
    logFood,
    deleteFoodLog,
    addCustomFood,
    deleteCustomFood,
    addWater,
    undoLastWater,
    startWorkout,
    updateActiveWorkout,
    finishWorkout,
    cancelWorkout,
    deleteWorkoutLog,
    logWeight,
    deleteWeightLog,
    addTask,
    toggleTaskCompletion,
    toggleChecklistItem,
    deleteTask,
    toggleTaskReminder,
    addFocusSession,
    updateReminders,
    updateVoiceSettings,
    speakCoach,
    syncRemindersNow,
    importState,
    loadSampleData,
    resetAllData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
