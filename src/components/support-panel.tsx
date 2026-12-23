"use client";

import Link from "next/link";
import { ExternalLink, LifeBuoy, Phone } from "lucide-react";
import { REGION_OPTIONS } from "@/lib/content/options";
import { supportFor, type Contact } from "@/lib/content/support";
import { useData } from "@/lib/hooks";

function ContactRow({ contact }: { contact: Contact }) {
  const external = contact.href?.startsWith("http");
  const body = (
    <>
      <span className="block text-ink-soft">{contact.name}</span>
      <span className="mt-0.5 flex items-center gap-2 font-display text-lg font-semibold leading-snug">
        {contact.action}
        {external ? <ExternalLink aria-hidden="true" className="size-4 shrink-0 text-sea" /> : null}
        {contact.href?.startsWith("tel") ? <Phone aria-hidden="true" className="size-4 shrink-0 text-sea" /> : null}
      </span>
      {contact.detail ? <span className="mt-1 block text-[0.9375rem] text-ink-soft">{contact.detail}</span> : null}
    </>
  );
  if (!contact.href) return <div className="h-full rounded-field bg-surface p-4 sm:p-5">{body}</div>;
  return (
    <a
      href={contact.href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="block h-full rounded-field bg-surface p-4 wrap-anywhere transition-shadow hover:shadow-lift sm:p-5"
    >
      {body}
      {external ? <span className="sr-only"> (opens in a new tab)</span> : null}
    </a>
  );
}

export function ContactList({ contacts }: { contacts: Contact[] }) {
  return (
    <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {contacts.map((c) => (
        <li key={c.name}>
          <ContactRow contact={c} />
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
  const region = useData((d) => d.profile.region);
  const support = supportFor(region);
  const regionLabel = REGION_OPTIONS.find((r) => r.id === region)?.label;

  return (
    <section aria-labelledby="support-panel-title" className="rounded-card bg-sea-wash p-5 sm:p-7">
      <h2 id="support-panel-title" className="flex items-center gap-2.5 text-xl">
        <LifeBuoy aria-hidden="true" className="size-5 shrink-0 text-sea" />
        You don’t have to carry this alone
      </h2>
      <p className="mt-2">
        This app isn’t monitored and can’t contact anyone for you. These people can listen, today.
        {region !== "other" && regionLabel ? ` Showing support for ${regionLabel}.` : ""}
      </p>
      <p
        // The conversation keeps this line in view while it is the newest thing there.
        data-urgent={urgent ? "" : undefined}
        className="mt-4 flex items-start gap-2.5 rounded-field bg-surface p-4 [scroll-margin-block:var(--clear-top)_var(--clear-bottom)]"
      >
        <Phone aria-hidden="true" className="mt-1 size-4 shrink-0 text-danger" />
        <span>
          If you might act on thoughts of harming yourself, or you’re in danger, call <strong>{support.emergency.number}</strong>{" "}
          now.
          {support.emergency.note ? ` ${support.emergency.note}` : ""}
        </span>
      </p>
      <div className="mt-2.5">
        <ContactList contacts={support.crisis} />
      </div>
      <p className="mt-4">
        <Link href="/support" className="font-semibold text-sea underline underline-offset-4">
          More support, and other countries
        </Link>
      </p>
    </section>
  );
}
