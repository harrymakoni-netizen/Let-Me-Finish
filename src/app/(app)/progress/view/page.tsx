import type { Metadata } from "next";
import { Suspense } from "react";
import { PastConversation } from "@/components/screens/past-conversation";

export const metadata: Metadata = { title: "Past conversation" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <PastConversation />
    </Suspense>
  );
}
