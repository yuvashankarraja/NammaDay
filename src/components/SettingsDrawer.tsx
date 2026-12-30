import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Download,
  Mic,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { useApp } from '../store/useAppStore';
import type { ActivityLevel, DietPreference, ExperienceLevel, GoalType } from '../types';
import { ACTIVITY_MULTIPLIERS } from '../utils/calculations';
import {
  buildReminderPreviewList,
  getNotificationPermissionStatus,
  requestNotificationPermission,
  sendTestNotification,
} from '../utils/notifications';
import { exportBackupJson, parseBackupJson } from '../utils/storage';
import { Badge, BottomSheet, Button, InputField, SelectField, Toggle } from './ui/Primitives';
import { VoiceCoachPanel } from './VoiceCoachPanel';

export function SettingsDrawer({
  open,
  onClose,
  initialSection = 'profile',
}: {
  open: boolean;
  onClose: () => void;
  initialSection?: 'profile' | 'reminders' | 'voice' | 'data';
}) {
  const {
    state,
    setTheme,
    updateProfile,
    updateReminders,
    syncRemindersNow,
    importState,
    resetAllData,
    showToast,
  } = useApp();

  const [section, setSection] = useState<'profile' | 'reminders' | 'voice' | 'data'>(initialSection);
  const [permInfo, setPermInfo] = useState<{
    supported: boolean;
    granted: boolean;
    native: boolean;
  }>({ supported: true, granted: false, native: false });
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setSection(initialSection);
      getNotificationPermissionStatus().then(setPermInfo);
    }
  }, [open, initialSection]);

  const previewList = buildReminderPreviewList(
    state.reminders,
    state.profile,
    state.tasks
  );

  const handleRequestPerm = async () => {
    const granted = await requestNotificationPermission();
    const status = await getNotificationPermissionStatus();
    setPermInfo(status);
    showToast(
      granted
        ? 'Notification permission granted!'
        : 'Permission denied — enable in Android App Settings.',
      granted ? 'success' : 'warning'
    );
  };

  const handleTestNotification = async () => {
    const res = await sendTestNotification();
    showToast(res.message, res.ok ? 'success' : 'warning');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseBackupJson(String(reader.result || ''));
      if (parsed) {
        importState(parsed);
        onClose();
      } else {
        showToast('Invalid backup file format.', 'warning');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Settings & Reminders"
      subtitle="100% offline-first · Private on your device"
    >
      <div className="space-y-4">
        {/* Theme + Section Tabs */}
        <div className="flex items-center justify-between rounded-2xl bg-[var(--surface-2)] p-1.5 border border-[var(--border)]">
          <div className="flex gap-1 flex-1">
              {(
              [
                { id: 'profile', label: 'Profile', icon: User },
                { id: 'reminders', label: 'Alerts', icon: Bell },
                { id: 'voice', label: 'Voice', icon: Mic },
                { id: 'data', label: 'Backup', icon: ShieldCheck },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSection(tab.id)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                    section === tab.id
                      ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setTheme(state.theme === 'dark' ? 'light' : 'dark')}
            aria-label="Toggle theme"
            className="ml-1.5 h-8 w-8 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center text-[var(--text-muted)] cursor-pointer"
          >
            {state.theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-500" />
            )}
          </button>
        </div>

        {/* PROFILE SECTION */}
        {section === 'profile' && (
          <div className="space-y-3.5">
            <InputField
              label="Name"
              value={state.profile.name}
              onChange={(e) => updateProfile({ name: e.target.value })}
            />
            <div className="grid grid-cols-3 gap-2.5">
              <InputField
                label="Age"
                type="number"
                value={state.profile.age}
                onChange={(e) => updateProfile({ age: Number(e.target.value) })}
              />
              <InputField
                label="Height (cm)"
                type="number"
                value={state.profile.heightCm}
                onChange={(e) => updateProfile({ heightCm: Number(e.target.value) })}
              />
              <InputField
                label="Target (kg)"
                type="number"
                step="0.1"
                value={state.profile.targetWeightKg}
                onChange={(e) => updateProfile({ targetWeightKg: Number(e.target.value) })}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <SelectField
                label="Goal"
                value={state.profile.goalType}
                onChange={(v) => updateProfile({ goalType: v as GoalType })}
                options={[
                  { value: 'loss', label: 'Weight Loss' },
                  { value: 'maintain', label: 'Maintenance' },
                  { value: 'gain', label: 'Weight Gain' },
                ]}
              />
              <SelectField
                label="Diet"
                value={state.profile.dietPreference}
                onChange={(v) => updateProfile({ dietPreference: v as DietPreference })}
                options={[
                  { value: 'vegetarian', label: 'Vegetarian' },
                  { value: 'eggetarian', label: 'Eggetarian' },
                  { value: 'non_vegetarian', label: 'Non-Vegetarian' },
                  { value: 'vegan', label: 'Vegan' },
                ]}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <SelectField
                label="Activity"
                value={state.profile.activityLevel}
                onChange={(v) => updateProfile({ activityLevel: v as ActivityLevel })}
                options={(Object.keys(ACTIVITY_MULTIPLIERS) as ActivityLevel[]).map((k) => ({
                  value: k,
                  label: ACTIVITY_MULTIPLIERS[k].label,
                }))}
              />
              <SelectField
                label="Experience"
                value={state.profile.experience}
                onChange={(v) => updateProfile({ experience: v as ExperienceLevel })}
                options={[
                  { value: 'beginner', label: 'Beginner' },
                  { value: 'intermediate', label: 'Intermediate' },
                  { value: 'advanced', label: 'Advanced' },
                ]}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <InputField
                label="Wake time"
                type="time"
                value={state.profile.wakeTime}
                onChange={(e) => updateProfile({ wakeTime: e.target.value })}
              />
              <InputField
                label="Sleep time"
                type="time"
                value={state.profile.sleepTime}
                onChange={(e) => updateProfile({ sleepTime: e.target.value })}
              />
            </div>

            <div className="rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] p-3.5 space-y-2.5">
              <div className="text-xs font-semibold">Health Safety Flags</div>
              {[
                { key: 'diabetes', label: 'Diabetes / blood-sugar condition' },
                { key: 'kidneyOrHeart', label: 'Kidney or heart condition' },
                { key: 'pregnantOrNursing', label: 'Pregnant or nursing' },
                { key: 'eatingDisorderHistory', label: 'History of disordered eating' },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-muted)]">{item.label}</span>
                  <Toggle
                    checked={
                      state.profile.medicalFlags[
                        item.key as keyof typeof state.profile.medicalFlags
                      ]
                    }
                    onChange={(val) =>
                      updateProfile({
                        medicalFlags: {
                          ...state.profile.medicalFlags,
                          [item.key]: val,
                        },
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* REMINDERS SECTION */}
        {section === 'reminders' && (
          <div className="space-y-3.5">
            <div className="rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold">Android Notification Status</div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    {permInfo.native ? 'Native Android LocalNotifications' : 'Browser preview mode'}
                  </div>
                </div>
                <Badge color={permInfo.granted ? 'emerald' : 'amber'}>
                  {permInfo.granted ? 'Allowed' : 'Not granted'}
                </Badge>
              </div>
              <div className="flex gap-2">
                {!permInfo.granted && (
                  <Button size="sm" onClick={handleRequestPerm}>
                    Allow Alerts
                  </Button>
                )}
                <Button size="sm" variant="secondary" onClick={handleTestNotification}>
                  Send Test
                </Button>
                <Button size="sm" variant="outline" onClick={syncRemindersNow}>
                  Sync Schedule
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between px-1 py-1">
              <span className="text-sm font-bold">Enable all reminders</span>
              <Toggle
                checked={state.reminders.masterEnabled}
                onChange={(v) => updateReminders({ masterEnabled: v })}
              />
            </div>

            {/* Water */}
            <div className="rounded-2xl border border-[var(--border)] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-sky-400">Water Reminders</span>
                <Toggle
                  checked={state.reminders.waterEnabled}
                  onChange={(v) => updateReminders({ waterEnabled: v })}
                />
              </div>
              {state.reminders.waterEnabled && (
                <div className="grid grid-cols-3 gap-2">
                  <InputField
                    label="Every (min)"
                    type="number"
                    min={45}
                    max={300}
                    step={15}
                    value={state.reminders.waterIntervalMin}
                    onChange={(e) =>
                      updateReminders({ waterIntervalMin: Number(e.target.value) })
                    }
                  />
                  <InputField
                    label="Start"
                    type="time"
                    value={state.reminders.waterStartTime}
                    onChange={(e) => updateReminders({ waterStartTime: e.target.value })}
                  />
                  <InputField
                    label="End"
                    type="time"
                    value={state.reminders.waterEndTime}
                    onChange={(e) => updateReminders({ waterEndTime: e.target.value })}
                  />
                </div>
              )}
            </div>

            {/* Meals */}
            <div className="rounded-2xl border border-[var(--border)] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-400">Meal Reminders</span>
                <Toggle
                  checked={state.reminders.mealsEnabled}
                  onChange={(v) => updateReminders({ mealsEnabled: v })}
                />
              </div>
              {state.reminders.mealsEnabled && (
                <div className="grid grid-cols-2 gap-2">
                  <InputField
                    label="Breakfast"
                    type="time"
                    value={state.reminders.breakfastTime}
                    onChange={(e) => updateReminders({ breakfastTime: e.target.value })}
                  />
                  <InputField
                    label="Lunch"
                    type="time"
                    value={state.reminders.lunchTime}
                    onChange={(e) => updateReminders({ lunchTime: e.target.value })}
                  />
                  <InputField
                    label="Snack"
                    type="time"
                    value={state.reminders.snackTime}
                    onChange={(e) => updateReminders({ snackTime: e.target.value })}
                  />
                  <InputField
                    label="Dinner"
                    type="time"
                    value={state.reminders.dinnerTime}
                    onChange={(e) => updateReminders({ dinnerTime: e.target.value })}
                  />
                </div>
              )}
            </div>

            {/* Workout & Sleep & Tasks */}
            <div className="rounded-2xl border border-[var(--border)] p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold">Workout Reminder</div>
                  <div className="text-[11px] text-[var(--text-subtle)]">
                    Selected gym days at {state.reminders.workoutTime}
                  </div>
                </div>
                <Toggle
                  checked={state.reminders.workoutEnabled}
                  onChange={(v) => updateReminders({ workoutEnabled: v })}
                />
              </div>
              {state.reminders.workoutEnabled && (
                <InputField
                  label="Workout time"
                  type="time"
                  value={state.reminders.workoutTime}
                  onChange={(e) => updateReminders({ workoutTime: e.target.value })}
                />
              )}

              <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
                <div>
                  <div className="text-xs font-bold">Sleep Wind-Down</div>
                  <div className="text-[11px] text-[var(--text-subtle)]">
                    {state.reminders.sleepReminderMinutesBefore} min before bedtime ({state.profile.sleepTime})
                  </div>
                </div>
                <Toggle
                  checked={state.reminders.sleepEnabled}
                  onChange={(v) => updateReminders({ sleepEnabled: v })}
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
                <div>
                  <div className="text-xs font-bold">Task & Habit Alerts</div>
                  <div className="text-[11px] text-[var(--text-subtle)]">
                    Uses individual task times from Focus tab
                  </div>
                </div>
                <Toggle
                  checked={state.reminders.tasksEnabled}
                  onChange={(v) => updateReminders({ tasksEnabled: v })}
                />
              </div>
            </div>

            <div className="text-[11px] text-[var(--text-subtle)] px-1">
              {previewList.length} notification slots ready. Tap <strong>Sync Schedule</strong> after editing to update Android AlarmManager/LocalNotifications.
            </div>
          </div>
        )}

        {/* VOICE COACH SECTION */}
        {section === 'voice' && <VoiceCoachPanel />}

        {/* BACKUP / DATA SECTION */}
        {section === 'data' && (
          <div className="space-y-3.5">
            <div className="rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Privacy & Local Storage
              </div>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                NammaDay stores all profile data, food logs, workouts, water entries, and tasks directly on your device using Capacitor Preferences / localStorage. Nothing is uploaded to any server.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Button
                variant="secondary"
                onClick={() => {
                  exportBackupJson(state);
                  showToast('Backup JSON downloaded!');
                }}
              >
                <Download className="h-4 w-4" /> Export JSON
              </Button>
              <Button variant="secondary" onClick={() => fileRef.current?.click()}>
                <Upload className="h-4 w-4" /> Import JSON
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>

            <div className="rounded-2xl border border-amber-500/20 bg-amber-500/8 p-3.5 text-[11px] text-[var(--text-muted)] leading-relaxed">
              <strong className="text-amber-400 block mb-1">Medical Disclaimer</strong>
              Calorie, macronutrient, fibre, and hydration targets are general educational estimates — never medical prescriptions. Consult a qualified doctor or registered dietitian if you are pregnant, under 18, recovering from an eating disorder, or managing conditions such as diabetes, kidney disease, or heart disease.
            </div>

            {!confirmReset ? (
              <Button
                variant="danger"
                className="w-full"
                onClick={() => setConfirmReset(true)}
              >
                <Trash2 className="h-4 w-4" /> Reset All Local Data
              </Button>
            ) : (
              <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3.5 space-y-2.5">
                <p className="text-xs text-rose-300 font-medium">
                  This permanently deletes all logs and resets onboarding. Export a backup first if needed.
                </p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    className="flex-1"
                    onClick={() => setConfirmReset(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    className="flex-1"
                    onClick={async () => {
                      await resetAllData();
                      setConfirmReset(false);
                      onClose();
                    }}
                  >
                    Confirm Reset
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
