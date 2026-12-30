import { useState } from 'react';
import {
  BarChart3,
  Bell,
  CheckSquare,
  Dumbbell,
  Home,
  Mic,
  Moon,
  Settings,
  Sun,
  Utensils,
} from 'lucide-react';
import { AppProvider, useApp } from './store/useAppStore';
import type { TabId } from './types';
import { Onboarding } from './components/Onboarding';
import { TodayDashboard } from './components/TodayDashboard';
import { FuelModule } from './components/FuelModule';
import { TrainModule } from './components/TrainModule';
import { FocusModule } from './components/FocusModule';
import { InsightsModule } from './components/InsightsModule';
import { HydrationSheet } from './components/HydrationSheet';
import { SettingsDrawer } from './components/SettingsDrawer';
import { NammaDayLogo, NammaDayWordmark } from './components/ui/Logo';

const NAV_ITEMS: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: 'today', label: 'Today', icon: Home },
  { id: 'fuel', label: 'Fuel', icon: Utensils },
  { id: 'train', label: 'Train', icon: Dumbbell },
  { id: 'focus', label: 'Focus', icon: CheckSquare },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
];

function AppShell() {
  const { state, ready, setTheme, completeOnboarding, toast } = useApp();
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [hydrationOpen, setHydrationOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsSection, setSettingsSection] = useState<'profile' | 'reminders' | 'voice' | 'data'>('profile');

  const openSettings = (section: 'profile' | 'reminders' | 'voice' | 'data' = 'profile') => {
    setSettingsSection(section);
    setSettingsOpen(true);
  };

  if (!ready) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center">
        <div className="flex items-center gap-3">
          <NammaDayLogo size={40} className="animate-pulse" />
          <NammaDayWordmark size="lg" />
        </div>
      </div>
    );
  }

  if (!state.profile.onboardingComplete) {
    return (
      <>
        <Onboarding
          initialProfile={state.profile}
          onComplete={completeOnboarding}
        />
        {toast && (
          <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[100] px-4 py-2.5 rounded-2xl bg-[var(--surface)] border border-emerald-500/35 shadow-xl text-xs font-semibold animate-pop-in">
            {toast.text}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-[var(--nav-bg)] border-b border-[var(--border)] safe-top">
        <div className="w-full max-w-[600px] mx-auto px-4 h-13 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <NammaDayLogo size={32} />
            <NammaDayWordmark size="sm" />
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => openSettings('voice')}
              aria-label="AI Voice Coach"
              title="AI Voice Coach"
              className={`h-9 w-9 rounded-xl flex items-center justify-center bg-[var(--surface-2)] cursor-pointer ${
                state.voice.enabled ? 'text-emerald-400' : 'text-[var(--text-subtle)]'
              }`}
            >
              <Mic className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => openSettings('reminders')}
              aria-label="Reminders"
              className="h-9 w-9 rounded-xl flex items-center justify-center bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <Bell className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setTheme(state.theme === 'dark' ? 'light' : 'dark')}
              aria-label="Switch theme"
              className="h-9 w-9 rounded-xl flex items-center justify-center bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              {state.theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-500" />
              )}
            </button>
            <button
              type="button"
              onClick={() => openSettings('profile')}
              aria-label="Settings"
              className="h-9 w-9 rounded-xl flex items-center justify-center bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main className="flex-1 w-full max-w-[600px] mx-auto px-4 pt-3 pb-24">
        {activeTab === 'today' && (
          <TodayDashboard
            onNavigate={setActiveTab}
            onOpenHydration={() => setHydrationOpen(true)}
          />
        )}
        {activeTab === 'fuel' && <FuelModule />}
        {activeTab === 'train' && <TrainModule />}
        {activeTab === 'focus' && <FocusModule />}
        {activeTab === 'insights' && (
          <InsightsModule onOpenSettings={() => openSettings('profile')} />
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 backdrop-blur-xl bg-[var(--nav-bg)] border-t border-[var(--border)] safe-bottom">
        <div className="w-full max-w-[600px] mx-auto px-2 h-16 grid grid-cols-5 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className="flex flex-col items-center justify-center gap-1 h-full relative cursor-pointer"
              >
                {active && (
                  <span className="absolute top-0 h-[3px] w-7 rounded-b-full bg-emerald-400" />
                )}
                <Icon
                  className={`h-5 w-5 transition-colors ${
                    active ? 'text-emerald-400' : 'text-[var(--text-subtle)]'
                  }`}
                />
                <span
                  className={`text-[10px] font-semibold transition-colors ${
                    active ? 'text-[var(--text)]' : 'text-[var(--text-subtle)]'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Overlays */}
      <HydrationSheet
        open={hydrationOpen}
        onClose={() => setHydrationOpen(false)}
        onOpenReminders={() => openSettings('reminders')}
      />
      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        initialSection={settingsSection}
      />

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-[120] px-4 py-2.5 rounded-2xl border shadow-2xl text-xs font-semibold max-w-[90vw] text-center animate-pop-in backdrop-blur-md ${
            toast.tone === 'warning'
              ? 'bg-amber-950/90 border-amber-500/40 text-amber-200'
              : toast.tone === 'info'
              ? 'bg-[var(--surface)]/95 border-sky-500/40 text-sky-400'
              : 'bg-[var(--surface)]/95 border-emerald-500/40 text-emerald-400'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

export default App;
