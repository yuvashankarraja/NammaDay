import { Capacitor } from '@capacitor/core';
import {
  QueueStrategy,
  TextToSpeech,
  type SpeechSynthesisVoice as NativeTTSVoice,
} from '@capacitor-community/text-to-speech';
import type { VoiceCategory, VoiceCoachSettings, VoiceGender } from '../types';

export interface UnifiedVoice {
  index: number; // native array index for @capacitor-community/text-to-speech
  uri: string;
  name: string;
  lang: string;
  localService: boolean;
  isNative: boolean;
  webVoice?: SpeechSynthesisVoice;
}

export interface RankedVoice {
  voice: UnifiedVoice;
  uri: string;
  name: string;
  cleanLabel: string;
  lang: string;
  isIndianEnglish: boolean;
  isNeural: boolean;
  isOffline: boolean;
  genderGuess: VoiceGender | 'unknown';
  score: number;
}

export interface SpeakResult {
  ok: boolean;
  text: string;
  engineUsed:
    | 'native_android'
    | 'elevenlabs'
    | 'custom_endpoint'
    | 'neural_browser'
    | 'offline_fallback'
    | 'none';
  voiceName: string;
  usedFallback: boolean;
  message: string;
}

const FEMALE_HINTS = [
  'neerja',
  'ananya',
  'swara',
  'kavya',
  'veena',
  'heera',
  'priya',
  'lekha',
  'aria',
  'jenny',
  'sara',
  'samantha',
  'karen',
  'moira',
  'tessa',
  'serena',
  'sonia',
  'libby',
  'natasha',
  'hazel',
  'zira',
  'eva',
  'female',
  'woman',
  'en-in-x-enc',
  'en-in-x-end',
  'en-in-x-ahp',
  'en-in-x-cxx',
];

const MALE_HINTS = [
  'prabhat',
  'madhur',
  'rishi',
  'arjun',
  'rohan',
  'ravi',
  'guy',
  'ryan',
  'daniel',
  'oliver',
  'mark',
  'david',
  'george',
  'andrew',
  'brian',
  'thomas',
  'james',
  'william',
  'male',
  'man',
  'en-in-x-ena',
  'en-in-x-ene',
  'en-in-x-cfe',
];

const NEURAL_HINTS = [
  'natural',
  'neural',
  'online',
  'network',
  'enhanced',
  'premium',
  'wavenet',
  'studio',
  'google',
  'microsoft neerja',
  'microsoft prabhat',
];

const ROBOTIC_PENALTY_HINTS = [
  'espeak',
  'compact',
  'eloquence',
  'festival',
];

// Keep track of recently used template indices so consecutive lines are never identical
const lastUsedIndex = new Map<VoiceCategory, number[]>();

let activeAudio: HTMLAudioElement | null = null;
let activeAbort: AbortController | null = null;

