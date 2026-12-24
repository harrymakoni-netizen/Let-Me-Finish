"use client";

import { useEffect } from "react";
import { t } from "@/lib/i18n";
import { Button, ButtonLink } from "../ui/button";
import { PageHeader } from "../ui/layout";

/** Shown when a screen fails. Saved data is separate from the screen, so it is safe to say so. */
export function ErrorScreen({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div role="alert">
      <PageHeader title={t("This page hit a problem")} lead={t("That’s our fault, not yours. Anything you’ve already saved is still on this device.")} />
      <div className="flex flex-wrap gap-2">
        <Button size="lg" onClick={() => retry()}>
          {t("Try again")}
        </Button>
        <ButtonLink href="/support" size="lg" variant="secondary">
          {t("Support")}
        </ButtonLink>
      </div>
    </div>
  );
}
