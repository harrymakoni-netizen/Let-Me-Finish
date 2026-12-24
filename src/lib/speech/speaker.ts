import type { ClipBook, VoiceRole } from "./clips";
import { sentences } from "./sentences";

/**
 * The partner's voice.
 *
 * Two kinds, behind one interface: `NaturalSpeaker` plays our own recordings
 * (see clips.ts), and `BrowserSpeaker` uses the speech synthesis built into the
 * device, for anything we have no recording of. Neither sends anything anywhere.
 *
 * Lines are queued, and `cancel()` silences them instantly: the person can
 * always take the floor.
 */

export interface Speaker {
  speak(text: string): void;
  cancel(): void;
  /** Call inside a tap or key press so browsers allow sound later on. */
  unlock(): void;
  /** True when nothing is being spoken or waiting to be. */
  readonly idle: boolean;
  /** Called each time the queue runs dry. */
  onIdle: (() => void) | null;
}

// --- The device's own voice --------------------------------------------------

export interface VoiceChoice {
  voiceURI: string | null;
  rate: number;
  /** The locale to speak in: "es-ES". */
  lang: string;
}

export function speechSynthesisAvailable(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

/** Voices load asynchronously in most browsers; wait briefly for them. */
export function loadVoices(timeoutMs = 1200): Promise<SpeechSynthesisVoice[]> {
  if (!speechSynthesisAvailable()) return Promise.resolve([]);
  const synth = window.speechSynthesis;
  const now = synth.getVoices();
  if (now.length > 0) return Promise.resolve(now);
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      synth.removeEventListener("voiceschanged", finish);
      resolve(synth.getVoices());
    };
    synth.addEventListener("voiceschanged", finish);
    setTimeout(finish, timeoutMs);
  });
}

/** What device makers call the good ones. */
const LIFELIKE = /natural|neural|premium|enhanced|siri/i;
/** Joke voices, and very old ones, that some systems list among the rest. */
const NOVELTY =
  /^(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|eddy|flo|fred|good news|grandma|grandpa|hysterical|jester|junior|kathy|organ|pipe organ|ralph|reed|rocko|sandy|shelley|superstar|trinoids|whisper|wobble|zarvox)\b/i;

const base = (tag: string) => tag.toLowerCase().split(/[-_]/)[0];

/**
 * The device's voices for this language, most lifelike first.
 *
 * Voices that run on the device always come before ones that don't: a few
 * browsers offer voices that send the words to their maker to be spoken, and
 * nobody should end up with one of those without choosing it.
 */
export function voicesFor(voices: readonly SpeechSynthesisVoice[], lang: string): SpeechSynthesisVoice[] {
  const wanted = lang.toLowerCase().replace("_", "-");
  const score = (v: SpeechSynthesisVoice) =>
    (v.localService ? 32 : 0) +
    (NOVELTY.test(v.name) ? -16 : 0) +
    (v.lang.toLowerCase().replace("_", "-") === wanted ? 8 : 0) +
    (LIFELIKE.test(v.name) ? 4 : 0) +
    (v.default ? 2 : 0);
  return voices
    .filter((v) => base(v.lang) === base(lang))
    .sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
}

export function pickVoice(
  voices: readonly SpeechSynthesisVoice[],
  choice: Pick<VoiceChoice, "voiceURI" | "lang">,
): SpeechSynthesisVoice | null {
  const options = voicesFor(voices, choice.lang);
  return options.find((v) => v.voiceURI === choice.voiceURI) ?? options[0] ?? null;
}

/** Device voices sound a little rushed at their own normal speed. */
const DEVICE_PACE = 0.95;

export class BrowserSpeaker implements Speaker {
  onIdle: (() => void) | null = null;
  private queue: string[] = [];
  private current: SpeechSynthesisUtterance | null = null;
  private watchdog: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly synth: SpeechSynthesis,
    private readonly choice: () => VoiceChoice,
  ) {}

  get idle(): boolean {
    return this.current === null && this.queue.length === 0;
  }

  unlock(): void {
    try {
      // A silent utterance inside the gesture satisfies Safari's autoplay rule.
      const u = new SpeechSynthesisUtterance(" ");
      u.volume = 0;
      this.synth.speak(u);
    } catch {
      /* speech simply stays unavailable */
    }
  }

  speak(text: string): void {
    // One sentence at a time: some browsers cut long utterances off part-way.
    const parts = sentences(text);
    if (parts.length === 0) return;
    this.queue.push(...parts);
    this.pump();
  }

  cancel(): void {
    this.queue = [];
    this.current = null;
    this.clearWatchdog();
    try {
      this.synth.cancel();
    } catch {
      /* nothing was speaking */
    }
  }

  private pump(): void {
    if (this.current) return;
    const text = this.queue.shift();
    if (text === undefined) {
      this.onIdle?.();
      return;
    }
    const choice = this.choice();
    const voices = this.synth.getVoices();
    const voice = pickVoice(voices, choice);
    const utterance = new SpeechSynthesisUtterance(text);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = choice.lang;
    }
    utterance.rate = choice.rate * DEVICE_PACE;

    const finished = () => {
      if (this.current !== utterance) return;
      this.current = null;
      this.clearWatchdog();
      this.pump();
    };
    utterance.onend = finished;
    utterance.onerror = finished;
    this.current = utterance;

    // There are voices, but none for this language. German read out by an
    // English voice helps nobody, and the words are on the screen.
    if (!voice && voices.length > 0) {
      queueMicrotask(finished);
      return;
    }
    try {
      this.synth.speak(utterance);
    } catch {
      finished();
      return;
    }
    // Some browsers occasionally never report the end of an utterance.
    // Never let that strand the conversation: move on after a generous wait.
    const expectedMs = 3500 + (text.length * 110) / Math.max(0.5, choice.rate);
    this.watchdog = setTimeout(finished, expectedMs);
  }

  private clearWatchdog() {
    if (this.watchdog) {
      clearTimeout(this.watchdog);
      this.watchdog = null;
    }
  }
}

