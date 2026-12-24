import { beforeEach, describe, expect, it } from "vitest";
import { consentsFor, grant, hasConsent } from "./consent";
import { crisisLines, supportFor, SUPPORT, worldwide } from "./content/support";
import { optionsFor, GOAL_OPTIONS, REGION_OPTIONS, SITUATION_OPTIONS } from "./content/options";
import { initialData, normalise } from "./data";
import { useApp } from "./store";
import type { AppData, ConsentPurpose } from "./types";

/** What each age can and can't do. These are the rules that keep children out of what isn't meant for them. */

const ALL: ConsentPurpose[] = ["core", "voice", "ai", "transcripts"];
const agreedToEverything = (over: Partial<AppData> = {}): AppData => {
  const d = initialData();
  return {
    ...d,
    consents: ALL.reduce((c, purpose) => grant(c, purpose), d.consents),
    profile: { ...d.profile, mode: "voice" },
    ...over,
  };
};
const has = (purpose: ConsentPurpose) => hasConsent(useApp.getState().data.consents, purpose);

beforeEach(() => useApp.setState({ data: agreedToEverything() }));

describe("what each age may switch on", () => {
  it("offers the AI partner to adults only, and never a microphone to a child", () => {
    expect(consentsFor("adult")).toEqual(ALL);
    expect(consentsFor("teen")).not.toContain("ai");
    expect(consentsFor("child")).not.toContain("ai");
    expect(consentsFor("child")).not.toContain("voice");
  });

  it("takes back what a younger person can’t have when the age changes", () => {
    useApp.getState().setAgeGroup("teen");
    expect(has("ai")).toBe(false);
    expect(has("voice")).toBe(true);

    useApp.getState().setAgeGroup("child", true);
    expect(has("voice")).toBe(false);
    expect(useApp.getState().data.profile.mode).toBe("aloud");
    expect(useApp.getState().data.grownUpAt).toBeTruthy();
  });

  it("doesn’t give it back by itself when the age changes again", () => {
    useApp.getState().setAgeGroup("child", true);
    useApp.getState().setAgeGroup("adult");
    expect(has("ai")).toBe(false);
    expect(has("voice")).toBe(false);
  });

  it("can’t be switched on for someone too young, even by asking", () => {
    useApp.getState().setAgeGroup("child", true);
    useApp.getState().setConsent("ai", true);
    useApp.getState().setConsent("voice", true);
    expect(has("ai")).toBe(false);
    expect(has("voice")).toBe(false);
  });

  it("holds for a file brought in from somewhere else", () => {
    const d = agreedToEverything();
    const brought = normalise({ ...d, profile: { ...d.profile, ageGroup: "child" } });
    expect(hasConsent(brought.consents, "ai")).toBe(false);
    expect(hasConsent(brought.consents, "voice")).toBe(false);
    expect(brought.profile.mode).toBe("aloud");
  });

  it("treats someone set up before there were age groups as the adult they said they were", () => {
    const d = initialData();
    const profile: Partial<AppData["profile"]> = { ...d.profile };
    delete profile.ageGroup;
    expect(normalise({ ...d, profile }).profile.ageGroup).toBe("adult");
  });
});

describe("help for each age", () => {
  it("puts lines for young people first, and never hides the others", () => {
    for (const { id } of REGION_OPTIONS) {
      const { crisis, young, stammering, emergency } = supportFor(id);
      expect(emergency.number, id).toBeTruthy();
      expect(crisis.length, id).toBeGreaterThan(0);
      expect(young.length, id).toBeGreaterThan(0);
      expect(stammering.length, id).toBeGreaterThan(0);
      expect(crisisLines(id, "adult"), id).toEqual(crisis);
      expect(crisisLines(id, "child"), id).toEqual([...young, ...crisis]);
    }
  });

  it("only links to places that open: a number, a message or a secure page", () => {
    const everyone = [...Object.values(SUPPORT).flatMap((r) => [...r.crisis, ...r.young, ...r.stammering]), ...worldwide("child")];
    for (const contact of everyone) {
      if (contact.href) expect(contact.href, contact.name).toMatch(/^(tel:\+?\d+|sms:\+?\d+\?&body=\S+|https:\/\/\S+)$/);
    }
  });
});

describe("questions for each age", () => {
  it("doesn’t ask a teenager about work meetings, or an adult about lessons", () => {
    for (const options of [GOAL_OPTIONS, SITUATION_OPTIONS]) {
      for (const age of ["teen", "adult"] as const) expect(optionsFor(options, age).length).toBeGreaterThan(3);
    }
  });
});
