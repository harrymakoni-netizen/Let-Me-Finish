import type { Metadata } from "next";
import { Suspense } from "react";
import { ByAge } from "@/components/age";
import { KidsTalk } from "@/components/kids/browse";
import { ScenePicker } from "@/components/talk/scene-picker";

export const metadata: Metadata = { title: "Talk" };

export default function TalkPage() {
  return (
    <Suspense fallback={null}>
      <ByAge child={<KidsTalk />}>
        <ScenePicker />
      </ByAge>
    </Suspense>
  );
}
