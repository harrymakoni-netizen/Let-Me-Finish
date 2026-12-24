import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClipBook, clipId } from "./clips";
import { NaturalSpeaker, voicesFor, type NaturalSpeakerDeps, type Speaker } from "./speaker";

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A sound player whose recordings end when the test says so. */
class Player {
  src = "";
  preload = "";
  duration = 2;
  playbackRate = 1;
  preservesPitch = false;
  stopped = false;
  broken = false;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onloadedmetadata: (() => void) | null = null;
  play() {
    this.stopped = false;
    return this.broken ? Promise.reject(new Error("not allowed")) : Promise.resolve();
  }
  pause() {
    this.stopped = true;
  }
}

/** The device's own voice, which finishes when the test says so. */
class Device implements Speaker {
  said: string[] = [];
  silenced = 0;
  idle = true;
  onIdle: (() => void) | null = null;
  speak(text: string) {
    this.said.push(text);
  }
  cancel() {
    this.silenced += 1;
  }
  unlock() {}
}

const RECORDED = ["Of course.", "What size would you like?", "Here you go."];

function setUp(overrides: Partial<NaturalSpeakerDeps> = {}) {
  const player = new Player();
  const device = new Device();
  const book = new ClipBook(
    "en-GB",
    RECORDED.map((line) => clipId("man", line)),
  );
  const speaker = new NaturalSpeaker({
    book,
    role: () => "man",
    rate: () => 1,
    fallback: device,
    player: player as unknown as HTMLAudioElement,
    fetchClip: async (url) => new Blob([url]),
    ...overrides,
  });
  const idle = vi.fn();
  speaker.onIdle = idle;
  return { speaker, player, device, idle };
}

describe("the natural voice", () => {
  /** What each address handed to the player stands for. */
  let playing: Map<string, string>;
  const line = (player: Player) => RECORDED.find((text) => playing.get(player.src)?.includes(clipId("man", text)));

  beforeEach(() => {
    playing = new Map();
    let n = 0;
    vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
      const url = `blob:${++n}`;
      void (blob as Blob).text().then((path) => playing.set(url, path));
      return url;
    });
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("plays each line in turn, and says when there is nothing left", async () => {
    const { speaker, player, device, idle } = setUp();
    speaker.speak("Of course. What size would you like?");
    speaker.speak("Here you go.");
    expect(speaker.idle).toBe(false);
    for (const text of RECORDED) {
      await settle();
      expect(line(player)).toBe(text);
      expect(idle).not.toHaveBeenCalled();
      player.onended!();
    }
    await settle();
    expect(idle).toHaveBeenCalledTimes(1);
    expect(speaker.idle).toBe(true);
    expect(device.said).toEqual([]);
  });

  it("speaks as fast or slowly as they like, without sounding any higher or lower", async () => {
    const { speaker, player } = setUp({ rate: () => 0.8 });
    speaker.speak("Of course.");
    await settle();
    expect(player).toMatchObject({ playbackRate: 0.8, preservesPitch: true });
  });

  it("leaves a line nobody recorded to the device, in its turn", async () => {
    const { speaker, player, device, idle } = setUp();
    speaker.speak("What was the name?");
    speaker.speak("Here you go.");
    await settle();
    expect(device.said).toEqual(["What was the name?"]);
    expect(player.src).toBe("");
    device.onIdle!();
    await settle();
    expect(line(player)).toBe("Here you go.");
    player.onended!();
    await settle();
    expect(idle).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["can’t be fetched", { fetchClip: () => Promise.reject(new Error("offline")) }],
    ["were never listed", { book: Promise.resolve(null) }],
  ])("uses the device if the recordings %s", async (_, deps) => {
    const { speaker, device } = setUp(deps);
    speaker.speak("Of course.");
    await settle();
    expect(device.said).toEqual(["Of course."]);
  });

  it("uses the device if the browser won’t play them", async () => {
    const { speaker, player, device } = setUp();
    player.broken = true;
    speaker.speak("Of course.");
    await settle();
    expect(device.said).toEqual(["Of course."]);
  });

  it("falls silent the moment someone takes the floor", async () => {
    const { speaker, player, device, idle } = setUp();
    speaker.speak("Of course.");
    speaker.speak("Here you go.");
    await settle();
    speaker.cancel();
    expect(player.stopped).toBe(true);
    expect(device.silenced).toBe(1);
    expect(speaker.idle).toBe(true);
    await settle();
    expect(line(player)).toBe("Of course.");
    expect(idle).not.toHaveBeenCalled();
  });

  it("never plays something that arrives after it was silenced", async () => {
    let arrive: (clip: Blob) => void = () => {};
    const { speaker, player, device } = setUp({ fetchClip: () => new Promise((resolve) => (arrive = resolve)) });
    speaker.speak("Of course.");
    await settle();
    speaker.cancel();
    arrive(new Blob(["late"]));
    await settle();
    expect(player.src).toBe("");
    expect(device.said).toEqual([]);
  });

  it("carries on if the browser never says a recording has ended", async () => {
    const { speaker, player, idle } = setUp();
    speaker.speak("Of course.");
    await settle();
    vi.useFakeTimers();
    player.onloadedmetadata!();
    await vi.advanceTimersByTimeAsync(3900);
    expect(idle).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    expect(idle).toHaveBeenCalledTimes(1);
  });
});

describe("the device’s voices", () => {
  const voice = (name: string, lang: string, localService = true, isDefault = false) =>
    ({ name, lang, localService, default: isDefault, voiceURI: name }) as SpeechSynthesisVoice;

  it("come most lifelike first, and never with one that sends the words away on top", () => {
    const voices = [
      voice("Fred", "en-US", true, true),
      voice("Cloud Natural", "en-GB", false),
      voice("Daniel", "en-GB"),
      voice("Serena (Premium)", "en-GB"),
      voice("Mónica", "es-ES"),
    ];
    expect(voicesFor(voices, "en-GB").map((v) => v.name)).toEqual(["Serena (Premium)", "Daniel", "Fred", "Cloud Natural"]);
  });
});
