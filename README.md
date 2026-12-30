# NammaDay

A lightweight, offline-first, Android-first personal health, nutrition, workout, and productivity app built with **React + TypeScript + Vite + Tailwind CSS + Capacitor Android**.

Zero backend servers. Zero subscriptions. Zero cloud lock-in. All personal health data stays privately on your device.

## Key Features

1. **Guided Personal Onboarding** — Collects name, age, biological sex (for BMR formula), height, current & target weight, activity level, diet preference, workout experience, gym schedule, wake/sleep times, and optional health-safety flags.
2. **Smart Nutrition Calculator & Indian Food Logger** — Uses Mifflin-St Jeor BMR + standard activity multipliers + ~14 g/1,000 kcal fibre guidance. Includes 40+ authentic offline Indian & everyday foods (idli, dosa, pesarattu, sambar, rice, chapati, poha, eggs, chicken, fish, milk, curd, paneer, dal, rajma, chole, soya chunks, fruits, nuts, whey) plus custom foods and editable targets.
3. **Hydration Tracker** — Calculates personalized daily baseline (~33 ml/kg + activity bonus), supports custom targets, quick-add buttons (100 / 250 / 500 ml), undo, daily log, and Android local notifications.
4. **Gym & Fitness** — Auto-selects Beginner Full Body, Intermediate Upper/Lower, or Advanced Push/Pull/Legs splits. Active workout logger with sets, reps, weights, live rest timer with audio chime & vibration, recovery days, session history, and body-weight logging.
5. **Daily Productivity & Focus** — Tasks, study sessions, coding goals, gym/meal reminders, habits, recurring schedules (`daily`, `weekdays`, `weekends`), nested checklists, streak tracking, completion %, and a built-in Pomodoro timer that logs focus minutes.
6. **Smart Dashboard** — Unified daily completion score ring, calories/macros/fibre bars, quick water logging, workout status pill, pending task toggles, and active streak.
7. **Real Android Local Notifications** — Powered by `@capacitor/local-notifications`. Supports customizable schedules for water, breakfast/lunch/snack/dinner, gym days, sleep wind-down, and individual tasks, with permission checks and test alert. Works offline and after closing the app.
8. **Progress & Insights** — Interactive weight trend graph (SVG, 0 KB chart library), 7-day nutrition & hydration bar charts, 14-day workout consistency strip, productivity stats, and one-tap goal phase switching.
9. **Backup & Privacy** — Local persistence via `@capacitor/preferences` (Android) + `localStorage` fallback. Export/import full JSON backups anytime.

## Safety & Estimates Notice

Calorie, macronutrient, fibre, and hydration targets are general educational estimates — **never medical prescriptions**. All targets are manually adjustable. Built-in safety warnings appear for users under 18, low calorie floors, diabetes, kidney/heart conditions, pregnancy/nursing, or history of disordered eating.

## Tech Stack (Minimal Dependencies for Small APK)

- React 19 + TypeScript + Vite 6
- Tailwind CSS v4
- `lucide-react` (tree-shaken icons)
- `@capacitor/core`, `@capacitor/android`, `@capacitor/local-notifications`, `@capacitor/preferences`
- Custom inline SVG charts & Web Audio chime (zero heavy chart or audio bundles)

## Local Development

```bash
npm install
npm run dev
```

## Build & Install Android APK

### Prerequisites
- **Node.js 20+**
- **JDK 17 or 21**
- **Android Studio** (with Android SDK Platform 34/35 + Build Tools + Command-line Tools)

### 1. Build web bundle & sync Android project
```bash
npm run build
npx cap sync android
```

### 2. Android Permissions (configured in `android/app/src/main/AndroidManifest.xml`)
For reliable reminders on Android 12–15+, ensure these permissions are present inside `<manifest>`:
```xml
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
<uses-permission android:name="android.permission.VIBRATE" />
```

### 3. Build APK via Android Studio
```bash
npx cap open android
```
Then in Android Studio:
- **Debug APK**: `Build → Build Bundle(s) / APK(s) → Build APK(s)`
- **Optimized Release APK**: `Build → Generate Signed Bundle / APK → APK` (create or select your keystore)

### 4. Build APK via Command Line
```bash
cd android
# Windows PowerShell
.\gradlew.bat assembleDebug

# macOS / Linux
./gradlew assembleDebug
```
Output APK path:
`android/app/build/outputs/apk/debug/app-debug.apk`

Install onto a connected Android phone (USB Debugging enabled):
```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

### 5. APK Size Optimization
In `android/app/build.gradle`, enable shrinking for release builds:
```gradle
buildTypes {
    release {
        minifyEnabled true
        shrinkResources true
        proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
    }
}
```
With R8 shrinking and our ultra-lean Vite bundle (no heavy chart/SQLite binaries or bundled fonts), the release APK typically stays around **~3.5–5 MB**.
