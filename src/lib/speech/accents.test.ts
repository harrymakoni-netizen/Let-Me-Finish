import { describe, expect, it } from "vitest";
import { LANG_IDS } from "../i18n";
import { ACCENTS_FOR, ACCENT_NAMES, accentFor } from "./accents";

describe("which accent someone hears", () => {
  it("is the one they chose, as long as it belongs to their language", () => {
    expect(accentFor("en", "en-US", ["en-GB"])).toBe("en-US");
    expect(accentFor("es", "en-US", ["es-ES"])).toBe("es-ES");
    expect(accentFor("de", "es-419")).toBe("de-DE");
  });

  it("is otherwise the nearest to their browser’s", () => {
    expect(accentFor("en", null, ["en-US", "en"])).toBe("en-US");
    expect(accentFor("en", null, ["en-CA"])).toBe("en-US");
    expect(accentFor("en", null, ["en-ZA"])).toBe("en-GB");
    expect(accentFor("es", null, ["es-MX"])).toBe("es-419");
    expect(accentFor("es", null, ["es"])).toBe("es-419");
    expect(accentFor("es", null, ["es-ES"])).toBe("es-ES");
    expect(accentFor("fr", null, ["fr-CA"])).toBe("fr-FR");
  });

  it("has a name wherever there is a choice to make", () => {
    for (const lang of LANG_IDS) {
      if (ACCENTS_FOR[lang].length > 1) for (const id of ACCENTS_FOR[lang]) expect(ACCENT_NAMES[id], id).toBeTruthy();
    }
  });
});
