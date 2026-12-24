import { hasConsent, outgrown, withdraw } from "./consent";
import { LANG_IDS, t } from "./i18n";
import { CRISIS_REPLY } from "./safety/screen";
import { ACCENTS } from "./speech/accents";
import type {
  AgeGroup,
  AppData,
  ChatMessage,
  CheckIn,
  ConversationSnapshot,
  DailySession,
  ISO,
  Journey,
  Profile,
  RatingKey,
  Reflection,
  RegionId,
  RoleplaySession,
  SelfRatings,
  Settings,
  TakePart,
  Term,
} from "./types";
import { daysBetween, nowIso } from "./util";

/**
 * Pure functions over the person's data: defaults, retention, export, import.
 * No browser APIs in here, so every privacy rule can be unit-tested.
 */

export const STORAGE_KEY = "lmf:data:v1";
export const UI_PREFS_KEY = "lmf:ui";

export const DEFAULT_SETTINGS: Settings = {
  language: null,
  theme: "system",
  fontScale: 1,
  motion: "system",
  contrast: "system",
  voice: {
    recognizer: "browser",
    speakReplies: true,
    natural: true,
    accent: null,
    voiceURI: null,
    rate: 1,
    autoListen: true,
    // Silence never ends a turn unless the person switches this on themselves.
    autoEnd: { enabled: false, seconds: 8 },
    liveTranscript: true,
    reviewBeforeSend: false,
    sounds: true,
  },
  partner: {
    manner: "warm",
    replyLength: "short",
    scriptedOnly: false,
  },
  retention: {
    transcriptDays: 30,
    historyDays: 0,
  },
};

export const DEFAULT_PROFILE: Profile = {
  ageGroup: "adult",
  term: "stammer",
  goalIds: [],
  situationIds: [],
  experienceIds: [],
  mode: "aloud",
  sessionLength: "standard",
  region: "other",
  personalWords: [],
};

const AGE_GROUPS: readonly AgeGroup[] = ["child", "teen", "adult"];
const TAKE_PART: readonly TakePart[] = ["voice", "aloud", "text"];
const REGIONS: RegionId[] = [
  "uk",
  "ie",
  "us",
  "ca",
  "au",
  "nz",
  "za",
  "in",
  "es",
  "fr",
  "de",
  "it",
  "pt",
  "br",
  "mx",
  "other",
];

export function initialData(now: Date = new Date()): AppData {
  return {
    schema: 1,
    createdAt: nowIso(now),
    account: { mode: "guest" },
    profile: { ...DEFAULT_PROFILE },
    settings: structuredCloneSafe(DEFAULT_SETTINGS),
    consents: [],
    goals: [],
    checkIns: [],
    practice: [],
    roleplays: [],
    journeys: [],
    reflections: [],
    daily: [],
    feedback: [],
    audit: [],
    activeConversation: null,
    savedModuleIds: [],
    scenes: [],
  };
}

function structuredCloneSafe<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** Best first guess from the browser's language; always editable. */
export function guessLocaleDefaults(language: string | undefined): {
  term: Term;
  region: RegionId;
} {
  const tag = (language ?? "").toLowerCase();
  const country = tag.split("-")[1] ?? "";
  const regionByCountry: Record<string, RegionId> = {
    gb: "uk",
    ie: "ie",
    us: "us",
    ca: "ca",
    au: "au",
    nz: "nz",
    za: "za",
    in: "in",
    es: "es",
    fr: "fr",
    de: "de",
    it: "it",
    pt: "pt",
    br: "br",
    mx: "mx",
  };
  // Plain "fr" or "de" says a language and not a country, but one country is by far the likeliest.
  const homeOf: Record<string, RegionId> = { fr: "fr", de: "de", it: "it" };
  const region = regionByCountry[country] ?? (country ? "other" : (homeOf[tag] ?? "other"));
  const stutterRegions: RegionId[] = ["us", "ca", "au", "nz"];
  const term: Term = stutterRegions.includes(region) ? "stutter" : "stammer";
  return { term, region };
}

