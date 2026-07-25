/**
 * Platform-aware TTS utility.
 *
 * Web   → Web Speech API with explicit Google voice selection.
 *          The Linux espeak-ng default is replaced with the first
 *          high-quality Google/cloud voice available in the browser.
 * Native → expo-speech (device voices on iOS/Android are excellent).
 */
import { Platform } from 'react-native';
import * as Speech from 'expo-speech';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface TtsOptions {
  rate?: number;
  pitch?: number;
  onDone?: () => void;
  onError?: () => void;
  onStopped?: () => void;
}

// ── Web voice cache ───────────────────────────────────────────────────────────

/**
 * undefined = not yet resolved
 * null      = resolved but no good voice found (use browser default)
 * Voice     = the selected good voice
 */
let _cachedVoice: SpeechSynthesisVoice | null | undefined = undefined;

function pickVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  // Rank preference: Google female US > any Google US > any Google EN >
  // any EN-US that isn't espeak/zira/david > any EN voice
  return (
    voices.find((v) => v.name === 'Google US English Female') ??
    voices.find((v) => v.name === 'Google US English') ??
    voices.find(
      (v) => v.name.startsWith('Google') && v.lang.startsWith('en'),
    ) ??
    voices.find(
      (v) =>
        v.lang === 'en-US' &&
        !/espeak|zira|david|hazel/i.test(v.name),
    ) ??
    voices.find(
      (v) => v.lang.startsWith('en-') && !/espeak/i.test(v.name),
    ) ??
    null
  );
}

/** Resolves (and caches) the best available browser voice. */
async function resolveWebVoice(): Promise<SpeechSynthesisVoice | null> {
  if (_cachedVoice !== undefined) return _cachedVoice;
  if (typeof window === 'undefined' || !window.speechSynthesis) {
    _cachedVoice = null;
    return null;
  }

  const immediate = window.speechSynthesis.getVoices();
  if (immediate.length > 0) {
    _cachedVoice = pickVoice(immediate);
    return _cachedVoice;
  }

  // Browsers fire voiceschanged asynchronously on first call.
  return new Promise<SpeechSynthesisVoice | null>((resolve) => {
    const timer = setTimeout(() => {
      _cachedVoice = null;
      resolve(null);
    }, 3000);

    window.speechSynthesis.addEventListener(
      'voiceschanged',
      () => {
        clearTimeout(timer);
        _cachedVoice = pickVoice(window.speechSynthesis.getVoices());
        resolve(_cachedVoice);
      },
      { once: true },
    );
  });
}

// ── Public API ────────────────────────────────────────────────────────────────

export const tts = {
  /**
   * Call once on app startup (e.g. in _layout.tsx) to warm up the voice
   * cache before the user presses Play — avoids a brief robotic utterance
   * on the very first sentence while voices load.
   */
  init(): void {
    if (Platform.OS === 'web') void resolveWebVoice();
  },

  speak(text: string, options: TtsOptions = {}): void {
    const { rate = 0.9, pitch = 1.05, onDone, onError, onStopped } = options;

    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || !window.speechSynthesis) return;

      // Cancel any ongoing speech first.
      window.speechSynthesis.cancel();

      // Try to use the cached voice synchronously; kick off async load in
      // the background so subsequent calls get the good voice.
      const voice = _cachedVoice ?? null;
      if (_cachedVoice === undefined) void resolveWebVoice();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = rate;
      utterance.pitch = pitch;
      utterance.lang = 'en-US';
      if (voice) utterance.voice = voice;

      utterance.onend = () => onDone?.();
      utterance.onerror = (evt) => {
        // 'interrupted' fires when cancel() is called — treat as stopped.
        if ((evt as SpeechSynthesisErrorEvent).error === 'interrupted') {
          onStopped?.();
        } else {
          onError?.();
        }
      };

      window.speechSynthesis.speak(utterance);
    } else {
      // Native — expo-speech uses the device's high-quality TTS engine.
      Speech.speak(text, {
        rate,
        pitch,
        language: 'en-US',
        onDone,
        onError: () => onError?.(),
        onStopped: () => onStopped?.(),
      });
    }
  },

  stop(): void {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    } else {
      Speech.stop();
    }
  },
};
