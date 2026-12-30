import { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Mic,
  Play,
  RefreshCw,
  ShieldCheck,
  Square,
  Volume2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { useApp } from '../store/useAppStore';
import type { VoiceAccent, VoiceCategory, VoiceGender, VoiceProviderMode } from '../types';
import {
  loadAvailableVoices,
  openAndroidVoiceInstall,
  pickBestVoices,
  rankVoices,
  stopCoachVoice,
  type RankedVoice,
  type UnifiedVoice,
} from '../utils/voiceCoach';
import { Badge, Button, InputField, Toggle } from './ui/Primitives';

const PREVIEW_CATEGORIES: { id: VoiceCategory; label: string }[] = [
  { id: 'water', label: 'Water' },
  { id: 'meal', label: 'Protein' },
  { id: 'workout', label: 'Gym' },
  { id: 'focus', label: 'Study' },
  { id: 'sleep', label: 'Sleep' },
];

export function VoiceCoachPanel() {
  const { state, updateVoiceSettings, speakCoach, showToast } = useApp();
  const voice = state.voice;
  const userName = state.profile.name?.trim() || 'Yuva';

  const [rawVoices, setRawVoices] = useState<UnifiedVoice[]>([]);
  const [previewCat, setPreviewCat] = useState<VoiceCategory>('water');
  const [speaking, setSpeaking] = useState(false);
  const [lastSpoken, setLastSpoken] = useState<{ text: string; engine: string } | null>(null);
  const [online, setOnline] = useState(
    typeof navigator === 'undefined' ? true : navigator.onLine
  );

  const refreshVoices = async () => {
    const list = await loadAvailableVoices(1800);
    setRawVoices(list);
  };

  useEffect(() => {
    refreshVoices();
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      stopCoachVoice();
    };
  }, []);

  const rankedVoices = useMemo(
    () => rankVoices(rawVoices, { gender: voice.gender, accent: voice.accent }),
    [rawVoices, voice.gender, voice.accent]
  );

  const { primary, fallback } = useMemo(
    () => pickBestVoices(rankedVoices, voice),
    [rankedVoices, voice]
  );

  const offlineVoices = useMemo(
    () => rankedVoices.filter((v) => v.isOffline),
    [rankedVoices]
  );

  const handlePreview = async () => {
    if (speaking) {
      stopCoachVoice();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    const res = await speakCoach(previewCat, { bypassCategoryCheck: true });
    setSpeaking(false);
    if (res.text) {
      setLastSpoken({
        text: res.text,
        engine: res.voiceName || res.engineUsed,
      });
    }
    if (!res.ok) {
      showToast(res.message, 'warning');
    } else if (res.usedFallback) {
      showToast(res.message, 'info');
    }
  };

  const formatOptionLabel = (v: RankedVoice) => {
    const tags = [
      v.isIndianEnglish ? 'IN' : v.lang,
      v.isNeural ? 'Neural' : '',
      v.isOffline ? 'Offline' : 'Online',
      v.genderGuess !== 'unknown' ? v.genderGuess : '',
    ]
      .filter(Boolean)
      .join(' · ');
    return `${v.cleanLabel} [${tags}]`;
  };

  return (
    <div className="space-y-3.5">
      {/* Master Header Card */}
      <div className="rounded-2xl bg-gradient-to-br from-emerald-500/12 via-[var(--surface-2)] to-sky-500/10 border border-emerald-500/25 p-3.5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-emerald-500/20 flex items-center justify-center shrink-0">
              <Mic className="h-4.5 w-4.5 text-emerald-400" />
            </div>
            <div>
              <div className="text-sm font-bold leading-tight">
                AI Voice Coach for {userName}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                Friendly, non-repetitive coach prompts with offline fallback
              </div>
            </div>
          </div>
          <Toggle
            checked={voice.enabled}
            onChange={(v) => updateVoiceSettings({ enabled: v })}
            label="Enable AI voice coach"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Badge color={online ? 'emerald' : 'amber'}>
            {online ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {online ? 'Online' : 'Offline mode'}
          </Badge>
          {primary && (
            <Badge color={primary.isNeural ? 'indigo' : 'slate'}>
              {primary.isNeural ? 'Neural' : 'System'} · {primary.cleanLabel}
            </Badge>
          )}
          {fallback && (
            <Badge color="sky">
              Fallback: {fallback.isOffline ? 'Offline' : 'Local'}
            </Badge>
          )}
        </div>
      </div>

      {/* Live Voice Preview Card */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold flex items-center gap-1.5">
            <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
            Preview Coach Voice
          </span>
          <button
            type="button"
            onClick={refreshVoices}
            className="text-[11px] text-[var(--text-subtle)] hover:text-[var(--text)] inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" /> Refresh voices
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {PREVIEW_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setPreviewCat(c.id)}
              className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold border whitespace-nowrap cursor-pointer ${
                previewCat === c.id
                  ? 'bg-emerald-500/18 border-emerald-500/45 text-emerald-400'
                  : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <Button
          onClick={handlePreview}
          variant={speaking ? 'danger' : 'primary'}
          className="w-full"
        >
          {speaking ? (
            <>
              <Square className="h-3.5 w-3.5 fill-current" /> Stop Preview
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" /> Hear {userName}’s {previewCat} prompt
            </>
          )}
        </Button>

        {lastSpoken && (
          <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-2.5 text-[11px] space-y-1">
            <div className="text-[var(--text)] leading-snug italic">
              “{lastSpoken.text}”
            </div>
            <div className="text-[var(--text-subtle)]">
              Voice used: {lastSpoken.engine}
            </div>
          </div>
        )}
      </div>

      {/* Accent & Gender */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-[var(--text-muted)]">Voice gender</span>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'female', label: 'Female' },
                { id: 'male', label: 'Male' },
              ] as { id: VoiceGender; label: string }[]
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => updateVoiceSettings({ gender: g.id, selectedVoiceURI: '' })}
                className={`min-h-[40px] rounded-xl text-xs font-semibold border cursor-pointer ${
                  voice.gender === g.id
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-400'
                    : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-muted)]'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-medium text-[var(--text-muted)]">Accent</span>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'en-IN', label: 'Indian EN' },
                { id: 'any-en', label: 'Global EN' },
              ] as { id: VoiceAccent; label: string }[]
            ).map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => updateVoiceSettings({ accent: a.id, selectedVoiceURI: '' })}
                className={`min-h-[40px] rounded-xl text-xs font-semibold border cursor-pointer ${
                  voice.accent === a.id
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-400'
                    : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-muted)]'
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Primary & Fallback Voice Pickers */}
      <div className="space-y-3">
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[var(--text-muted)]">
            Preferred voice ({rankedVoices.length} available on device)
          </span>
          <select
            value={voice.selectedVoiceURI}
            onChange={(e) => updateVoiceSettings({ selectedVoiceURI: e.target.value })}
            className="w-full min-h-[42px] rounded-xl bg-[var(--surface-2)] border border-[var(--border)] px-3 text-xs text-[var(--text)]"
          >
            <option value="">
              Auto-best ({primary ? `${primary.cleanLabel}${primary.isIndianEnglish ? ' · IN' : ''}` : 'System default'})
            </option>
            {rankedVoices.map((v) => (
              <option key={v.uri} value={v.uri}>
                {formatOptionLabel(v)}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[var(--text-muted)]">
            Offline fallback voice
          </span>
          <select
            value={voice.fallbackVoiceURI}
            onChange={(e) => updateVoiceSettings({ fallbackVoiceURI: e.target.value })}
            className="w-full min-h-[42px] rounded-xl bg-[var(--surface-2)] border border-[var(--border)] px-3 text-xs text-[var(--text)]"
          >
            <option value="">
              Auto-best offline ({fallback ? fallback.cleanLabel : 'Default'})
            </option>
            {(offlineVoices.length > 0 ? offlineVoices : rankedVoices).map((v) => (
              <option key={v.uri} value={v.uri}>
                {formatOptionLabel(v)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Speech Speed & Tone */}
      <div className="rounded-2xl border border-[var(--border)] p-3.5 space-y-3">
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="font-medium text-[var(--text-muted)]">Speech speed</span>
            <span className="font-bold text-emerald-400 tabular-nums">
              {voice.rate.toFixed(2)}×
            </span>
          </div>
          <input
            type="range"
            min="0.80"
            max="1.20"
            step="0.02"
            value={voice.rate}
            onChange={(e) => updateVoiceSettings({ rate: Number(e.target.value) })}
            className="w-full accent-emerald-500"
          />
          <div className="flex justify-between text-[10px] text-[var(--text-subtle)]">
            <span>Calm (0.80×)</span>
            <span>Natural (0.96×)</span>
            <span>Energetic (1.20×)</span>
          </div>
        </div>

        <div className="space-y-1.5 pt-1 border-t border-[var(--border)]">
          <div className="flex justify-between text-xs">
            <span className="font-medium text-[var(--text-muted)]">Voice warmth / pitch</span>
            <span className="font-bold tabular-nums">{voice.pitch.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="0.88"
            max="1.12"
            step="0.02"
            value={voice.pitch}
            onChange={(e) => updateVoiceSettings({ pitch: Number(e.target.value) })}
            className="w-full accent-emerald-500"
          />
        </div>
      </div>

      {/* Individual Category Controls */}
      <div className="rounded-2xl border border-[var(--border)] p-3.5 space-y-2.5">
        <div className="text-xs font-bold">Voice Announcement Controls</div>
        {[
          { key: 'water', label: 'Water & hydration prompts' },
          { key: 'meal', label: 'Meals & protein check-ins' },
          { key: 'workout', label: 'Gym & workout motivation' },
          { key: 'focus', label: 'Study, coding & task nudges' },
          { key: 'sleep', label: 'Sleep wind-down reminders' },
        ].map((item) => (
          <div key={item.key} className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-muted)]">{item.label}</span>
            <Toggle
              checked={voice.categories[item.key as keyof typeof voice.categories]}
              onChange={(val) =>
                updateVoiceSettings({
                  categories: { ...voice.categories, [item.key]: val },
                })
              }
            />
          </div>
        ))}
        <div className="pt-2 border-t border-[var(--border)] space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-muted)]">Speak when tapping a reminder</span>
            <Toggle
              checked={voice.speakOnReminders}
              onChange={(val) => updateVoiceSettings({ speakOnReminders: val })}
            />
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-muted)]">Speak when rest / Pomodoro ends</span>
            <Toggle
              checked={voice.speakOnTimers}
              onChange={(val) => updateVoiceSettings({ speakOnTimers: val })}
            />
          </div>
        </div>
      </div>

      {/* Optional Studio Neural Provider (BYO Key / Self-Hosted) */}
      <div className="rounded-2xl border border-[var(--border)] p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
            Neural Engine Mode
          </div>
          <span className="text-[10px] text-[var(--text-subtle)]">Keys stay on device</span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: 'auto_neural', label: 'Smart Device' },
              { id: 'elevenlabs', label: 'ElevenLabs' },
              { id: 'custom_endpoint', label: 'Custom AI' },
            ] as { id: VoiceProviderMode; label: string }[]
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => updateVoiceSettings({ provider: mode.id })}
              className={`min-h-[38px] rounded-xl text-[11px] font-semibold border cursor-pointer ${
                voice.provider === mode.id
                  ? 'bg-sky-500/15 border-sky-500/50 text-sky-400'
                  : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-muted)]'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        {voice.provider === 'auto_neural' && (
          <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
            Automatically picks the most natural Indian English neural voice installed or available on your browser/Android (e.g., <strong>Neerja Neural</strong>, <strong>Prabhat Neural</strong>, or Google <strong>en-IN</strong> offline voice pack). Falls back silently to an offline voice if disconnected.
          </p>
        )}

        {voice.provider === 'elevenlabs' && (
          <div className="space-y-2.5">
            <InputField
              label="ElevenLabs API Key (stored locally)"
              type="password"
              placeholder="sk_..."
              value={voice.elevenLabsApiKey}
              onChange={(e) => updateVoiceSettings({ elevenLabsApiKey: e.target.value })}
            />
            <InputField
              label="Voice ID"
              placeholder="EXAVITQu4vr4xnSDxMaL"
              value={voice.elevenLabsVoiceId}
              onChange={(e) => updateVoiceSettings({ elevenLabsVoiceId: e.target.value })}
            />
            <p className="text-[10px] text-[var(--text-subtle)]">
              Uses `eleven_multilingual_v2` when online. Automatically falls back to your offline voice if offline or key is missing.
            </p>
          </div>
        )}

        {voice.provider === 'custom_endpoint' && (
          <div className="space-y-2">
            <InputField
              label="Custom Neural TTS URL (Kokoro / Piper / Proxy)"
              placeholder="http://localhost:8880/v1/tts"
              value={voice.customEndpointUrl}
              onChange={(e) => updateVoiceSettings({ customEndpointUrl: e.target.value })}
            />
            <p className="text-[10px] text-[var(--text-subtle)]">
              Expects audio/mpeg or audio/wav response to POST `{`{ text, voice, accent, speed }`}`. Falls back to offline voice if unreachable.
            </p>
          </div>
        )}
      </div>

      {/* Android Offline Tip */}
      <div className="rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] p-3 text-[11px] text-[var(--text-muted)] leading-relaxed space-y-2.5">
        <p>
          <strong className="text-[var(--text)]">Tip for best offline Indian English voice on Android:</strong>{' '}
          Go to <em>Settings → System → Languages & Input → Text-to-speech output → Google Speech Services → Install voice data → English (India)</em> and pick a natural voice.
        </p>
        {Capacitor.isNativePlatform() && (
          <Button
            size="sm"
            variant="secondary"
            className="w-full"
            onClick={async () => {
              const ok = await openAndroidVoiceInstall();
              if (!ok) showToast('Open Android Settings → Text-to-speech output.', 'info');
            }}
          >
            <Download className="h-3.5 w-3.5" /> Install / Manage Android Voice Packs
          </Button>
        )}
      </div>
    </div>
  );
}
