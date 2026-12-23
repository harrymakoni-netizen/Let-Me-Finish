import { ImageResponse } from "next/og";

export const alt = "Let me finish. Your voice, your words, your pace.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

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
          background: "#15122f",
          color: "#f4f2ff",
        }}
      >
        <div
          style={{
            position: "absolute",
            right: -120,
            bottom: -160,
            width: 520,
            height: 520,
            borderRadius: 520,
            background: "linear-gradient(140deg, #a34fe0 0%, #5b45e8 48%, #2470e8 100%)",
          }}
        />
        <div style={{ fontSize: 34, color: "#b7b2d6" }}>For adults who stammer</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 148, letterSpacing: -7, lineHeight: 1 }}>Let me finish</div>
          <div style={{ fontSize: 40, marginTop: 32, maxWidth: 640, lineHeight: 1.35 }}>
            Rehearse real conversations with a partner who waits until you say you’re done.
          </div>
        </div>
      </div>
    ),
    size,
  );
}
