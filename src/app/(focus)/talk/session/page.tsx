import type { Metadata } from "next";
import { Suspense } from "react";
import { ByAge } from "@/components/age";
import { KidsSession } from "@/components/kids/session";
import { Say } from "@/components/language";
import { SessionScreen } from "@/components/talk/session-screen";

export const metadata: Metadata = { title: "Conversation" };

export default function SessionPage() {
  return (
    <Suspense
      fallback={
        <p className="gutter py-10 text-ink-soft">
          <Say text="Getting the scene ready…" />
        </p>
      }
    >
      <ByAge child={<KidsSession />}>
        <SessionScreen />
      </ByAge>
    </Suspense>
  );
}
