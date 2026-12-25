// Cross-platform Coach Voice Narration engine:
// - Uses native @capacitor-community/text-to-speech inside the Android APK
// - Uses browser Web Speech API (window.speechSynthesis) on laptop & mobile browsers
// Zero external API keys or audio downloads required — works offline!

interface CapTTSPlugin {
  speak: (opts: {
    text: string;
    lang?: string;
    rate?: number;
    pitch?: number;
    volume?: number;
    category?: string;
  }) => Promise<void>;
  stop: () => Promise<void>;
}

function getCapTTS(): CapTTSPlugin | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    Capacitor?: {
      isNativePlatform?: () => boolean;
      Plugins?: { TextToSpeech?: CapTTSPlugin };
    };
  };
  if (win.Capacitor?.isNativePlatform?.() && win.Capacitor.Plugins?.TextToSpeech) {
    return win.Capacitor.Plugins.TextToSpeech;
  }
  return null;
}

/**
 * Cleans chess notation and symbols so spoken feedback sounds natural.
 */
function sanitizeForSpeech(raw: string): string {
  return raw
    .replace(/→/g, ' to ')
    .replace(/×/g, ' times ')
    .replace(/(\b[a-h][1-8])#/g, '$1 checkmate')
    .replace(/(\b[a-h][1-8])\+/g, '$1 check')
    .replace(/([KQRBN][a-h]?[1-8]?x?[a-h][1-8])#/g, '$1 checkmate')
    .replace(/([KQRBN][a-h]?[1-8]?x?[a-h][1-8])\+/g, '$1 check')
    .replace(/O-O-O/g, 'queenside castle')
    .replace(/O-O/g, 'kingside castle')
    .replace(/(\b[a-h])([1-8])-([a-h])([1-8])\b/g, '$1$2 to $3$4')
    .replace(/\bXP\b/g, 'X P')
    .replace(/★|•|—/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

class VoiceEngine {
  public enabled = true;
  private preferredVoice: SpeechSynthesisVoice | null = null;
  private speakingListeners = new Set<(speaking: boolean) => void>();
  private currentSpeaking = false;
  private speakSeq = 0;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.pickVoice();
      window.speechSynthesis.addEventListener?.('voiceschanged', () => this.pickVoice());
    }
  }

  private setSpeaking(val: boolean) {
    if (this.currentSpeaking === val) return;
    this.currentSpeaking = val;
    this.speakingListeners.forEach((fn) => fn(val));
  }

  public onSpeakingChange(listener: (speaking: boolean) => void): () => void {
    this.speakingListeners.add(listener);
    listener(this.currentSpeaking);
    return () => this.speakingListeners.delete(listener);
  }

  private pickVoice() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return;

    const preferredNames = [
      'Google US English',
      'Google UK English Male',
      'Microsoft Guy',
      'Microsoft Andrew',
      'Microsoft Aria',
      'Samantha',
      'Daniel',
      'Aaron',
    ];
    for (const name of preferredNames) {
      const found = voices.find((v) => v.name.includes(name) && v.lang.startsWith('en'));
      if (found) {
        this.preferredVoice = found;
        return;
      }
    }
    this.preferredVoice =
      voices.find((v) => v.lang === 'en-US') ??
      voices.find((v) => v.lang.startsWith('en')) ??
      voices[0];
  }

  private speakNative(cap: CapTTSPlugin, clean: string, seq: number, isRetry = false) {
    console.log(`[KnightPath Voice] Native TTS speak${isRetry ? ' (retry)' : ''}: ${clean.slice(0, 60)}`);
    this.setSpeaking(true);
    cap
      .speak({
        text: clean,
        lang: 'en-US',
        rate: 0.98,
        pitch: 1.0,
        volume: 1.0,
        category: 'ambient',
      })
      .then(() => {
        if (this.speakSeq === seq) this.setSpeaking(false);
      })
      .catch((err) => {
        console.warn('[KnightPath Voice] Native TTS error:', err);
        if (!isRetry && this.speakSeq === seq) {
          setTimeout(() => {
            if (this.speakSeq === seq) this.speakNative(cap, clean, seq, true);
          }, 350);
        } else if (this.speakSeq === seq) {
          this.setSpeaking(false);
        }
      });
  }

  public speak(text: string, force = false) {
    if (!force && !this.enabled) return;
    const clean = sanitizeForSpeech(text);
    if (!clean) return;

    this.speakSeq += 1;
    const seq = this.speakSeq;

    const cap = getCapTTS();
    if (cap) {
      cap
        .stop()
        .catch(() => {})
        .finally(() => {
          if (this.speakSeq === seq) this.speakNative(cap, clean, seq);
        });
      return;
    }

    // Warn once in logcat if running inside native Android without registered TTS plugin
    const isNative =
      typeof window !== 'undefined' &&
      !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
    if (isNative) {
      console.warn('[KnightPath Voice] Running native without Capacitor TextToSpeech plugin registered!');
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = 'en-US';
      utter.rate = 0.98;
      utter.pitch = 1.0;
      utter.volume = 1.0;
      if (!this.preferredVoice) this.pickVoice();
      if (this.preferredVoice) utter.voice = this.preferredVoice;

      utter.onstart = () => {
        if (this.speakSeq === seq) this.setSpeaking(true);
      };
      utter.onend = () => {
        if (this.speakSeq === seq) this.setSpeaking(false);
      };
      utter.onerror = () => {
        if (this.speakSeq === seq) this.setSpeaking(false);
      };

      window.speechSynthesis.speak(utter);
    } catch {
      this.setSpeaking(false);
    }
  }

  public stop() {
    this.speakSeq += 1;
    const cap = getCapTTS();
    if (cap) {
      cap.stop().catch(() => {});
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors in restricted browsers
      }
    }
    this.setSpeaking(false);
  }
}

export const voice = new VoiceEngine();
