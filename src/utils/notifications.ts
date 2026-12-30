import { Capacitor } from '@capacitor/core';
import {
  LocalNotifications,
  type LocalNotificationSchema,
} from '@capacitor/local-notifications';
import type { DayOfWeek, ProductivityItem, ReminderSettings, UserProfile, VoiceCategory } from '../types';
import { minutesToTime24, parseTimeToMinutes } from './date';
import { getCoachTemplates } from './voiceCoach';

const CHANNEL_ID = 'nammaday_reminders';

// Capacitor Android weekday: 1 = Sunday, 2 = Monday ... 7 = Saturday
const DOW_TO_CAP_WEEKDAY: Record<DayOfWeek, number> = {
  sun: 1,
  mon: 2,
  tue: 3,
  wed: 4,
  thu: 5,
  fri: 6,
  sat: 7,
};

function splitTime(time24: string): { hour: number; minute: number } {
  const [h, m] = time24.split(':').map(Number);
  return {
    hour: Math.max(0, Math.min(23, h || 0)),
    minute: Math.max(0, Math.min(59, m || 0)),
  };
}

export interface NotificationStatusResult {
  supported: boolean;
  granted: boolean;
  native: boolean;
  scheduledCount: number;
  message: string;
}

export async function getNotificationPermissionStatus(): Promise<{
  supported: boolean;
  granted: boolean;
  native: boolean;
}> {
  const native = Capacitor.isNativePlatform();
  if (native) {
    try {
      const res = await LocalNotifications.checkPermissions();
      return { supported: true, granted: res.display === 'granted', native: true };
    } catch {
      return { supported: false, granted: false, native: true };
    }
  }
  if (typeof window !== 'undefined' && 'Notification' in window) {
    return {
      supported: true,
      granted: Notification.permission === 'granted',
      native: false,
    };
  }
  return { supported: false, granted: false, native: false };
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await LocalNotifications.requestPermissions();
      if (res.display === 'granted') {
        await ensureAndroidChannel();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }
  if (typeof window !== 'undefined' && 'Notification' in window) {
    const perm = await Notification.requestPermission();
    return perm === 'granted';
  }
  return false;
}

async function ensureAndroidChannel(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: 'NammaDay Reminders',
      description: 'Hydration, meal, workout, sleep, and task reminders',
      importance: 4,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: '#10B981',
    });
  } catch {
    // Channel may already exist or API < 26
  }
}

export function buildReminderPreviewList(
  reminders: ReminderSettings,
  profile: UserProfile,
  tasks: ProductivityItem[]
): { id: number; title: string; body: string; timeLabel: string; category: string }[] {
  if (!reminders.masterEnabled) return [];
  const items: { id: number; title: string; body: string; timeLabel: string; category: string }[] = [];
  let nextId = 1001;

  if (reminders.waterEnabled) {
    const start = parseTimeToMinutes(reminders.waterStartTime);
    const end = parseTimeToMinutes(reminders.waterEndTime);
    const step = Math.max(45, reminders.waterIntervalMin || 120);
    if (end > start) {
      for (let m = start; m <= end && items.length < 14; m += step) {
        items.push({
          id: nextId++,
          title: 'Hydration Pulse',
          body: 'Take a quick 250 ml sip of water to stay on target.',
          timeLabel: minutesToTime24(m),
          category: 'Water',
        });
      }
    }
  }

  if (reminders.mealsEnabled) {
    const mealDefs = [
      { label: 'Breakfast', time: reminders.breakfastTime, body: 'Fuel up with protein & fibre to start strong.' },
      { label: 'Lunch', time: reminders.lunchTime, body: 'Log your lunch and check your remaining macros.' },
      { label: 'Evening Snack', time: reminders.snackTime, body: 'Quick protein/fruit snack to keep energy steady.' },
      { label: 'Dinner', time: reminders.dinnerTime, body: 'Wrap up your nutrition goal with a balanced dinner.' },
    ];
    for (const meal of mealDefs) {
      items.push({
        id: nextId++,
        title: `${meal.label} Reminder`,
        body: meal.body,
        timeLabel: meal.time,
        category: 'Meal',
      });
    }
  }

  if (reminders.workoutEnabled) {
    items.push({
      id: nextId++,
      title: 'Workout Session',
      body: `Scheduled on ${profile.gymDays.map((d) => d.toUpperCase()).join(', ') || 'your gym days'}.`,
      timeLabel: reminders.workoutTime,
      category: 'Workout',
    });
  }

  if (reminders.sleepEnabled) {
    const sleepMin = parseTimeToMinutes(profile.sleepTime) - (reminders.sleepReminderMinutesBefore || 30);
    items.push({
      id: nextId++,
      title: 'Wind-Down & Sleep',
      body: 'Dim screens, sip lightly, and prepare for quality recovery sleep.',
      timeLabel: minutesToTime24(sleepMin),
      category: 'Sleep',
    });
  }

  if (reminders.tasksEnabled) {
    for (const t of tasks.filter((x) => x.reminderEnabled && x.dueTime).slice(0, 10)) {
      items.push({
        id: nextId++,
        title: t.title,
        body: `Scheduled ${t.category} reminder.`,
        timeLabel: t.dueTime!,
        category: 'Task',
      });
    }
  }

  return items;
}

