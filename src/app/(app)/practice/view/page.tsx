import type { Metadata } from "next";
import { Suspense } from "react";
import { ByAge } from "@/components/age";
import { KidsStory } from "@/components/kids/story";
import { ModuleView } from "@/components/screens/modules";

export const metadata: Metadata = { title: "Lesson" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ByAge child={<KidsStory />}>
        <ModuleView />
      </ByAge>
    </Suspense>
  );
}