function sanitizeName(rawName?: string): string {
  const cleaned = (rawName || '').trim().split(/\s+/)[0];
  if (!cleaned) return 'champ';
  return cleaned.replace(/[^a-zA-Z\u0900-\u097F'-]/g, '') || 'champ';
}

export function getCoachTemplates(
  category: VoiceCategory,
  name: string,
  context?: string
): string[] {
  const n = sanitizeName(name);
  const taskSuffix = context ? ` ${context.trim()}.` : '';

  switch (category) {
    case 'water':
      return [
        `Hey ${n}! Time to drink some water. Come on, stay hydrated!`,
        `Quick check-in, ${n}... grab a glass of water right now. Your energy will thank you.`,
        `${n}, gentle reminder — take a few good sips of water. Small habits build big results!`,
        `Hey ${n}, pause for ten seconds and drink a glass of water. Keep that hydration streak alive.`,
        `How's your water looking today, ${n}? Take a refreshing sip and get back to crushing it.`,
        `${n}, your body runs better hydrated. Pour yourself a glass of water when you get a moment!`,
        `Hey ${n}, don't let thirst catch up to you. A quick glass of water goes a long way.`,
        `Friendly nudge, ${n} — time for a hydration break. Drink up and keep going strong!`,
      ];
    case 'meal':
      return [
        `${n}, don't skip your protein today. Your muscles need it!`,
        `Hey ${n}! Time to refuel. Try to get a balanced meal in with solid protein and fibre.`,
        `Quick meal check, ${n} — whether it's dal, eggs, curd, chicken, or soya chunks, fuel up properly.`,
        `${n}, your workouts only pay off when you recover well. Grab your meal and log it when you're done.`,
        `Hey ${n}, don't run on empty! Take a mindful break and enjoy a nutritious meal.`,
        `Time to eat, ${n}. Aim for good protein on your plate — your future self will thank you.`,
        `${n}, keep that steady energy going. Have a wholesome meal and sip a little water afterward.`,
      ];
    case 'workout':
      return [
        `Hey ${n}! It's gym time. Let's get stronger!`,
        `Alright ${n}, shoes on! Warm up for five minutes and let's put in a solid session today.`,
        `${n}, you don't have to be perfect today — just show up and move with focus. Let's go!`,
        `Hey ${n}! Your workout window is open. Controlled reps, good form, and strong breathing.`,
        `Time to train, ${n}! One focused session today is another step closer to your goal.`,
        `Let's build momentum, ${n}. Put the distractions away and enjoy your training session!`,
      ];
    case 'focus':
      return [
        `${n}, take a short break and finish your study task.${taskSuffix}`,
        `Hey ${n}, step away from distractions for a minute... let's wrap up your next coding block.${taskSuffix}`,
        `Good timing, ${n}. Stretch your shoulders, take one deep breath, and jump back into focus.${taskSuffix}`,
        `${n}, you've got this! Knock out one focused task right now and keep your streak moving.${taskSuffix}`,
        `Hey ${n}, just twenty-five clean minutes of focus can change your whole day. Ready to start?${taskSuffix}`,
        `Quick check-in, ${n} — how's your main goal coming along? Let's make real progress.${taskSuffix}`,
      ];
    case 'sleep':
      return [
        `Almost bedtime, ${n}. Dim the lights, put the phone away, and let your body recover.`,
        `Hey ${n}, you did enough for today. Wind down calmly so you wake up sharp tomorrow.`,
        `Good evening, ${n}. Muscles grow and focus resets while you sleep — time to slow things down.`,
        `${n}, wrap up what you're doing and get ready for solid rest. You earned it today!`,
      ];
    case 'greeting':
    default:
      return [
        `Hey ${n}! I'm your personal coach. Whenever you need a nudge for water, protein, workouts, or focus, I've got your back.`,
        `Good to hear from you, ${n}! Stay steady today — hydrate well, eat your protein, and keep moving forward.`,
        `Hey ${n}, ready for a strong day? I'm here to keep your reminders friendly, simple, and human.`,
      ];
  }
}

export function pickConversationalPhrase(
  category: VoiceCategory,
  name: string,
  context?: string
): string {
  const pool = getCoachTemplates(category, name, context);
  if (pool.length <= 1) return pool[0] || '';

  const recent = lastUsedIndex.get(category) ?? [];
  const availableIndices = pool.map((_, i) => i).filter((i) => !recent.includes(i));
  const candidates = availableIndices.length > 0 ? availableIndices : pool.map((_, i) => i);
  const picked = candidates[Math.floor(Math.random() * candidates.length)];

  const maxHistory = Math.min(3, pool.length - 1);
  lastUsedIndex.set(category, [picked, ...recent].slice(0, maxHistory));
  return pool[picked];
}

function guessGender(voice: { name: string; voiceURI?: string }): VoiceGender | 'unknown' {
  const sig = `${voice.name} ${voice.voiceURI ?? ''}`.toLowerCase();
  if (FEMALE_HINTS.some((h) => sig.includes(h))) return 'female';
  if (MALE_HINTS.some((h) => sig.includes(h))) return 'male';
  return 'unknown';
}

function isNeuralVoice(voice: { name: string; voiceURI?: string }): boolean {
  const sig = `${voice.name} ${voice.voiceURI ?? ''}`.toLowerCase();
  return NEURAL_HINTS.some((h) => sig.includes(h));
}

function cleanVoiceName(name: string, lang: string): string {
  // Handle Google Android voice IDs like "en-in-x-enc-local" / "en-in-x-ena-network"
  const googleMatch = name.match(/^([a-z]{2}-[a-z]{2})-x-([a-z0-9]+)-(local|network)$/i);
  if (googleMatch) {
    const [, locale, code, mode] = googleMatch;
    const region =
      locale.toLowerCase() === 'en-in'
        ? 'India'
        : locale.toLowerCase() === 'en-gb'
        ? 'UK'
        : locale.toLowerCase() === 'en-us'
        ? 'US'
        : locale.toUpperCase();
    const g = guessGender({ name });
    const genderLabel = g === 'unknown' ? '' : g === 'female' ? 'Female ' : 'Male ';
    const modeLabel = mode.toLowerCase() === 'network' ? 'HD' : 'Offline';
    return `${region} ${genderLabel}${modeLabel} (${code.toUpperCase()})`;
  }

  return name
    .replace(/^Microsoft\s+/i, '')
    .replace(/^Google\s+/i, '')
    .replace(/\s*Online\s*\(Natural\)\s*/i, ' Neural ')
    .replace(/\s*-\s*English\s*\(([^)]+)\)\s*/i, ' ($1)')
    .replace(/\s+/g, ' ')
    .trim() || lang;
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    Capacitor.isNativePlatform() ||
    (typeof window !== 'undefined' && 'speechSynthesis' in window)
  );
}

