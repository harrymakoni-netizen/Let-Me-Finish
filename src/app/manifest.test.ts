import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import manifest from "./manifest";

describe("the installed app", () => {
  it("turns with the phone, for people whose phone is mounted sideways", () => {
    expect(manifest().orientation).toBeUndefined();
  });

  it("points only at icons that are there", () => {
    const icons = manifest().icons ?? [];
    expect(icons.length).toBeGreaterThan(0);
    for (const { src } of icons) expect(existsSync(`public${src}`), src).toBe(true);
  });
});