export async function syncAllReminders(
  reminders: ReminderSettings,
  profile: UserProfile,
  tasks: ProductivityItem[]
): Promise<NotificationStatusResult> {
  const native = Capacitor.isNativePlatform();
  const preview = buildReminderPreviewList(reminders, profile, tasks);

  if (!native) {
    const perm = await getNotificationPermissionStatus();
    return {
      supported: perm.supported,
      granted: perm.granted,
      native: false,
      scheduledCount: reminders.masterEnabled ? preview.length : 0,
      message: perm.granted
        ? `Schedule saved (${preview.length} reminders). On Android APK, these run reliably even after closing the app.`
        : 'Saved locally. Enable notifications in browser or on Android APK to receive alerts.',
    };
  }

  try {
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') {
      return {
        supported: true,
        granted: false,
        native: true,
        scheduledCount: 0,
        message: 'Notification permission not granted yet. Tap "Allow Notifications" to enable.',
      };
    }

    await ensureAndroidChannel();

    // Clear existing scheduled notifications managed by NammaDay
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({
        notifications: pending.notifications.map((n) => ({ id: n.id })),
      });
    }

    if (!reminders.masterEnabled) {
      return {
        supported: true,
        granted: true,
        native: true,
        scheduledCount: 0,
        message: 'All reminders paused.',
      };
    }

    const notifications: LocalNotificationSchema[] = [];
    let idCounter = 2000;

    // Water repeating daily slots (rotated friendly personalized phrases)
    if (reminders.waterEnabled) {
      const waterLines = getCoachTemplates('water', profile.name);
      const start = parseTimeToMinutes(reminders.waterStartTime);
      const end = parseTimeToMinutes(reminders.waterEndTime);
      const step = Math.max(45, reminders.waterIntervalMin || 120);
      if (end > start) {
        let slotIdx = 0;
        for (let m = start; m <= end && notifications.length < 16; m += step) {
          const { hour, minute } = splitTime(minutesToTime24(m));
          const phrase = waterLines[slotIdx % waterLines.length];
          slotIdx++;
          notifications.push({
            id: idCounter++,
            title: 'Hydration Pulse',
            body: phrase,
            channelId: CHANNEL_ID,
            extra: { voiceCategory: 'water', spokenText: phrase },
            schedule: { on: { hour, minute }, allowWhileIdle: true },
          });
        }
      }
    }

    // Meal reminders (varied friendly coach copy)
    if (reminders.mealsEnabled) {
      const mealLines = getCoachTemplates('meal', profile.name);
      const mealDefs = [
        { title: 'Breakfast Reminder', time: reminders.breakfastTime, body: mealLines[0] },
        { title: 'Lunch Reminder', time: reminders.lunchTime, body: mealLines[1 % mealLines.length] },
        { title: 'Evening Snack', time: reminders.snackTime, body: mealLines[2 % mealLines.length] },
        { title: 'Dinner Reminder', time: reminders.dinnerTime, body: mealLines[3 % mealLines.length] },
      ];
      for (const meal of mealDefs) {
        const { hour, minute } = splitTime(meal.time);
        notifications.push({
          id: idCounter++,
          title: meal.title,
          body: meal.body,
          channelId: CHANNEL_ID,
          extra: { voiceCategory: 'meal', spokenText: meal.body },
          schedule: { on: { hour, minute }, allowWhileIdle: true },
        });
      }
    }

    // Workout reminders on selected gym days
    if (reminders.workoutEnabled && profile.gymDays.length > 0) {
      const workoutLines = getCoachTemplates('workout', profile.name);
      const { hour, minute } = splitTime(reminders.workoutTime);
      profile.gymDays.forEach((day, idx) => {
        const body = workoutLines[idx % workoutLines.length];
        notifications.push({
          id: idCounter++,
          title: 'Time to Train',
          body,
          channelId: CHANNEL_ID,
          extra: { voiceCategory: 'workout', spokenText: body },
          schedule: {
            on: { weekday: DOW_TO_CAP_WEEKDAY[day], hour, minute },
            allowWhileIdle: true,
          },
        });
      });
    }

    // Sleep wind-down reminder
    if (reminders.sleepEnabled) {
      const sleepLines = getCoachTemplates('sleep', profile.name);
      const windDownMin =
        parseTimeToMinutes(profile.sleepTime) - (reminders.sleepReminderMinutesBefore || 30);
      const { hour, minute } = splitTime(minutesToTime24(windDownMin));
      notifications.push({
        id: idCounter++,
        title: 'Sleep Wind-Down',
        body: sleepLines[0],
        channelId: CHANNEL_ID,
        extra: { voiceCategory: 'sleep', spokenText: sleepLines[0] },
        schedule: { on: { hour, minute }, allowWhileIdle: true },
      });
    }

    // Task reminders
    if (reminders.tasksEnabled) {
      const focusLines = getCoachTemplates('focus', profile.name);
      const activeTasks = tasks.filter((x) => x.reminderEnabled && x.dueTime).slice(0, 12);
      activeTasks.forEach((t, idx) => {
        const { hour, minute } = splitTime(t.dueTime!);
        const body = focusLines[idx % focusLines.length];
        notifications.push({
          id: idCounter++,
          title: t.title,
          body,
          channelId: CHANNEL_ID,
          extra: { voiceCategory: 'focus', spokenText: `${body} Your task is ${t.title}.` },
          schedule: { on: { hour, minute }, allowWhileIdle: true },
        });
      });
    }

    if (notifications.length > 0) {
      await LocalNotifications.schedule({ notifications });
    }

    return {
      supported: true,
      granted: true,
      native: true,
      scheduledCount: notifications.length,
      message: `${notifications.length} Android local notification${notifications.length === 1 ? '' : 's'} scheduled (works offline & after closing the app).`,
    };
  } catch (err) {
    return {
      supported: true,
      granted: false,
      native: true,
      scheduledCount: 0,
      message: `Could not schedule notifications: ${err instanceof Error ? err.message : 'Unknown error'}`,
    };
  }
}

