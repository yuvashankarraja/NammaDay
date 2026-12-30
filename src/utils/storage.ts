import { Preferences } from '@capacitor/preferences';
import { Capacitor } from '@capacitor/core';
import type { AppState } from '../types';
import { addDays, getTodayKey, makeId } from './date';

const STORAGE_KEY = 'nammaday_state_v1';
const LEGACY_STORAGE_KEY = 'liftpulse_state_v1';
export const SCHEMA_VERSION = 1;

export function createInitialState(): AppState {
  const today = getTodayKey();
  return {
    schemaVersion: SCHEMA_VERSION,
    theme: 'dark',
    profile: {
      name: '',
      age: 22,
      gender: 'male',
      heightCm: 174,
      currentWeightKg: 72,
      targetWeightKg: 68,
      activityLevel: 'moderate',
      dietPreference: 'non_vegetarian',
      experience: 'beginner',
      gymDays: ['mon', 'wed', 'fri'],
      gymTime: '06:30',
      wakeTime: '06:00',
      sleepTime: '22:30',
      goalType: 'loss',
      paceKgPerWeek: 0.4,
      medicalFlags: {
        diabetes: false,
        kidneyOrHeart: false,
        pregnantOrNursing: false,
        eatingDisorderHistory: false,
      },
      acceptedDisclaimer: false,
      onboardingComplete: false,
    },
    customTargets: {
      useCustomCalories: false,
      calories: 2100,
      proteinG: 130,
      carbsG: 220,
      fatG: 65,
      fibreG: 30,
      useCustomWater: false,
      waterMl: 2800,
    },
    customFoods: [],
    foodLogs: [],
    waterLogs: [],
    workoutLogs: [],
    activeWorkout: null,
    weightLogs: [],
    tasks: [
      {
        id: makeId('task'),
        title: 'Morning protein-rich breakfast',
        category: 'meal',
        recurrence: 'daily',
        dueTime: '08:00',
        targetDate: today,
        completedDates: [],
        checklist: [],
        reminderEnabled: true,
        createdAt: Date.now(),
      },
      {
        id: makeId('task'),
        title: 'Deep coding / study block (45m)',
        category: 'coding',
        recurrence: 'weekdays',
        dueTime: '10:00',
        targetDate: today,
        completedDates: [],
        checklist: [
          { id: makeId('chk'), text: 'Silence phone notifications', done: false },
          { id: makeId('chk'), text: 'Finish top priority module', done: false },
        ],
        reminderEnabled: true,
        createdAt: Date.now(),
      },
      {
        id: makeId('task'),
        title: 'Evening walk / stretch (20 min)',
        category: 'habit',
        recurrence: 'daily',
        dueTime: '18:30',
        targetDate: today,
        completedDates: [],
        checklist: [],
        reminderEnabled: false,
        createdAt: Date.now(),
      },
    ],
    focusSessions: [],
    reminders: {
      masterEnabled: true,
      waterEnabled: true,
      waterIntervalMin: 120,
      waterStartTime: '07:30',
      waterEndTime: '21:30',
      mealsEnabled: true,
      breakfastTime: '08:00',
      lunchTime: '13:00',
      snackTime: '17:00',
      dinnerTime: '20:00',
      workoutEnabled: true,
      workoutTime: '06:30',
      sleepEnabled: true,
      sleepReminderMinutesBefore: 30,
      tasksEnabled: true,
    },
    voice: {
      enabled: true,
      provider: 'auto_neural',
      gender: 'female',
      accent: 'en-IN',
      selectedVoiceURI: '',
      fallbackVoiceURI: '',
      rate: 0.96,
      pitch: 1.0,
      speakOnReminders: true,
      speakOnTimers: true,
      categories: {
        water: true,
        meal: true,
        workout: true,
        focus: true,
        sleep: true,
      },
      elevenLabsApiKey: '',
      elevenLabsVoiceId: 'EXAVITQu4vr4xnSDxMaL', // Bella/Sarah default customizable
      customEndpointUrl: '',
    },
  };
}

/**
 * Generates realistic sample history ONLY when user taps "Load Sample Week"
 * or optional preview — new users start cleanly with their own onboarding data.
 */