// --- Our own recordings --------------------------------------------------------

/** A twentieth of a second of nothing. Playing it in a tap lets the same player make sound later. */
function silence(): Blob {
  const samples = 400;
  const wav = new DataView(new ArrayBuffer(44 + samples));
  const ascii = (at: number, text: string) => [...text].forEach((c, i) => wav.setUint8(at + i, c.charCodeAt(0)));
  ascii(0, "RIFF");
  wav.setUint32(4, 36 + samples, true);
  ascii(8, "WAVEfmt ");
  wav.setUint32(16, 16, true);
  wav.setUint16(20, 1, true);
  wav.setUint16(22, 1, true);
  wav.setUint32(24, 8000, true);
  wav.setUint32(28, 8000, true);
  wav.setUint16(32, 1, true);
  wav.setUint16(34, 8, true);
  ascii(36, "data");
  wav.setUint32(40, samples, true);
  // Eight-bit sound rests at the middle of its range.
  for (let i = 0; i < samples; i++) wav.setUint8(44 + i, 128);
  return new Blob([wav], { type: "audio/wav" });
}

export interface NaturalSpeakerDeps {
  /** The recordings, or a promise of them. Null means there are none to be had. */
  book: ClipBook | null | Promise<ClipBook | null>;
  /** Whose voice says this line. */
  role: (text: string) => VoiceRole;
  rate: () => number;
  /** Speaks whatever has no recording. Null where the device has no voice of its own. */
  fallback: Speaker | null;
  player?: HTMLAudioElement;
  fetchClip?: (url: string) => Promise<Blob>;
}

async function fetchClip(url: string): Promise<Blob> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`No recording at ${url}`);
  return res.blob();
}

export class NaturalSpeaker implements Speaker {
  onIdle: (() => void) | null = null;
  private readonly player: HTMLAudioElement;
  private queue: string[] = [];
  private busy = false;
  /** Goes up whenever everything is silenced, so anything still on its way knows it is too late. */
  private turn = 0;
  private playing: { url: string; stop: () => void } | null = null;

  constructor(private readonly deps: NaturalSpeakerDeps) {
    this.player = deps.player ?? new Audio();
    this.player.preload = "auto";
  }

  get idle(): boolean {
    return !this.busy && this.queue.length === 0;
  }

  unlock(): void {
    this.deps.fallback?.unlock();
    try {
      const url = URL.createObjectURL(silence());
      this.player.src = url;
      // Interrupted by the first real line more often than not, which is fine.
      void this.player.play().catch(() => {});
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch {
      /* the device's own voice may still work */
    }
  }

  speak(text: string): void {
    const line = text.trim();
    if (!line) return;
    this.queue.push(line);
    if (!this.busy) void this.run();
  }

  cancel(): void {
    this.turn += 1;
    this.queue = [];
    this.busy = false;
    this.playing?.stop();
    if (this.deps.fallback) {
      this.deps.fallback.onIdle = null;
      this.deps.fallback.cancel();
    }
  }

  private async run(): Promise<void> {
    const turn = this.turn;
    this.busy = true;
    for (let line = this.queue.shift(); line !== undefined; line = this.queue.shift()) {
      const played = await this.play(line, turn);
      if (turn !== this.turn) return;
      if (!played) await this.sayWithDevice(line);
      if (turn !== this.turn) return;
    }
    this.busy = false;
    this.onIdle?.();
  }

  /** False if this line could not be played, and nothing of it was heard. */
  private async play(line: string, turn: number): Promise<boolean> {
    const urls = (await this.deps.book)?.plan(this.deps.role(line), line);
    if (!urls || turn !== this.turn) return false;
    let clips: Blob[];
    try {
      clips = await Promise.all(urls.map(this.deps.fetchClip ?? fetchClip));
    } catch {
      return false;
    }
    let heard = false;
    for (const clip of clips) {
      if (turn !== this.turn) return true;
      const ok = await this.playClip(clip);
      if (!ok) return heard;
      heard = true;
    }
    return true;
  }

  private playClip(clip: Blob): Promise<boolean> {
    return new Promise((resolve) => {
      const { player } = this;
      const url = URL.createObjectURL(clip);
      let watchdog: ReturnType<typeof setTimeout> | undefined;
      const finish = (ok: boolean) => {
        if (this.playing?.url !== url) return;
        this.playing = null;
        clearTimeout(watchdog);
        player.onended = player.onerror = player.onloadedmetadata = null;
        player.pause();
        URL.revokeObjectURL(url);
        resolve(ok);
      };
      // If the end is never reported, move on once it must have come.
      const expectEndWithin = (seconds: number) => {
        clearTimeout(watchdog);
        watchdog = setTimeout(() => finish(true), seconds * 1000);
      };
      this.playing = { url, stop: () => finish(true) };
      player.onended = () => finish(true);
      player.onerror = () => finish(false);
      player.onloadedmetadata = () => {
        if (Number.isFinite(player.duration)) expectEndWithin(player.duration / player.playbackRate + 2);
      };
      player.src = url;
      player.preservesPitch = true;
      player.playbackRate = this.deps.rate();
      expectEndWithin(30);
      player.play().catch(() => finish(false));
    });
  }

  private sayWithDevice(line: string): Promise<void> {
    const { fallback } = this.deps;
    if (!fallback) return Promise.resolve();
    return new Promise((resolve) => {
      fallback.onIdle = () => {
        fallback.onIdle = null;
        resolve();
      };
      fallback.speak(line);
    });
  }
}
