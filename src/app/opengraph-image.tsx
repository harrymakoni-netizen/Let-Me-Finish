import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { ARC } from "@/components/brand";

export const alt = "Let me finish. Your voice, your words, your pace.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// One weight of the display cut: the image renderer can't read variable or woff2 files.
const literata = await readFile(join(process.cwd(), "src/app/fonts/literata-latin-display-600.ttf"));

/** The preview shown when someone shares a link to Let Me Finish. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: "#004a43",
          color: "#eff9f5",
        }}
      >
        <svg width="620" height="413" viewBox="0 0 108 72" style={{ position: "absolute", right: -70, bottom: -60 }}>
          <path d={ARC} fill="#0a5a52" />
          <circle cx="54" cy="57" r="14.5" fill="#ff9ec4" />
        </svg>
        <div style={{ fontSize: 34, color: "#bcdbd3" }}>For adults who stammer</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          {/* The renderer never joins letters itself, so ask for the "fi" by name. */}
          <div style={{ fontSize: 152, letterSpacing: -5, lineHeight: 1 }}>{"Let me \uFB01nish"}</div>
          <div style={{ fontSize: 40, marginTop: 32, maxWidth: 640, lineHeight: 1.35 }}>
            Rehearse real conversations with a partner who waits until you say you’re done.
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Literata", data: literata, style: "normal", weight: 600 }] },
  );
}