type Raw = Record<string, unknown>;

function isRecord(v: unknown): v is Raw {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Keep only entries that are objects with text in each of the named fields. */
function records<T>(v: unknown, required: (keyof T & string)[]): T[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x) => isRecord(x) && required.every((k) => typeof x[k] === "string")) as T[];
}

function strings(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

function oneOf<T>(v: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(v as T) ? (v as T) : fallback;
}

function number(v: unknown, min: number, max: number, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
}

function bool(v: unknown, fallback: boolean): boolean {
  return typeof v === "boolean" ? v : fallback;
}

function text(v: unknown): string {
  return typeof v === "string" ? v : "";
}

const RATING_KEYS: RatingKey[] = ["confidence", "participation", "effort", "avoidance"];

/** Only whole ratings from 1 to 5 count; anything else is left out. */
function cleanRatings(v: unknown): SelfRatings {
  const out: SelfRatings = {};
  if (!isRecord(v)) return out;
  for (const key of RATING_KEYS) {
    const n = v[key];
    if (n === 1 || n === 2 || n === 3 || n === 4 || n === 5) out[key] = n;
  }
  return out;
}

function cleanMessages(v: unknown): ChatMessage[] {
  return records<ChatMessage>(v, ["id", "role", "text", "at"])
    .filter((m) => m.role === "user" || m.role === "partner")
    .map((m) => ({ ...m, via: oneOf(m.via, [...TAKE_PART, undefined], undefined) }))
    // Conversations saved before replies carried this mark.
    .map((m) => (m.text === CRISIS_REPLY ? { ...m, support: true } : m));
}

function cleanSettings(v: unknown): Settings {
  const d = DEFAULT_SETTINGS;
  const raw = isRecord(v) ? v : {};
  const voice = isRecord(raw.voice) ? raw.voice : {};
  const autoEnd = isRecord(voice.autoEnd) ? voice.autoEnd : {};
  const partner = isRecord(raw.partner) ? raw.partner : {};
  const retention = isRecord(raw.retention) ? raw.retention : {};
  return {
    language: oneOf(raw.language, [...LANG_IDS, null], d.language),
    theme: oneOf(raw.theme, ["system", "light", "dark"] as const, d.theme),
    fontScale: oneOf(raw.fontScale, [1, 1.125, 1.25, 1.5] as const, d.fontScale),
    motion: oneOf(raw.motion, ["system", "reduce"] as const, d.motion),
    contrast: oneOf(raw.contrast, ["system", "more"] as const, d.contrast),
    voice: {
      recognizer: oneOf(voice.recognizer, ["browser", "ondevice"] as const, d.voice.recognizer),
      speakReplies: bool(voice.speakReplies, d.voice.speakReplies),
      natural: bool(voice.natural, d.voice.natural),
      accent: oneOf(voice.accent, [...ACCENTS, null], d.voice.accent),
      voiceURI: typeof voice.voiceURI === "string" ? voice.voiceURI : null,
      rate: number(voice.rate, 0.6, 1.3, d.voice.rate),
      autoListen: bool(voice.autoListen, d.voice.autoListen),
      autoEnd: {
        enabled: bool(autoEnd.enabled, d.voice.autoEnd.enabled),
        // Never shorter than four seconds, whatever a file says.
        seconds: number(autoEnd.seconds, 4, 20, d.voice.autoEnd.seconds),
      },
      liveTranscript: bool(voice.liveTranscript, d.voice.liveTranscript),
      reviewBeforeSend: bool(voice.reviewBeforeSend, d.voice.reviewBeforeSend),
      sounds: bool(voice.sounds, d.voice.sounds),
    },
    partner: {
      manner: oneOf(partner.manner, ["warm", "neutral", "brisk"] as const, d.partner.manner),
      replyLength: oneOf(partner.replyLength, ["short", "medium"] as const, d.partner.replyLength),
      scriptedOnly: bool(partner.scriptedOnly, d.partner.scriptedOnly),
    },
    retention: {
      transcriptDays: oneOf(retention.transcriptDays, [0, 7, 30, 90] as const, d.retention.transcriptDays),
      historyDays: oneOf(retention.historyDays, [0, 90, 365] as const, d.retention.historyDays),
    },
  };
}

function cleanProfile(v: unknown): Profile {
  const d = DEFAULT_PROFILE;
  const raw = isRecord(v) ? v : {};
  const ageGroup = oneOf(raw.ageGroup, AGE_GROUPS, d.ageGroup);
  return {
    ageGroup,
    preferredName: text(raw.preferredName).trim() || undefined,
    term: oneOf(raw.term, ["stammer", "stutter"] as const, d.term),
    goalIds: strings(raw.goalIds),
    situationIds: strings(raw.situationIds),
    experienceIds: strings(raw.experienceIds),
    // Whatever a file says, a child's conversations never use the microphone.
    mode: ageGroup === "child" ? "aloud" : oneOf(raw.mode, TAKE_PART, d.mode),
    sessionLength: oneOf(raw.sessionLength, ["short", "standard"] as const, d.sessionLength),
    region: oneOf(raw.region, REGIONS, d.region),
    personalWords: records(raw.personalWords, ["id", "text"]),
    cardText: text(raw.cardText).trim() || undefined,
  };
}

function cleanJourney(j: Journey): Journey {
  const plan: Raw = isRecord(j.plan) ? (j.plan as unknown as Raw) : {};
  const reflection = isRecord(j.reflection) ? cleanReflection(j.reflection as Reflection) : undefined;
  const stage = oneOf(j.stage, ["prepare", "rehearse", "attempt", "reflect", "done"] as const, "prepare");
  return {
    ...j,
    stage,
    updatedAt: j.updatedAt ?? j.createdAt,
    plan: {
      message: text(plan.message),
      why: text(plan.why),
      prediction: text(plan.prediction),
      supports: strings(plan.supports),
      ...(typeof plan.ownSupport === "string" ? { ownSupport: plan.ownSupport } : {}),
    },
    rehearsalIds: strings(j.rehearsalIds),
    reflection,
  };
}

function cleanReflection(r: Reflection): Reflection {
  return { ...r, ratings: cleanRatings(r.ratings), helped: strings(r.helped) };
}

function cleanDaily(d: DailySession): DailySession {
  const steps: Raw = isRecord(d.steps) ? (d.steps as unknown as Raw) : {};
  const status = (id: string) => oneOf(steps[id], ["todo", "done", "skipped"] as const, "todo");
  return {
    ...d,
    length: oneOf(d.length, ["short", "standard"] as const, "standard"),
    steps: {
      checkin: status("checkin"),
      exercise: status("exercise"),
      talk: status("talk"),
      plan: status("plan"),
      reflect: status("reflect"),
    },
  };
}

function cleanConversation(v: unknown): ConversationSnapshot | null {
  if (!isRecord(v)) return null;
  const [snap] = records<ConversationSnapshot>([v], ["sessionId", "scenarioId", "startedAt", "updatedAt"]);
  if (!snap) return null;
  return {
    ...snap,
    mode: oneOf(snap.mode, TAKE_PART, "text"),
    partner: oneOf(snap.partner, ["ai", "scripted"] as const, "scripted"),
    messages: cleanMessages(snap.messages),
    draft: text(snap.draft),
  };
}

const FELT = ["good", "okay", "hard"] as const;

function cleanRoleplay(r: RoleplaySession): RoleplaySession {
  const { transcript, ratings, felt, ...rest } = r;
  return {
    ...rest,
    userTurns: number(r.userTurns, 0, 10_000, 0),
    ...(felt && FELT.includes(felt) ? { felt } : {}),
    ...(ratings ? { ratings: cleanRatings(ratings) } : {}),
    ...(Array.isArray(transcript) ? { transcript: cleanMessages(transcript) } : {}),
  };
}

/**
 * Rebuild a complete, well-formed record from whatever was saved. Data from an
 * older build is filled in from defaults, and anything malformed in an
 * imported file is dropped, so no screen ever has to cope with a broken entry.
 */
export function normalise(input: unknown, now: Date = new Date()): AppData {
  const data = rebuild(input, now);
  // A file can say anything. What an age group can't have stays off all the same.
  return outgrown(data).reduce(withdraw, data);
}

function rebuild(input: unknown, now: Date): AppData {
  const base = initialData(now);
  if (!isRecord(input)) return base;
  const raw = input;
  const account = isRecord(raw.account) ? raw.account : {};
  return {
    schema: 1,
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : base.createdAt,
    ageConfirmedAt: typeof raw.ageConfirmedAt === "string" ? raw.ageConfirmedAt : undefined,
    grownUpAt: typeof raw.grownUpAt === "string" ? raw.grownUpAt : undefined,
    onboardedAt: typeof raw.onboardedAt === "string" ? raw.onboardedAt : undefined,
    account:
      account.mode === "guest" || account.mode === "account"
        ? ({ ...account } as unknown as AppData["account"])
        : base.account,
    profile: cleanProfile(raw.profile),
    settings: cleanSettings(raw.settings),
    consents: records(raw.consents, ["id", "purpose", "version", "grantedAt"]),
    goals: records(raw.goals, ["id", "text"]),
    checkIns: records<CheckIn>(raw.checkIns, ["id", "at"]).map((c) => ({ ...c, ratings: cleanRatings(c.ratings) })),
    practice: records(raw.practice, ["id", "moduleId", "completedAt"]),
    roleplays: records<RoleplaySession>(raw.roleplays, ["id", "scenarioId", "title", "startedAt", "endedAt"]).map(cleanRoleplay),
    journeys: records<Journey>(raw.journeys, ["id", "title", "createdAt"]).map(cleanJourney),
    reflections: records<Reflection>(raw.reflections, ["id", "at"]).map(cleanReflection),
    daily: records<DailySession>(raw.daily, ["id", "day", "startedAt"]).map(cleanDaily),
    feedback: records(raw.feedback, ["id", "at", "kind", "detail"]),
    audit: records(raw.audit, ["id", "at", "action"]),
    activeConversation: cleanConversation(raw.activeConversation),
    savedModuleIds: strings(raw.savedModuleIds),
    scenes: records(raw.scenes, ["id", "title", "partner", "setting", "aim", "channel", "whoStarts"]),
  };
}

// --- Retention ---------------------------------------------------------------

export interface PruneResult {
  data: AppData;
  transcriptsRemoved: number;
  recordsRemoved: number;
  changed: boolean;
}

const STALE_CONVERSATION_HOURS = 24;
const MAX_AUDIT_EVENTS = 500;
const MAX_DAILY_SESSIONS = 120;

/**
 * Apply the person's retention choices. Runs when the app opens and after any
 * change to those choices.
 */
export function pruneExpired(data: AppData, now: Date = new Date()): PruneResult {
  let transcriptsRemoved = 0;
  let recordsRemoved = 0;
  const keepTranscripts = hasConsent(data.consents, "transcripts");
  const tDays = data.settings.retention.transcriptDays;
  const hDays = data.settings.retention.historyDays;
  const tooOld = (at: ISO, days: number) => days > 0 && daysBetween(at, now) > days;

  let roleplays = data.roleplays.map((r) => {
    if (!r.transcript) return r;
    if (!keepTranscripts || tooOld(r.endedAt, tDays)) {
      transcriptsRemoved++;
      const rest = { ...r };
      delete rest.transcript;
      return rest;
    }
    return r;
  });

  let { practice, checkIns, reflections, daily, journeys } = data;
  if (hDays > 0) {
    const before = roleplays.length + practice.length + checkIns.length + reflections.length;
    roleplays = roleplays.filter((r) => !tooOld(r.endedAt, hDays));
    practice = practice.filter((p) => !tooOld(p.completedAt, hDays));
    checkIns = checkIns.filter((c) => !tooOld(c.at, hDays));
    reflections = reflections.filter((r) => !tooOld(r.at, hDays));
    const beforeJ = journeys.length;
    // Journeys still in progress are never pruned out from under the person.
    journeys = journeys.filter((j) => !(j.stage === "done" && tooOld(j.updatedAt, hDays)));
    recordsRemoved =
      before -
      (roleplays.length + practice.length + checkIns.length + reflections.length) +
      (beforeJ - journeys.length);
    daily = daily.filter((d) => !tooOld(d.startedAt, hDays));
  }
  if (daily.length > MAX_DAILY_SESSIONS) daily = daily.slice(-MAX_DAILY_SESSIONS);

  let activeConversation = data.activeConversation;
  if (
    activeConversation &&
    daysBetween(activeConversation.updatedAt, now) * 24 > STALE_CONVERSATION_HOURS
  ) {
    activeConversation = null;
    transcriptsRemoved++;
  }

  const audit =
    data.audit.length > MAX_AUDIT_EVENTS ? data.audit.slice(-MAX_AUDIT_EVENTS) : data.audit;

  const changed =
    transcriptsRemoved > 0 ||
    recordsRemoved > 0 ||
    daily.length !== data.daily.length ||
    audit.length !== data.audit.length;

  if (!changed) return { data, transcriptsRemoved, recordsRemoved, changed };
  return {
    data: { ...data, roleplays, practice, checkIns, reflections, daily, journeys, audit, activeConversation },
    transcriptsRemoved,
    recordsRemoved,
    changed,
  };
}

// --- Export / import ---------------------------------------------------------

export interface ExportBundle {
  app: "Let Me Finish";
  format: 1;
  exportedAt: ISO;
  note: string;
  data: AppData;
}

export function buildExport(data: AppData, now: Date = new Date()): ExportBundle {
  return {
    app: "Let Me Finish",
    format: 1,
    exportedAt: nowIso(now),
    note: t(
      "This file contains everything Let Me Finish holds about you on this device. It is yours: keep it, share it with someone you trust, or import it on another device.",
    ),
    data: structuredCloneSafe(data),
  };
}

export function parseImport(text: string, now: Date = new Date()): AppData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(t("That file couldn’t be read. It may be damaged, or not an export at all."));
  }
  const bundle = parsed as Partial<ExportBundle>;
  if (!bundle || bundle.app !== "Let Me Finish" || !bundle.data) {
    throw new Error(t("That doesn’t look like a Let Me Finish export."));
  }
  if ((bundle.data as AppData).schema !== 1) {
    throw new Error(t("That export was made by a newer version of the app."));
  }
  return normalise(bundle.data, now);
}

