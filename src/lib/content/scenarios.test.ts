import { afterEach, describe, expect, it } from "vitest";
import { hasArt } from "@/components/scene-art";
import { speak } from "../i18n";
import { KIDS_PLACES, KIDS_TALKS, STORIES } from "./kids";
import { ALL_SCENARIOS, SCENARIOS, getScenario, namesFrom, partnerNames, scenariosFor, suits } from "./scenarios";

afterEach(() => speak("en", null));

describe("what a partner is called", () => {
  it("uses the name alone when there is one", () => {
    expect(namesFrom("Sam, a barista")).toEqual({ mid: "Sam", start: "Sam", full: "Sam, a barista", isName: true });
    expect(namesFrom("Dr Okafor, a lecturer").mid).toBe("Dr Okafor");
    expect(namesFrom("Mary-Kate O’Neill, from HR").mid).toBe("Mary-Kate O’Neill");
    expect(namesFrom("Priya").isName).toBe(true);
  });

  it("fits a description into the sentence", () => {
    expect(namesFrom("A small, attentive audience")).toEqual({
      mid: "a small, attentive audience",
      start: "A small, attentive audience",
      full: "a small, attentive audience",
      isName: false,
    });
    expect(namesFrom("the other person").start).toBe("The other person");
    expect(namesFrom("mum").start).toBe("Mum");
  });

  it("says a person’s own words back to them", () => {
    expect(namesFrom("my landlord")).toMatchObject({ mid: "your landlord", start: "Your landlord" });
    expect(namesFrom("My landlord, Mr Reed").mid).toBe("your landlord, Mr Reed");
    expect(namesFrom("My GP").mid).toBe("your GP");
    expect(namesFrom("the receptionist at my GP surgery").start).toBe("The receptionist at your GP surgery");
    // A name, not a possessive.
    expect(namesFrom("My Linh, a friend").mid).toBe("My Linh");
  });

  it("reads well at the start of a sentence for every built-in scene", () => {
    for (const s of ALL_SCENARIOS) {
      const { mid, start } = partnerNames(s);
      expect(start).toMatch(/^\p{Lu}/u);
      expect(mid).not.toMatch(/^(A|An|The|Your) /);
    }
  });

  it("says it back in the language it was written in", () => {
    speak("es", {});
    expect(namesFrom("mi jefe")).toMatchObject({ mid: "tu jefe", start: "Tu jefe" });
    speak("fr", {});
    expect(namesFrom("ma propriétaire, Mme Roy").mid).toBe("votre propriétaire, Mme Roy");
    speak("de", {});
    expect(namesFrom("Mein Chef").start).toBe("Dein Chef");
    speak("it", {});
    expect(namesFrom("L’impiegata allo sportello").mid).toBe("l’impiegata allo sportello");
  });
});

describe("pictures", () => {
  it("has one for every scene and every page of every story", () => {
    for (const s of ALL_SCENARIOS) expect(hasArt(s.id), s.id).toBe(true);
    for (const story of STORIES) for (const page of story.pages) expect(hasArt(page.art), page.art).toBe(true);
  });
});

describe("where children find their talks", () => {
  it("puts every talk in exactly one place", () => {
    expect(KIDS_PLACES.flatMap((p) => p.talks).sort()).toEqual(KIDS_TALKS.map((s) => s.id).sort());
  });
});

describe("scenes for each age", () => {
  const ids = (age: "child" | "teen" | "adult") => new Set(ALL_SCENARIOS.filter((s) => suits(s, age)).map((s) => s.id));

  it("gives children their own scenes and nobody else’s", () => {
    const child = ids("child");
    expect(child.size).toBeGreaterThanOrEqual(10);
    for (const id of ids("teen")) expect(child.has(id), id).toBe(false);
    for (const id of ids("adult")) expect(child.has(id), id).toBe(false);
  });

  it("keeps work for adults and school for teenagers", () => {
    expect(suits(getScenario("job-interview")!, "teen")).toBe(false);
    expect(suits(getScenario("disclosure-manager")!, "teen")).toBe(false);
    expect(suits(getScenario("saturday-job")!, "adult")).toBe(false);
    expect(suits(getScenario("coffee-order")!, "teen")).toBe(true);
    expect(ids("teen").size).toBeGreaterThanOrEqual(10);
  });

  it("only gives the AI partner scenes for adults", () => {
    for (const s of ALL_SCENARIOS) {
      if (s.brief) expect(suits(s, "adult"), s.id).toBe(true);
      else expect(suits(s, "adult"), s.id).toBe(false);
    }
  });

  it("puts the most relevant scenes first for the situations someone chose", () => {
    expect(scenariosFor(["phone_calls"], "adult")[0].channel).toBe("phone");
    expect(scenariosFor(["interviews"], "adult")[0].id).toBe("job-interview");
    expect(scenariosFor(["interviews"], "teen")[0].id).toBe("saturday-job");
    expect(scenariosFor([], "adult")).toHaveLength(SCENARIOS.filter((s) => suits(s, "adult")).length);
  });
});
