import { describe, expect, it } from "vitest";
import { initialData } from "../data";
import type { AppData, ConversationSnapshot } from "../types";
import { resolveLaunch, sessionRecord } from "./launch";

const at = "2026-12-01T10:00:00.000Z";
const said = { id: "u1", role: "user", text: "A flat white please", at } as const;

const partWay = (over: Partial<ConversationSnapshot> = {}): ConversationSnapshot => ({
  sessionId: "s1",
  scenarioId: "coffee-order",
  startedAt: at,
  updatedAt: at,
  mode: "text",
  partner: "scripted",
  messages: [{ id: "p1", role: "partner", text: "Hi there! What can I get you?", at }, said],
  draft: "",
  ...over,
});

const withActive = (activeConversation: ConversationSnapshot | null, over: Partial<AppData> = {}): AppData => ({
  ...initialData(),
  activeConversation,
  ...over,
});

describe("coming back to a scene", () => {
  it("picks up the conversation they were part-way through", () => {
    const snap = partWay();
    expect(resolveLaunch({ scenario: "coffee-order" }, withActive(snap))?.restore).toBe(snap);
  });

  it("counts words that were typed but not finished", () => {
    const snap = partWay({ messages: [], draft: "Could I have" });
    expect(resolveLaunch({ scenario: "coffee-order" }, withActive(snap))?.restore).toBe(snap);
  });

  it("starts afresh if they had not said anything yet", () => {
    const snap = partWay({ messages: [{ id: "p1", role: "partner", text: "Hi there!", at }] });
    expect(resolveLaunch({ scenario: "coffee-order" }, withActive(snap))?.restore).toBeUndefined();
  });

  it("starts afresh in any other scene, or on another journey", () => {
    const data = withActive(partWay());
    expect(resolveLaunch({ scenario: "job-interview" }, data)?.restore).toBeUndefined();
    const onJourney = withActive(partWay({ journeyId: "j1" }));
    expect(resolveLaunch({ scenario: "coffee-order" }, onJourney)?.restore).toBeUndefined();
  });

  it("tells one written scene from another", () => {
    const scene = {
      title: "Rent",
      partner: "my landlord",
      setting: "",
      aim: "",
      channel: "in_person",
      whoStarts: "partner",
    } as const;
    const mine = { ...scene, id: "a", createdAt: at, updatedAt: at };
    const other = { ...mine, id: "b", partner: "my neighbour" };
    const snap = partWay({
      scenarioId: resolveLaunch({ scene: "a" }, withActive(null, { scenes: [mine] }))!.scenario.id,
      custom: scene,
    });
    const data = withActive(snap, { scenes: [mine, other] });
    expect(resolveLaunch({ scene: "a" }, data)?.restore).toBe(snap);
    expect(resolveLaunch({ scene: "b" }, data)?.restore).toBeUndefined();
  });
});

describe("what a child can open", () => {
  const scene = {
    id: "a",
    createdAt: at,
    title: "Rent",
    partner: "my landlord",
    setting: "",
    aim: "",
    channel: "in_person",
    whoStarts: "partner",
  } as const;
  const journey = {
    id: "j",
    title: "Ring the landlord",
    scenarioId: "phone-appointment",
    stage: "rehearse",
    createdAt: at,
    updatedAt: at,
    plan: { message: "", why: "", prediction: "", supports: [] },
    rehearsalIds: [],
  } as const;
  const data = (ageGroup: "child" | "adult"): AppData => {
    const d = withActive(null, { scenes: [scene], journeys: [journey as unknown as AppData["journeys"][number]] });
    return { ...d, profile: { ...d.profile, ageGroup } };
  };

  it("is a child’s own scenes, and nothing a grown-up wrote or planned", () => {
    expect(resolveLaunch({ scenario: "playground-hello" }, data("child"))?.scenario.id).toBe("playground-hello");
    for (const params of [{ scene: "a" }, { journey: "j" }, { scenario: "coffee-order" }]) {
      expect(resolveLaunch(params, data("child"))).toBeNull();
      expect(resolveLaunch(params, data("adult"))).not.toBeNull();
    }
  });
});

describe("the record of a conversation", () => {
  it("goes under the name of the scene, or the name the person gave it", () => {
    expect(sessionRecord(partWay(), initialData())?.title).toBe("Ordering a coffee");
    const stutters = { ...initialData(), profile: { ...initialData().profile, term: "stutter" as const } };
    expect(sessionRecord(partWay({ scenarioId: "disclosure-manager" }), stutters)?.title).toBe(
      "Telling your manager you stutter",
    );
    const custom = {
      title: "Telling Jo I stammer",
      partner: "Jo",
      setting: "",
      aim: "",
      channel: "in_person",
      whoStarts: "user",
    } as const;
    expect(sessionRecord(partWay({ scenarioId: "custom", custom }), initialData())?.title).toBe("Telling Jo I stammer");
  });

  it("keeps the words only if they asked for that, and nothing if they never spoke", () => {
    expect(sessionRecord(partWay(), initialData())).not.toHaveProperty("transcript");
    const consents = [{ id: "t", purpose: "transcripts" as const, version: "2026-11-09", grantedAt: at }];
    expect(sessionRecord(partWay(), { ...initialData(), consents })?.transcript).toContainEqual(said);
    expect(sessionRecord(partWay({ messages: [] }), initialData())).toBeNull();
  });
});
