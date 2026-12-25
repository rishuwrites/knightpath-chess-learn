// Cross-platform Coach Alex Voice Narration engine:
// - Uses native @capacitor-community/text-to-speech inside the Android APK
// - Uses browser Web Speech API (window.speechSynthesis) on laptop & mobile browsers
// - Automatically selects a natural MALE English voice to match Coach Alex!
// Zero external API keys or audio downloads required — works offline!

interface CapVoice {
  default: boolean;
  lang: string;
  localService: boolean;
  name: string;
  voiceURI: string;
}

interface CapTTSPlugin {
  speak: (opts: {
    text: string;
    lang?: string;
    rate?: number;
    pitch?: number;
    volume?: number;
    voice?: number;
    category?: string;
  }) => Promise<void>;
  stop: () => Promise<void>;
  getSupportedVoices: () => Promise<{ voices: CapVoice[] }>;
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

// Known male voice names / Google Android TTS male voice IDs (ordered by preference)
const MALE_VOICE_PATTERNS = [
  /en-us-x-tpd-local/i,
  /en-us-x-iom-local/i,
  /en-us-x-iol-local/i,
  /en-us-x-tpd/i,
  /en-us-x-iom/i,
  /en-us-x-iol/i,
  /en-gb-x-gbb-local/i,
  /en-gb-x-gbd-local/i,
  /en-gb-x-rjs-local/i,
  /en-gb-x-rjs/i,
  /en-gb-x-gbd/i,
  /en-gb-x-gbb/i,
  /en-in-x-end-local/i,
  /en-in-x-ene-local/i,
  /en-in-x-end/i,
  /en-au-x-aub-local/i,
  /en-au-x-aud-local/i,
  /en-au-x-aub/i,
  /google uk english male/i,
  /microsoft (guy|andrew|david|mark|george|christopher|eric|ryan|davis)/i,
  /\b(daniel|aaron|alex|arthur|fred|gordon|lee|oliver|rishi|thomas|nathan|evan|malcolm)\b/i,
  /\bmale\b/i,
];

// Known female voice names / Google Android TTS female IDs to avoid for Coach Alex
const FEMALE_VOICE_PATTERNS = [
  /en-us-x-sfg/i,
  /en-us-x-tpf/i,
  /en-us-x-tpc/i,
  /en-us-x-iob/i,
  /en-us-x-iog/i,
  /en-gb-x-gba/i,
  /en-gb-x-gbc/i,
  /en-gb-x-fis/i,
  /en-in-x-ena/i,
  /en-in-x-enc/i,
  /en-au-x-aua/i,
  /en-au-x-auc/i,
  /google uk english female/i,
  /microsoft (aria|zira|hazel|susan|jenny|libby|sonia|natasha)/i,
  /\b(samantha|victoria|karen|moira|tessa|fiona|veena|allison|ava|nicky|serena)\b/i,
  /\bfemale\b/i,
];

function isEnglish(lang: string): boolean {
  return /^en([-_]|$)/i.test(lang);
}

function pickMaleVoiceIndex(voices: Array<{ name: string; voiceURI?: string; lang: string }>): {
  index: number;
  isMale: boolean;
} {
  const hay = (v: { name: string; voiceURI?: string }) => `${v.name} ${v.voiceURI ?? ''}`;

  // 1. Exact priority match against known male English voices
  for (const pat of MALE_VOICE_PATTERNS) {
    const idx = voices.findIndex((v) => isEnglish(v.lang) && pat.test(hay(v)));
    if (idx !== -1) return { index: idx, isMale: true };
  }

  // 2. Any English voice that does NOT match known female patterns (prefer en-US / en-GB)
  const enCandidates = voices
    .map((v, i) => ({ v, i }))
    .filter(({ v }) => isEnglish(v.lang) && !FEMALE_VOICE_PATTERNS.some((p) => p.test(hay(v))));

  if (enCandidates.length > 0) {
    const usOrGb = enCandidates.find(({ v }) => /^en[-_](us|gb)/i.test(v.lang));
    return { index: (usOrGb ?? enCandidates[0]).i, isMale: false };
  }

  // 3. Fallback to any English voice (we'll slightly lower pitch so it still sounds warm/masculine)
  const anyEn = voices.findIndex((v) => isEnglish(v.lang));
  return { index: anyEn, isMale: false };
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
  private preferredIsMale = false;
  private nativeVoiceIndex: number | undefined = undefined;
  private nativeVoiceLang = 'en-US';
  private nativeVoiceIsMale = false;
  private nativeVoiceSearched = false;
  private speakingListeners = new Set<(speaking: boolean) => void>();
  private currentSpeaking = false;
  private speakSeq = 0;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.pickWebVoice();
      window.speechSynthesis.addEventListener?.('voiceschanged', () => this.pickWebVoice());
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

  private pickWebVoice() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return;
    const pick = pickMaleVoiceIndex(voices);
    if (pick.index >= 0) {
      this.preferredVoice = voices[pick.index];
      this.preferredIsMale = pick.isMale;
    } else {
      this.preferredVoice = voices[0];
      this.preferredIsMale = false;
    }
  }

  private async ensureNativeMaleVoice(cap: CapTTSPlugin) {
    if (this.nativeVoiceSearched) return;
    try {
      const res = await cap.getSupportedVoices();
      const voices = res?.voices ?? [];
      if (voices.length === 0) return; // Engine still warming up — try again next utterance
      this.nativeVoiceSearched = true;
      const pick = pickMaleVoiceIndex(voices);
      if (pick.index >= 0) {
        this.nativeVoiceIndex = pick.index;
        this.nativeVoiceLang = voices[pick.index].lang.replace('_', '-');
        this.nativeVoiceIsMale = pick.isMale;
        console.log(
          `[KnightPath Voice] Selected native voice #${pick.index}: ${voices[pick.index].name} (${voices[pick.index].lang}) male=${pick.isMale}`
        );
      } else {
        console.log('[KnightPath Voice] No English native voice found, using default with lower pitch.');
      }
    } catch (err) {
      console.warn('[KnightPath Voice] getSupportedVoices failed:', err);
    }
  }

  private speakNative(cap: CapTTSPlugin, clean: string, seq: number, isRetry = false) {
    const pitch = this.nativeVoiceIsMale ? 1.0 : 0.8;
    const opts: Parameters<CapTTSPlugin['speak']>[0] = {
      text: clean,
      lang: this.nativeVoiceLang,
      rate: 0.98,
      pitch,
      volume: 1.0,
      category: 'ambient',
    };
    if (this.nativeVoiceIndex !== undefined) {
      opts.voice = this.nativeVoiceIndex;
    }

    console.log(
      `[KnightPath Voice] Native TTS speak${isRetry ? ' (retry)' : ''} voice=${opts.voice ?? 'default'} pitch=${pitch}: ${clean.slice(0, 60)}`
    );
    this.setSpeaking(true);
    cap
      .speak(opts)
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
        .finally(async () => {
          await this.ensureNativeMaleVoice(cap);
          if (this.speakSeq === seq) this.speakNative(cap, clean, seq);
        });
      return;
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(clean);
      if (!this.preferredVoice) this.pickWebVoice();
      if (this.preferredVoice) {
        utter.voice = this.preferredVoice;
        utter.lang = this.preferredVoice.lang || 'en-US';
      } else {
        utter.lang = 'en-US';
      }
      utter.rate = 0.98;
      // Only lower pitch slightly when browser lacks a true male voice
      utter.pitch = this.preferredIsMale ? 1.0 : 0.82;
      utter.volume = 1.0;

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