export async function sendTestNotification(): Promise<{ ok: boolean; message: string }> {
  if (Capacitor.isNativePlatform()) {
    try {
      const granted = await requestNotificationPermission();
      if (!granted) return { ok: false, message: 'Permission denied on device.' };
      await ensureAndroidChannel();
      await LocalNotifications.schedule({
        notifications: [
          {
            id: 9999,
            title: 'NammaDay Test Alert',
            body: 'Notifications are configured! Your reminders will fire even when closed.',
            channelId: CHANNEL_ID,
            schedule: { at: new Date(Date.now() + 2000), allowWhileIdle: true },
          },
        ],
      });
      return { ok: true, message: 'Test notification scheduled for 2 seconds from now.' };
    } catch {
      return { ok: false, message: 'Failed to schedule native test alert.' };
    }
  }
  if (typeof window !== 'undefined' && 'Notification' in window) {
    if (Notification.permission !== 'granted') {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        return { ok: false, message: 'Browser notification permission not granted.' };
      }
    }
    try {
      new Notification('NammaDay Test Alert', {
        body: 'Local reminders are ready. On Android APK, alerts persist after closing the app.',
        icon: '/favicon.svg',
      });
      return { ok: true, message: 'Test notification sent!' };
    } catch {
      return { ok: false, message: 'Browser blocked notification popup.' };
    }
  }
  return { ok: false, message: 'Notifications are not supported in this browser environment.' };
}

export async function registerNotificationVoiceListener(
  onTrigger: (category: VoiceCategory, spokenText?: string) => void
): Promise<() => void> {
  if (!Capacitor.isNativePlatform()) return () => {};
  try {
    const received = await LocalNotifications.addListener(
      'localNotificationReceived',
      (notif) => {
        const cat = (notif.extra?.voiceCategory as VoiceCategory | undefined) ?? 'greeting';
        const spokenText = notif.extra?.spokenText as string | undefined;
        onTrigger(cat, spokenText);
      }
    );
    const action = await LocalNotifications.addListener(
      'localNotificationActionPerformed',
      (evt) => {
        const cat =
          (evt.notification.extra?.voiceCategory as VoiceCategory | undefined) ?? 'greeting';
        const spokenText = evt.notification.extra?.spokenText as string | undefined;
        onTrigger(cat, spokenText);
      }
    );
    return () => {
      received.remove();
      action.remove();
    };
  } catch {
    return () => {};
  }
}