export async function openAndroidVoiceInstall(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    await TextToSpeech.openInstall();
    return true;
  } catch {
    return false;
  }
}

export async function loadAvailableVoices(timeoutMs = 1500): Promise<UnifiedVoice[]> {
  // Use native Android TextToSpeech directly (Android WebView hides speechSynthesis voices!)
  if (Capacitor.isNativePlatform()) {
    try {
      const { voices } = await TextToSpeech.getSupportedVoices();
      if (Array.isArray(voices) && voices.length > 0) {
        return voices.map((v: NativeTTSVoice, idx: number) => ({
          index: idx,
          uri: v.voiceURI || `${v.name}_${idx}`,
          name: v.name,
          lang: v.lang,
          localService: Boolean(v.localService),
          isNative: true,
        }));
      }
    } catch {
      // Fall through to web check just in case
    }
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const existing = window.speechSynthesis.getVoices();
  if (existing.length > 0) {
    return existing.map((v, idx) => ({
      index: idx,
      uri: v.voiceURI,
      name: v.name,
      lang: v.lang,
      localService: Boolean(v.localService),
      isNative: false,
      webVoice: v,
    }));
  }

  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.speechSynthesis.removeEventListener('voiceschanged', finish);
      resolve(
        window.speechSynthesis.getVoices().map((v, idx) => ({
          index: idx,
          uri: v.voiceURI,
          name: v.name,
          lang: v.lang,
          localService: Boolean(v.localService),
          isNative: false,
          webVoice: v,
        }))
      );
    };
    window.speechSynthesis.addEventListener('voiceschanged', finish);
    window.setTimeout(finish, timeoutMs);
  });
}

