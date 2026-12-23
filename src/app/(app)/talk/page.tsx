import type { Metadata } from "next";
import { Suspense } from "react";
import { ScenePicker } from "@/components/talk/scene-picker";

export const metadata: Metadata = { title: "Talk" };

export default function TalkPage() {
  return (
    <Suspense fallback={null}>
      <ScenePicker />
    </Suspense>
  );
}
