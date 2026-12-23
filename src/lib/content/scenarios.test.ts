import { describe, expect, it } from "vitest";
import { SCENARIOS, partnerNames } from "./scenarios";

describe("what a partner is called", () => {
  it("uses the name alone when there is one", () => {
    expect(partnerNames("Sam, a barista")).toEqual({ mid: "Sam", start: "Sam", full: "Sam, a barista", isName: true });
    expect(partnerNames("Dr Okafor, a lecturer").mid).toBe("Dr Okafor");
    expect(partnerNames("Mary-Kate O’Neill, from HR").mid).toBe("Mary-Kate O’Neill");
    expect(partnerNames("Priya").isName).toBe(true);
  });

  it("fits a description into the sentence", () => {
    expect(partnerNames("A small, attentive audience")).toEqual({
      mid: "a small, attentive audience",
      start: "A small, attentive audience",
      full: "a small, attentive audience",
      isName: false,
    });
    expect(partnerNames("the other person").start).toBe("The other person");
    expect(partnerNames("mum").start).toBe("Mum");
  });

  it("says a person’s own words back to them", () => {
    expect(partnerNames("my landlord")).toMatchObject({ mid: "your landlord", start: "Your landlord" });
    expect(partnerNames("My landlord, Mr Reed").mid).toBe("your landlord, Mr Reed");
    expect(partnerNames("My GP").mid).toBe("your GP");
    expect(partnerNames("the receptionist at my GP surgery").start).toBe("The receptionist at your GP surgery");
    // A name, not a possessive.
    expect(partnerNames("My Linh, a friend").mid).toBe("My Linh");
  });

  it("reads well at the start of a sentence for every built-in scene", () => {
    for (const s of SCENARIOS) {
      const { mid, start } = partnerNames(s.partner);
      expect(start).toMatch(/^\p{Lu}/u);
      expect(mid).not.toMatch(/^(A|An|The|Your) /);
    }
  });
});
