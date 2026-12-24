"use client";

import { t } from "@/lib/i18n";
import { ButtonLink } from "../ui/button";
import { PageHeader } from "../ui/layout";

export function NotFoundScreen() {
  return (
    <>
      <PageHeader
        title={t("There’s nothing here")}
        lead={t("The page may have moved, or the address may be slightly off. Nothing of yours is lost.")}
      />
      <div className="flex flex-wrap gap-2">
        <ButtonLink href="/home" size="lg">
          {t("Go to the start")}
        </ButtonLink>
        <ButtonLink href="/support" size="lg" variant="secondary">
          {t("Support")}
        </ButtonLink>
      </div>
    </>
  );
}