// --- Derived views used by Home and Progress ---------------------------------

export interface RatedMoment {
  at: ISO;
  ratings: SelfRatings;
  source: "checkin" | "conversation" | "reflection";
}

/** Every moment the person chose to rate something, oldest first. */
export function ratedMoments(data: AppData): RatedMoment[] {
  const out: RatedMoment[] = [];
  for (const c of data.checkIns) out.push({ at: c.at, ratings: c.ratings, source: "checkin" });
  for (const r of data.roleplays)
    if (r.ratings && hasAnyRating(r.ratings))
      out.push({ at: r.endedAt, ratings: r.ratings, source: "conversation" });
  for (const r of data.reflections) out.push({ at: r.at, ratings: r.ratings, source: "reflection" });
  return out.filter((m) => hasAnyRating(m.ratings)).sort((a, b) => a.at.localeCompare(b.at));
}

export function hasAnyRating(r: SelfRatings): boolean {
  return (
    r.confidence !== undefined ||
    r.participation !== undefined ||
    r.effort !== undefined ||
    r.avoidance !== undefined
  );
}

export function seriesFor(moments: RatedMoment[], key: RatingKey): { at: ISO; value: number }[] {
  return moments
    .filter((m) => m.ratings[key] !== undefined)
    .map((m) => ({ at: m.at, value: m.ratings[key] as number }));
}

/** Real-world situations the person went into, however they went. */
export function situationsAttempted(data: AppData): number {
  return data.journeys.filter((j) => j.attempt && j.attempt.outcome !== "not_yet").length;
}