export function rankVoices(
  voices: UnifiedVoice[],
  settings: Pick<VoiceCoachSettings, 'gender' | 'accent'>
): RankedVoice[] {
  const normalized = voices.map((v, idx) =>
    'isNative' in v
      ? v
      : {
          index: idx,
          uri: (v as unknown as SpeechSynthesisVoice).voiceURI,
          name: (v as unknown as SpeechSynthesisVoice).name,
          lang: (v as unknown as SpeechSynthesisVoice).lang,
          localService: Boolean((v as unknown as SpeechSynthesisVoice).localService),
          isNative: false,
          webVoice: v as unknown as SpeechSynthesisVoice,
        }
  );

  const english = normalized.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const source = english.length > 0 ? english : normalized;

  return source
    .map((voice): RankedVoice => {
      const langLower = voice.lang.toLowerCase();
      const sig = `${voice.name} ${voice.uri}`.toLowerCase();
      const isIndianEnglish =
        langLower === 'en-in' ||
        langLower.startsWith('en-in') ||
        sig.includes('india') ||
        sig.includes('neerja') ||
        sig.includes('prabhat') ||
        sig.includes('heera') ||
        sig.includes('rishi') ||
        sig.includes('veena');
      const isNeural = isNeuralVoice({ name: voice.name, voiceURI: voice.uri });
      const isOffline = Boolean(voice.localService) || sig.includes('-local');
      const genderGuess = guessGender({ name: voice.name, voiceURI: voice.uri });

      let score = 0;
      if (isNeural) score += 35;
      if (sig.includes('natural')) score += 22;
      if (sig.includes('neural') || sig.includes('network')) score += 18;
      if (settings.accent === 'en-IN') {
        if (isIndianEnglish) score += 50;
      } else if (
        langLower.startsWith('en-gb') ||
        langLower.startsWith('en-us') ||
        isIndianEnglish
      ) {
        score += 12;
      }
      if (genderGuess === settings.gender) score += 55;
      else if (genderGuess !== 'unknown') score -= 45;
      if (isOffline) score += 10;
      if (ROBOTIC_PENALTY_HINTS.some((p) => sig.includes(p))) score -= 35;

      return {
        voice,
        uri: voice.uri,
        name: voice.name,
        cleanLabel: cleanVoiceName(voice.name, voice.lang),
        lang: voice.lang,
        isIndianEnglish,
        isNeural,
        isOffline,
        genderGuess,
        score,
      };
    })
    .sort((a, b) => b.score - a.score);
}

export function pickBestVoices(
  ranked: RankedVoice[],
  settings: VoiceCoachSettings
): { primary: RankedVoice | null; fallback: RankedVoice | null } {
  if (ranked.length === 0) return { primary: null, fallback: null };

  const online = typeof navigator === 'undefined' ? true : navigator.onLine;
  const chosen = settings.selectedVoiceURI
    ? ranked.find((r) => r.uri === settings.selectedVoiceURI)
    : undefined;

  const explicitFallback = settings.fallbackVoiceURI
    ? ranked.find((r) => r.uri === settings.fallbackVoiceURI)
    : undefined;

  const offlineCandidates = ranked.filter((r) => r.isOffline);
  const autoFallback = explicitFallback ?? offlineCandidates[0] ?? ranked[0] ?? null;

  if (!online && chosen && !chosen.isOffline) {
    return { primary: autoFallback, fallback: autoFallback };
  }

  const autoPrimary = online ? ranked[0] : autoFallback;
  return {
    primary: chosen ?? autoPrimary ?? null,
    fallback: autoFallback,
  };
}