export function createSampleHistory(baseWeightKg: number) {
  const today = getTodayKey();
  const weightLogs = [];
  for (let i = 13; i >= 0; i--) {
    const d = addDays(today, -i);
    if (i % 2 === 0 || i === 0) {
      const drift = Math.round(((i / 14) * 0.9 + (Math.sin(i) * 0.12)) * 10) / 10;
      weightLogs.push({ date: d, weightKg: Math.round((baseWeightKg + drift) * 10) / 10 });
    }
  }
  return weightLogs;
}

export async function loadState(): Promise<AppState> {
  try {
    let raw: string | null = null;
    if (Capacitor.isNativePlatform()) {
      const { value } = await Preferences.get({ key: STORAGE_KEY });
      raw = value;
      if (!raw) {
        const legacy = await Preferences.get({ key: LEGACY_STORAGE_KEY });
        raw = legacy.value;
      }
    }
    if (!raw && typeof localStorage !== 'undefined') {
      raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    }
    if (!raw) return createInitialState();

    const parsed = JSON.parse(raw) as Partial<AppState>;
    const defaults = createInitialState();
    return {
      ...defaults,
      ...parsed,
      profile: {
        ...defaults.profile,
        ...(parsed.profile ?? {}),
        medicalFlags: {
          ...defaults.profile.medicalFlags,
          ...(parsed.profile?.medicalFlags ?? {}),
        },
      },
      customTargets: {
        ...defaults.customTargets,
        ...(parsed.customTargets ?? {}),
      },
      reminders: {
        ...defaults.reminders,
        ...(parsed.reminders ?? {}),
      },
      voice: {
        ...defaults.voice,
        ...(parsed.voice ?? {}),
        categories: {
          ...defaults.voice.categories,
          ...(parsed.voice?.categories ?? {}),
        },
      },
      customFoods: Array.isArray(parsed.customFoods) ? parsed.customFoods : [],
      foodLogs: Array.isArray(parsed.foodLogs) ? parsed.foodLogs : [],
      waterLogs: Array.isArray(parsed.waterLogs) ? parsed.waterLogs : [],
      workoutLogs: Array.isArray(parsed.workoutLogs) ? parsed.workoutLogs : [],
      weightLogs: Array.isArray(parsed.weightLogs) ? parsed.weightLogs : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : defaults.tasks,
      focusSessions: Array.isArray(parsed.focusSessions) ? parsed.focusSessions : [],
      activeWorkout: parsed.activeWorkout ?? null,
    };
  } catch {
    return createInitialState();
  }
}

export async function saveState(state: AppState): Promise<void> {
  const serialized = JSON.stringify(state);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, serialized);
    }
    if (Capacitor.isNativePlatform()) {
      await Preferences.set({ key: STORAGE_KEY, value: serialized });
    }
  } catch {
    // Handle storage quota edge gracefully
  }
}

export function exportBackupJson(state: AppState): void {
  const payload = {
    app: 'NammaDay',
    exportedAt: new Date().toISOString(),
    schemaVersion: SCHEMA_VERSION,
    data: state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `nammaday-backup-${getTodayKey()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseBackupJson(jsonText: string): AppState | null {
  try {
    const parsed = JSON.parse(jsonText);
    const data = parsed?.data ?? parsed;
    if (!data || typeof data !== 'object' || !data.profile) return null;
    const defaults = createInitialState();
    return {
      ...defaults,
      ...data,
      profile: {
        ...defaults.profile,
        ...data.profile,
        medicalFlags: {
          ...defaults.profile.medicalFlags,
          ...(data.profile?.medicalFlags ?? {}),
        },
      },
      customTargets: { ...defaults.customTargets, ...(data.customTargets ?? {}) },
      reminders: { ...defaults.reminders, ...(data.reminders ?? {}) },
      voice: {
        ...defaults.voice,
        ...(data.voice ?? {}),
        categories: {
          ...defaults.voice.categories,
          ...(data.voice?.categories ?? {}),
        },
      },
      schemaVersion: SCHEMA_VERSION,
    };
  } catch {
    return null;
  }
}

export async function clearAllStorage(): Promise<void> {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
    if (Capacitor.isNativePlatform()) {
      await Preferences.remove({ key: STORAGE_KEY });
      await Preferences.remove({ key: LEGACY_STORAGE_KEY });
    }
  } catch {
    // Ignore
  }
}
