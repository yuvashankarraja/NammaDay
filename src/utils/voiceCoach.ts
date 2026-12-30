import type { VoiceCategory, VoiceCoachSettings, VoiceGender } from '../types';

export interface RankedVoice {
  voice: SpeechSynthesisVoice;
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
  engineUsed: 'elevenlabs' | 'custom_endpoint' | 'neural_browser' | 'offline_fallback' | 'none';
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
];

const NEURAL_HINTS = [
  'natural',
  'neural',
  'online',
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
  'default',
];

// Keep track of recently used template indices so consecutive lines are never identical
const lastUsedIndex = new Map<VoiceCategory, number[]>();

// Keep handle to current audio element so previews don't overlap
let activeAudio: HTMLAudioElement | null = null;
let activeAbort: AbortController | null = null;

function sanitizeName(rawName?: string): string {
  const cleaned = (rawName || '').trim().split(/\s+/)[0];
  if (!cleaned) return 'champ';
  // Keep letters and simple characters so TTS pronounces naturally
  return cleaned.replace(/[^a-zA-Z\u0900-\u097F'-]/g, '') || 'champ';
}

export function getCoachTemplates(category: VoiceCategory, name: string, context?: string): string[] {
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
  const availableIndices = pool
    .map((_, i) => i)
    .filter((i) => !recent.includes(i));
  const candidates = availableIndices.length > 0 ? availableIndices : pool.map((_, i) => i);
  const picked = candidates[Math.floor(Math.random() * candidates.length)];

  const maxHistory = Math.min(3, pool.length - 1);
  lastUsedIndex.set(category, [picked, ...recent].slice(0, maxHistory));
  return pool[picked];
}

function guessGender(voice: SpeechSynthesisVoice): VoiceGender | 'unknown' {
  const sig = `${voice.name} ${voice.voiceURI}`.toLowerCase();
  if (FEMALE_HINTS.some((h) => sig.includes(h))) return 'female';
  if (MALE_HINTS.some((h) => sig.includes(h))) return 'male';
  return 'unknown';
}

function isNeuralVoice(voice: SpeechSynthesisVoice): boolean {
  const sig = `${voice.name} ${voice.voiceURI}`.toLowerCase();
  return NEURAL_HINTS.some((h) => sig.includes(h));
}

function cleanVoiceName(name: string): string {
  return name
    .replace(/^Microsoft\s+/i, '')
    .replace(/^Google\s+/i, '')
    .replace(/\s*Online\s*\(Natural\)\s*/i, ' Neural ')
    .replace(/\s*-\s*English\s*\(([^)]+)\)\s*/i, ' ($1)')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function loadAvailableVoices(timeoutMs = 1500): Promise<SpeechSynthesisVoice[]> {
  if (!isSpeechSynthesisSupported()) return Promise.resolve([]);
  const existing = window.speechSynthesis.getVoices();
  if (existing.length > 0) return Promise.resolve(existing);

  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.speechSynthesis.removeEventListener('voiceschanged', finish);
      resolve(window.speechSynthesis.getVoices());
    };
    window.speechSynthesis.addEventListener('voiceschanged', finish);
    window.setTimeout(finish, timeoutMs);
  });
}

export function rankVoices(
  voices: SpeechSynthesisVoice[],
  settings: Pick<VoiceCoachSettings, 'gender' | 'accent'>
): RankedVoice[] {
  const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const source = english.length > 0 ? english : voices;

  return source
    .map((voice): RankedVoice => {
      const langLower = voice.lang.toLowerCase();
      const sig = `${voice.name} ${voice.voiceURI}`.toLowerCase();
      const isIndianEnglish =
        langLower === 'en-in' ||
        langLower.startsWith('en-in') ||
        sig.includes('india') ||
        sig.includes('neerja') ||
        sig.includes('prabhat') ||
        sig.includes('heera') ||
        sig.includes('rishi') ||
        sig.includes('veena');
      const isNeural = isNeuralVoice(voice);
      const isOffline = Boolean(voice.localService);
      const genderGuess = guessGender(voice);

      let score = 0;
      if (isNeural) score += 50;
      if (sig.includes('natural')) score += 28;
      if (sig.includes('neural')) score += 25;
      if (settings.accent === 'en-IN') {
        if (isIndianEnglish) score += 45;
      } else if (langLower.startsWith('en-gb') || langLower.startsWith('en-us') || isIndianEnglish) {
        score += 12;
      }
      if (genderGuess === settings.gender) score += 30;
      else if (genderGuess !== 'unknown') score -= 18;
      if (isOffline) score += 10; // slight preference for reliable offline voice when quality is close
      if (ROBOTIC_PENALTY_HINTS.some((p) => sig.includes(p))) score -= 35;

      return {
        voice,
        uri: voice.voiceURI,
        name: voice.name,
        cleanLabel: cleanVoiceName(voice.name),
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
  const autoFallback =
    explicitFallback ??
    offlineCandidates[0] ??
    ranked[0] ??
    null;

  // If offline and chosen voice requires internet, drop cleanly to fallback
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
    if (isSpeechSynthesisSupported()) {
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

function speakUtterance(
  text: string,
  targetVoice: RankedVoice | null,
  rate: number,
  pitch: number
): Promise<boolean> {
  if (!isSpeechSynthesisSupported()) return Promise.resolve(false);

  return new Promise((resolve) => {
    try {
      window.speechSynthesis.cancel();
      // Slight humanizing micro-variation so announcements don't sound mechanically identical
      const jitterRate = Math.max(0.75, Math.min(1.25, rate + (Math.random() - 0.5) * 0.03));
      const jitterPitch = Math.max(0.85, Math.min(1.15, pitch + (Math.random() - 0.5) * 0.03));

      const utter = new SpeechSynthesisUtterance(text);
      if (targetVoice) {
        utter.voice = targetVoice.voice;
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

  // Optional cloud neural providers (auto fallback to offline system voice on failure)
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

  // Smart system neural/offline TTS
  const voices = await loadAvailableVoices();
  const ranked = rankVoices(voices, settings);
  const { primary, fallback } = pickBestVoices(ranked, settings);

  if (!primary && !fallback) {
    return {
      ok: false,
      text,
      engineUsed: 'none',
      voiceName: '',
      usedFallback: false,
      message: 'No speech voice is installed on this device yet.',
    };
  }

  const chosen = primary ?? fallback;
  const spokePrimary = await speakUtterance(text, chosen, settings.rate, settings.pitch);

  if (spokePrimary && chosen) {
    const usedFallback = triedCloud || (fallback !== null && chosen.uri === fallback.uri && primary?.uri !== fallback.uri);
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

  // Final safety fallback to offline voice if primary stream failed
  if (fallback && fallback.uri !== chosen?.uri) {
    const okFb = await speakUtterance(text, fallback, settings.rate, settings.pitch);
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
