import type { DailySession, DailyStepId, StepStatus } from "./types";

/** What today's session is made of. A short session is the first three steps. */
export interface DailyStep {
  id: DailyStepId;
  title: string;
  detail: string;
  minutes: number;
  /** Where the step happens. Steps without one are answered in place. */
  href?: string;
  action?: string;
}

const STEPS: (DailyStep & { inShort: boolean })[] = [
  { id: "checkin", title: "Check in", detail: "How things feel today, if you’d like to note it.", minutes: 1, inShort: true },
  { id: "exercise", title: "One exercise", detail: "Short, optional and your choice.", minutes: 4, href: "/practice?daily=1", action: "Choose an exercise", inShort: true },
  { id: "talk", title: "A conversation", detail: "Rehearse a scene with a partner who waits.", minutes: 7, href: "/talk?daily=1", action: "Choose a scene", inShort: true },
  { id: "plan", title: "Plan something real", detail: "One conversation out in the world, in your own time.", minutes: 3, href: "/journeys", action: "Open journeys", inShort: false },
  { id: "reflect", title: "Look back", detail: "What today was like, in your own view.", minutes: 2, inShort: false },
];

export function stepsFor(length: DailySession["length"]): DailyStep[] {
  return STEPS.filter((s) => length === "standard" || s.inShort);
}

/** True once every step that belongs to this length of session is done or skipped. */
export function isComplete(length: DailySession["length"], steps: Record<DailyStepId, StepStatus>): boolean {
  return stepsFor(length).every((s) => steps[s.id] !== "todo");
}

/** The step to offer next, or undefined when there is nothing left to offer. */
export function nextStep(session: DailySession): DailyStep | undefined {
  return stepsFor(session.length).find((s) => session.steps[s.id] === "todo");
}
