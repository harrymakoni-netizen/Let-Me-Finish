import type { Metadata } from "next";
import { Suspense } from "react";
import { PracticeScreen } from "@/components/screens/modules";

export const metadata: Metadata = { title: "Practice" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <PracticeScreen />
    </Suspense>
  );
}
