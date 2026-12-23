import { describe, expect, it } from "vitest";
import { isComplete, nextStep, stepsFor } from "./daily";
import type { DailySession } from "./types";

const session = (length: DailySession["length"], patch: Partial<DailySession["steps"]> = {}): DailySession => ({
  id: "d",
  day: "2026-12-01",
  length,
  startedAt: "2026-12-01T09:00:00.000Z",
  steps: { checkin: "todo", exercise: "todo", talk: "todo", plan: "todo", reflect: "todo", ...patch },
});

describe("daily session", () => {
  it("a short session is three steps, a standard one is five", () => {
    expect(stepsFor("short").map((s) => s.id)).toEqual(["checkin", "exercise", "talk"]);
    expect(stepsFor("standard")).toHaveLength(5);
  });

  it("a short session completes without the steps it never offered", () => {
    const steps = session("short", { checkin: "done", exercise: "skipped", talk: "done" }).steps;
    expect(isComplete("short", steps)).toBe(true);
    expect(isComplete("standard", steps)).toBe(false);
  });

  it("offers the first step still to do, and nothing once finished", () => {
    expect(nextStep(session("short", { checkin: "skipped" }))?.id).toBe("exercise");
    expect(nextStep(session("short", { checkin: "done", exercise: "done", talk: "done" }))).toBeUndefined();
  });
});
