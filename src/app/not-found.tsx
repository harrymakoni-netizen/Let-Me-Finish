import type { Metadata } from "next";
import { PublicShell } from "@/components/app-shell";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/layout";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <PublicShell>
      <PageHeader title="There’s nothing here" lead="The page may have moved, or the address may be slightly off. Nothing of yours is lost." />
      <div className="flex flex-wrap gap-2">
        <ButtonLink href="/home" size="lg">
          Go to Today
        </ButtonLink>
        <ButtonLink href="/support" size="lg" variant="secondary">
          Support
        </ButtonLink>
      </div>
    </PublicShell>
  );
}