export function stopCoachVoice(): void {
  try {
    if (activeAbort) {
      activeAbort.abort();
      activeAbort = null;
    }
    if (activeAudio) {
      activeAudio.pause();
      activeAudio.src = '';
      activeAudio = null;
    }
    if (Capacitor.isNativePlatform()) {
      TextToSpeech.stop().catch(() => {});
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Ignore stop errors
  }
}

async function tryPlayAudioBlob(blob: Blob): Promise<void> {
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  activeAudio = audio;

  return new Promise((resolve, reject) => {
    audio.onended = () => {
      URL.revokeObjectURL(url);
      if (activeAudio === audio) activeAudio = null;
      resolve();
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      if (activeAudio === audio) activeAudio = null;
      reject(new Error('Audio playback failed'));
    };
    audio.play().catch((err) => {
      URL.revokeObjectURL(url);
      if (activeAudio === audio) activeAudio = null;
      reject(err);
    });
  });
}

async function speakWithElevenLabs(
  text: string,
  settings: VoiceCoachSettings
): Promise<boolean> {
  if (!settings.elevenLabsApiKey.trim() || !settings.elevenLabsVoiceId.trim()) {
    return false;
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) return false;

  const controller = new AbortController();
  activeAbort = controller;
  const timeout = window.setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(settings.elevenLabsVoiceId.trim())}`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': settings.elevenLabsApiKey.trim(),
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_multilingual_v2',
          voice_settings: {
            stability: 0.45,
            similarity_boost: 0.8,
            style: 0.35,
            use_speaker_boost: true,
          },
        }),
        signal: controller.signal,
      }
    );
    window.clearTimeout(timeout);
    if (!res.ok) return false;
    const blob = await res.blob();
    await tryPlayAudioBlob(blob);
    return true;
  } catch {
    window.clearTimeout(timeout);
    return false;
  } finally {
    if (activeAbort === controller) activeAbort = null;
  }
}

async function speakWithCustomEndpoint(
  text: string,
  settings: VoiceCoachSettings
): Promise<boolean> {
  const url = settings.customEndpointUrl.trim();
  if (!url) return false;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return false;

  const controller = new AbortController();
  activeAbort = controller;
  const timeout = window.setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        voice: settings.gender,
        accent: settings.accent,
        speed: settings.rate,
      }),
      signal: controller.signal,
    });
    window.clearTimeout(timeout);
    if (!res.ok) return false;
    const blob = await res.blob();
    await tryPlayAudioBlob(blob);
    return true;
  } catch {
    window.clearTimeout(timeout);
    return false;
  } finally {
    if (activeAbort === controller) activeAbort = null;
  }
}

async function speakWithNativeAndroid(
  text: string,
  targetVoice: RankedVoice | null,
  settings: VoiceCoachSettings
): Promise<boolean> {
  try {
    const jitterRate = Math.max(0.75, Math.min(1.25, settings.rate + (Math.random() - 0.5) * 0.03));
    const jitterPitch = Math.max(0.85, Math.min(1.15, settings.pitch + (Math.random() - 0.5) * 0.03));

    await TextToSpeech.speak({
      text,
      lang: targetVoice?.lang || (settings.accent === 'en-IN' ? 'en-IN' : 'en-US'),
      rate: jitterRate,
      pitch: jitterPitch,
      volume: 1.0,
      voice: targetVoice ? targetVoice.voice.index : undefined,
      queueStrategy: QueueStrategy.Flush,
    });
    return true;
  } catch {
    return false;
  }
}

function speakUtteranceWeb(
  text: string,
  targetVoice: RankedVoice | null,
  rate: number,
  pitch: number
): Promise<boolean> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return Promise.resolve(false);
  }

  return new Promise((resolve) => {
    try {
      window.speechSynthesis.cancel();
      const jitterRate = Math.max(0.75, Math.min(1.25, rate + (Math.random() - 0.5) * 0.03));
      const jitterPitch = Math.max(0.85, Math.min(1.15, pitch + (Math.random() - 0.5) * 0.03));

      const utter = new SpeechSynthesisUtterance(text);
      if (targetVoice?.voice.webVoice) {
        utter.voice = targetVoice.voice.webVoice;
        utter.lang = targetVoice.lang;
      } else {
        utter.lang = 'en-IN';
      }
      utter.rate = jitterRate;
      utter.pitch = jitterPitch;
      utter.volume = 1;

      utter.onend = () => resolve(true);
      utter.onerror = () => resolve(false);

      window.speechSynthesis.speak(utter);
    } catch {
      resolve(false);
    }
  });
}

export async function speakCoachAnnouncement(params: {
  category: VoiceCategory;
  name: string;
  settings: VoiceCoachSettings;
  customText?: string;
  context?: string;
  bypassCategoryCheck?: boolean;
}): Promise<SpeakResult> {
  const { category, name, settings, customText, context, bypassCategoryCheck } = params;

  if (!bypassCategoryCheck) {
    if (!settings.enabled) {
      return {
        ok: false,
        text: '',
        engineUsed: 'none',
        voiceName: '',
        usedFallback: false,
        message: 'AI Voice Coach is turned off.',
      };
    }
    if (category !== 'greeting' && !settings.categories[category]) {
      return {
        ok: false,
        text: '',
        engineUsed: 'none',
        voiceName: '',
        usedFallback: false,
        message: `${category} voice prompts are muted.`,
      };
    }
  }

  stopCoachVoice();

  const text = customText?.trim() || pickConversationalPhrase(category, name, context);

  // Optional cloud neural providers (auto fallback to device voice on failure)
  let triedCloud = false;
  if (settings.provider === 'elevenlabs' && settings.elevenLabsApiKey.trim()) {
    triedCloud = true;
    const ok = await speakWithElevenLabs(text, settings);
    if (ok) {
      return {
        ok: true,
        text,
        engineUsed: 'elevenlabs',
        voiceName: 'ElevenLabs Neural Voice',
        usedFallback: false,
        message: 'Spoke using ElevenLabs neural voice.',
      };
    }
  } else if (settings.provider === 'custom_endpoint' && settings.customEndpointUrl.trim()) {
    triedCloud = true;
    const ok = await speakWithCustomEndpoint(text, settings);
    if (ok) {
      return {
        ok: true,
        text,
        engineUsed: 'custom_endpoint',
        voiceName: 'Custom Neural Voice',
        usedFallback: false,
        message: 'Spoke using custom neural TTS endpoint.',
      };
    }
  }

  const voices = await loadAvailableVoices();
  const ranked = rankVoices(voices, settings);
  const { primary, fallback } = pickBestVoices(ranked, settings);

  // NATIVE ANDROID PATH (works even if WebView speechSynthesis returns 0 voices!)
  if (Capacitor.isNativePlatform()) {
    const chosen = primary ?? fallback;
    const okNative = await speakWithNativeAndroid(text, chosen, settings);
    if (okNative) {
      const label = chosen?.cleanLabel || 'Android System Voice (en-IN)';
      return {
        ok: true,
        text,
        engineUsed: triedCloud ? 'offline_fallback' : 'native_android',
        voiceName: label,
        usedFallback: triedCloud,
        message: triedCloud ? `Used fallback voice: ${label}` : `Spoke with ${label}`,
      };
    }

    // Retry with system default language (no explicit voice index)
    const okDefault = await speakWithNativeAndroid(text, null, settings);
    if (okDefault) {
      return {
        ok: true,
        text,
        engineUsed: 'offline_fallback',
        voiceName: 'Android Default Voice',
        usedFallback: true,
        message: 'Used Android default speech engine.',
      };
    }

    return {
      ok: false,
      text,
      engineUsed: 'none',
      voiceName: '',
      usedFallback: false,
      message:
        'Please install Google Speech Services English (India) voice data in Android Settings.',
    };
  }

  // BROWSER / DESKTOP PATH
  if (!primary && !fallback) {
    return {
      ok: false,
      text,
      engineUsed: 'none',
      voiceName: '',
      usedFallback: false,
      message: 'No speech voice is installed on this browser yet.',
    };
  }

  const chosen = primary ?? fallback;
  const spokePrimary = await speakUtteranceWeb(text, chosen, settings.rate, settings.pitch);

  if (spokePrimary && chosen) {
    const usedFallback =
      triedCloud ||
      (fallback !== null && chosen.uri === fallback.uri && primary?.uri !== fallback.uri);
    return {
      ok: true,
      text,
      engineUsed: usedFallback || chosen.isOffline ? 'offline_fallback' : 'neural_browser',
      voiceName: chosen.cleanLabel,
      usedFallback,
      message: usedFallback
        ? `Used fallback voice: ${chosen.cleanLabel}`
        : `Spoke with ${chosen.cleanLabel}`,
    };
  }

  if (fallback && fallback.uri !== chosen?.uri) {
    const okFb = await speakUtteranceWeb(text, fallback, settings.rate, settings.pitch);
    if (okFb) {
      return {
        ok: true,
        text,
        engineUsed: 'offline_fallback',
        voiceName: fallback.cleanLabel,
        usedFallback: true,
        message: `Primary voice unavailable — used offline voice ${fallback.cleanLabel}.`,
      };
    }
  }

  return {
    ok: false,
    text,
    engineUsed: 'none',
    voiceName: '',
    usedFallback: false,
    message: 'Could not play audio. Tap once on screen or check device volume.',
  };
}
