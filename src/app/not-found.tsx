import type { Metadata } from "next";
import { PublicShell } from "@/components/app-shell";
import { NotFoundScreen } from "@/components/screens/not-found";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <PublicShell>
      <NotFoundScreen />
    </PublicShell>
  );
}
