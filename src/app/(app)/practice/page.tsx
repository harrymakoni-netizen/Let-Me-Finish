import type { Metadata } from "next";
import { Suspense } from "react";
import { ByAge } from "@/components/age";
import { KidsPlay } from "@/components/kids/browse";
import { PracticeScreen } from "@/components/screens/modules";

export const metadata: Metadata = { title: "Practice" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ByAge child={<KidsPlay />}>
        <PracticeScreen />
      </ByAge>
    </Suspense>
  );
}
