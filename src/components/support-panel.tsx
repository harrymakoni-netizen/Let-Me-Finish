"use client";

import Link from "next/link";
import { ExternalLink, LifeBuoy, Phone } from "lucide-react";
import { REGION_OPTIONS } from "@/lib/content/options";
import { contactAction, crisisLines, emergencyNumber, supportFor, type Contact } from "@/lib/content/support";
import { useData, useTx } from "@/lib/hooks";
import { t } from "@/lib/i18n";
import { cx } from "@/lib/util";
import { rich } from "./language";

function ContactRow({ contact, plate }: { contact: Contact; plate: string }) {
  const tx = useTx();
  const external = contact.href?.startsWith("http");
  const body = (
    <>
      <span className="block text-ink-soft">{contact.name}</span>
      {/* A hyphen added at the end of a line would look like part of a web address. */}
      <span
        className={cx(
          "mt-0.5 flex items-center gap-2 font-display text-lg font-semibold leading-snug",
          external && "hyphens-none",
        )}
      >
        {contactAction(contact)}
        {external ? <ExternalLink aria-hidden="true" className="size-4 shrink-0 text-sea" /> : null}
        {contact.href?.startsWith("tel") ? <Phone aria-hidden="true" className="size-4 shrink-0 text-sea" /> : null}
      </span>
      {contact.detail ? <span className="mt-1 block text-[0.9375rem] text-ink-soft">{tx(contact.detail)}</span> : null}
    </>
  );
  if (!contact.href) return <div className={cx("h-full rounded-field p-4 sm:p-5", plate)}>{body}</div>;
  return (
    <a
      href={contact.href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={cx("block h-full rounded-field p-4 wrap-anywhere transition-shadow hover:shadow-lift sm:p-5", plate)}
    >
      {body}
      {external ? <span className="sr-only"> {t("(opens in a new tab)")}</span> : null}
    </a>
  );
}

/** `onCard` is for a list that already sits on a card, and has to stand out from it. */
export function ContactList({ contacts, onCard }: { contacts: Contact[]; onCard?: boolean }) {
  return (
    <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {contacts.map((c) => (
        <li key={c.name + (c.href ?? "")}>
          <ContactRow contact={c} plate={onCard ? "bg-ground" : "bg-surface"} />
        </li>
      ))}
    </ul>
  );
}

/**
 * Shown inside a conversation when something a person said suggests they may
 * need more than practice. Calm, plain and honest about what this app is.
 */
export function SupportPanel({ urgent }: { urgent?: boolean }) {
  const { region, ageGroup } = useData((d) => d.profile);
  const { emergency } = supportFor(region);
  const regionLabel = REGION_OPTIONS.find((r) => r.id === region)?.label;

  return (
    <section aria-labelledby="support-panel-title" className="rounded-card bg-sea-wash p-5 sm:p-7">
      <h2 id="support-panel-title" className="flex items-center gap-2.5 text-xl">
        <LifeBuoy aria-hidden="true" className="size-5 shrink-0 text-sea" />
        {t("You don’t have to carry this alone")}
      </h2>
      <p className="mt-2">
        {t("This app isn’t monitored and can’t contact anyone for you. These people can listen, today.")}
        {region !== "other" && regionLabel ? ` ${t("Showing support for {place}.", { place: t(regionLabel) })}` : ""}
      </p>
      <p
        // The conversation keeps this line in view while it is the newest thing there.
        data-urgent={urgent ? "" : undefined}
        className="mt-4 flex items-start gap-2.5 rounded-field bg-surface p-4 [scroll-margin-block:var(--clear-top)_var(--clear-bottom)]"
      >
        <Phone aria-hidden="true" className="mt-1 size-4 shrink-0 text-danger" />
        <span>
          {rich(
            "If you might act on thoughts of harming yourself, or you’re in danger, call <b>{number}</b> now.",
            { b: (n) => <strong>{n}</strong> },
            { number: emergencyNumber(region) },
          )}
          {emergency.note ? ` ${t(emergency.note)}` : ""}
        </span>
      </p>
      <div className="mt-2.5">
        <ContactList contacts={crisisLines(region, ageGroup)} />
      </div>
      <p className="mt-4">
        <Link href="/support" className="font-semibold text-sea underline underline-offset-4">
          {t("More support, and other countries")}
        </Link>
      </p>
    </section>
  );
}
