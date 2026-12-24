import { msg, t, type Vars } from "../i18n";
import type { AgeGroup, RegionId } from "../types";

/**
 * Where to find a human when it matters.
 *
 * Every number and address here was checked against the organisation's own
 * site or an official health-service or government listing on the date below.
 * Services change: re-verify this file at least every six months and before any
 * launch in a new country. Opening hours are deliberately not repeated here,
 * beyond saying which lines are always open.
 */
export const SUPPORT_LAST_CHECKED = "2026-12-24";

export interface Contact {
  name: string;
  /** What to do, in a few words: "Call {number}". */
  action: string;
  vars?: Vars;
  detail?: string;
  /** tel:, sms: or https: link. */
  href?: string;
}

export interface RegionSupport {
  emergency: { number: string; note?: string };
  crisis: Contact[];
  /** For children and teenagers. Shown first when the app is theirs. */
  young: Contact[];
  stammering: Contact[];
}

type Reach = Pick<Contact, "action" | "vars" | "href">;

const dial = (number: string) => `tel:${number.replace(/[^\d+]/g, "")}`;
const call = (number: string): Reach => ({ action: msg("Call {number}"), vars: { number }, href: dial(number) });
const callOrText = (number: string): Reach => ({ action: msg("Call or text {number}"), vars: { number }, href: dial(number) });
const text = (word: string, number: string): Reach => ({
  action: msg("Text {word} to {number}"),
  vars: { word, number },
  href: `sms:${number}?&body=${word}`,
});
const site = (address: string, page = ""): Reach => ({ action: address, href: `https://${address}${page}` });

/** What to do, in the chosen language. */
export function contactAction(contact: Contact): string {
  return t(contact.action, contact.vars);
}

const ALWAYS = msg("Free, any time, day or night.");
const ALWAYS_YOUNG = msg("Free, any time, for children and teenagers.");

const FIND_A_HELPLINE: Contact = {
  name: "Find a Helpline",
  ...site("findahelpline.com"),
  detail: msg("A directory of free, confidential crisis lines around the world."),
};

const CHILD_HELPLINES: Contact = {
  name: "Child Helpline International",
  ...site("childhelplineinternational.org", "/helplines/"),
  detail: msg("Finds the helpline for children and teenagers in your country."),
};

const ISA: Contact = {
  name: "International Stuttering Association",
  ...site("isastutter.org", "/who-we-are/member-associations"),
  detail: msg("National associations and self-help groups around the world."),
};

const WSN: Contact = {
  name: "World Stuttering Network",
  ...site("worldstutteringnetwork.org"),
  detail: msg("An international network connecting people who {stammer}."),
};

const SAMARITANS: Contact = { name: "Samaritans", ...call("116 123"), detail: ALWAYS };

export const SUPPORT: Record<RegionId, RegionSupport> = {
  uk: {
    emergency: { number: "999" },
    crisis: [
      SAMARITANS,
      { name: "Shout", ...text("SHOUT", "85258"), detail: msg("Free text support, any time.") },
      { name: "NHS 111", ...call("111"), detail: msg("Urgent mental health help in England, Scotland and Wales.") },
    ],
    young: [{ name: "Childline", ...call("0800 1111"), detail: msg("Free, any time, for anyone under 19.") }],
    stammering: [
      {
        name: "STAMMA",
        ...call("0808 802 0002"),
        detail: msg("Free helpline, webchat and email from the British Stammering Association. Opening times are on stamma.org."),
        href: "https://stamma.org/get-support/talk-to-us",
      },
      {
        name: "Michael Palin Centre for Stammering",
        ...call("020 3316 8100"),
        detail: msg("Specialist therapists for children, teenagers and adults, with an advice line for families."),
      },
    ],
  },
  ie: {
    emergency: { number: "112 or 999" },
    crisis: [SAMARITANS, { name: "Text About It", ...text("HELLO", "50808"), detail: msg("Free text support, any time.") }],
    young: [{ name: "Childline", ...call("1800 66 66 66"), detail: ALWAYS_YOUNG }],
    stammering: [
      {
        name: "Irish Stammering Association",
        ...site("www.stammeringireland.ie"),
        detail: msg("Support groups and information for people who stammer in Ireland."),
      },
    ],
  },
  us: {
    emergency: { number: "911" },
    crisis: [{ name: "988 Suicide & Crisis Lifeline", ...callOrText("988"), detail: ALWAYS }],
    young: [
      {
        name: "Childhelp National Child Abuse Hotline",
        ...callOrText("1-800-422-4453"),
        detail: msg("Free, any time, if someone is hurting you, or you’re worried about a child."),
      },
      { name: "Crisis Text Line", ...text("HOME", "741741"), detail: msg("Free text support, any time.") },
    ],
    stammering: [
      {
        name: "National Stuttering Association",
        ...site("westutter.org"),
        detail: msg("Local chapters and online support groups across the country."),
      },
      {
        name: "SAY: The Stuttering Association for the Young",
        ...site("say.org"),
        detail: msg("Programs, camps and speech therapy for ages 3 to 18."),
      },
      {
        name: "The Stuttering Foundation",
        ...site("www.stutteringhelp.org"),
        detail: msg("Free resources and a referral list of specialist clinicians."),
      },
    ],
  },
  ca: {
    emergency: { number: "911" },
    crisis: [
      { name: "9-8-8 Suicide Crisis Helpline", ...callOrText("9-8-8"), detail: msg("Free, any time, in English and French.") },
    ],
    young: [
      { name: "Kids Help Phone", ...call("1-800-668-6868"), detail: msg("Free, any time, in English and French.") },
      { name: "Kids Help Phone", ...text("CONNECT", "686868"), detail: msg("Free text support, any time.") },
    ],
    stammering: [
      {
        name: "Canadian Stuttering Association",
        ...site("stutter.ca"),
        detail: msg("Support groups, events and information across Canada."),
      },
    ],
  },
  au: {
    emergency: { number: "000" },
    crisis: [
      { name: "Lifeline", ...call("13 11 14"), detail: msg("Crisis support, any time. You can also text 0477 13 11 14.") },
    ],
    young: [{ name: "Kids Helpline", ...call("1800 55 1800"), detail: msg("Free, any time, for ages 5 to 25.") }],
    stammering: [
      {
        name: "Australian Stuttering Research Centre",
        action: msg("Community support groups"),
        detail: msg("A list of support groups for adults who stutter, and a free online programme for speaking-related anxiety."),
        href: "https://www.uts.edu.au/research/centres/australian-stuttering-research-centre/community-support-groups",
      },
    ],
  },
  nz: {
    emergency: { number: "111" },
    crisis: [
      { name: "1737", ...callOrText("1737"), detail: msg("Free, any time, to talk with a trained counsellor.") },
    ],
    young: [
      { name: "What’s Up", ...call("0800 942 8787"), detail: msg("Free, for ages 5 to 18. It closes overnight; 1737 doesn’t.") },
    ],
    stammering: [ISA],
  },
  za: {
    emergency: { number: "112", note: msg("From a mobile phone. You can also call 10111 for police or 10177 for an ambulance.") },
    crisis: [
      {
        name: "SADAG Suicide Crisis Helpline",
        ...call("0800 567 567"),
        detail: msg("Toll-free, any time, from the South African Depression and Anxiety Group."),
      },
    ],
    young: [{ name: "Childline South Africa", ...call("116"), detail: ALWAYS_YOUNG }],
    stammering: [ISA],
  },
  in: {
    emergency: { number: "112" },
    crisis: [
      {
        name: "Tele-MANAS",
        ...call("14416"),
        detail: msg("Free government mental health helpline, any time, in many languages."),
      },
    ],
    young: [{ name: "Childline India", ...call("1098"), detail: ALWAYS_YOUNG }],
    stammering: [
      {
        name: "The Indian Stammering Association",
        ...site("www.stammer.in"),
        detail: msg("Free self-help groups run by people who stammer, in many cities."),
      },
    ],
  },
  es: {
    emergency: { number: "112" },
    crisis: [{ name: "Línea 024", ...call("024"), detail: msg("The government’s suicide prevention line. Free, any time.") }],
    young: [{ name: "Fundación ANAR", ...call("900 20 20 10"), detail: ALWAYS_YOUNG }],
    stammering: [ISA],
  },
  fr: {
    emergency: { number: "112", note: msg("You can also call 15 for a medical emergency or 17 for the police.") },
    crisis: [{ name: "3114", ...call("3114"), detail: msg("The national suicide prevention line. Free, any time.") }],
    young: [
      {
        name: "119, Allô Enfance en Danger",
        ...call("119"),
        detail: msg("Free, any time, if someone is hurting you, or you’re worried about a child."),
      },
      { name: "3018", ...call("3018"), detail: msg("Free help with bullying, at school or online.") },
    ],
    stammering: [
      {
        name: "Association Parole Bégaiement",
        ...site("www.begaiement.org"),
        detail: msg("Self-help groups and information across France."),
      },
    ],
  },
  de: {
    emergency: { number: "112", note: msg("Call 110 for the police.") },
    crisis: [{ name: "TelefonSeelsorge", ...call("0800 111 0 111"), detail: ALWAYS }],
    young: [
      { name: "Nummer gegen Kummer", ...call("116 111"), detail: msg("Free, for children and teenagers. Closed at night.") },
    ],
    stammering: [
      {
        name: "Bundesvereinigung Stottern & Selbsthilfe",
        ...site("www.bvss.de"),
        detail: msg("Advice, self-help groups and a youth group across Germany."),
      },
    ],
  },
  it: {
    emergency: { number: "112" },
    crisis: [
      { name: "Telefono Amico Italia", ...call("02 2327 2327"), detail: msg("Volunteers who listen, every day. Closed overnight.") },
    ],
    young: [
      { name: "Telefono Azzurro", ...call("19696"), detail: ALWAYS_YOUNG },
      {
        name: "114 Emergenza Infanzia",
        ...call("114"),
        detail: msg("Free, any time, if someone is hurting you, or you’re worried about a child."),
      },
    ],
    stammering: [ISA],
  },
  pt: {
    emergency: { number: "112" },
    crisis: [
      {
        name: "Linha Nacional de Prevenção do Suicídio",
        ...call("1411"),
        detail: msg("The national suicide prevention line. Free, any time."),
      },
    ],
    young: [{ name: "SOS Criança", ...call("116 111"), detail: ALWAYS_YOUNG }],
    stammering: [ISA],
  },
  br: {
    emergency: { number: "192", note: msg("For an ambulance. Call 190 for the police.") },
    crisis: [{ name: "CVV", ...call("188"), detail: ALWAYS }],
    young: [
      {
        name: "Disque 100",
        ...call("100"),
        detail: msg("Free, any time, if someone is hurting you, or you’re worried about a child."),
      },
    ],
    stammering: [
      {
        name: "ABRA Gagueira",
        ...site("www.abragagueira.org.br", "/grupos-de-apoio-pelo-brasil/"),
        detail: msg("The Brazilian stuttering association, with support groups in many cities."),
      },
    ],
  },
  mx: {
    emergency: { number: "911" },
    crisis: [{ name: "Línea de la Vida", ...call("800 911 2000"), detail: ALWAYS }],
    young: [CHILD_HELPLINES],
    stammering: [ISA],
  },
  other: {
    emergency: { number: "your local emergency number", note: msg("112 works in many countries.") },
    crisis: [FIND_A_HELPLINE],
    young: [CHILD_HELPLINES],
    stammering: [ISA, WSN],
  },
};

/** Shown under every region's own list. */
export function worldwide(age: AgeGroup): Contact[] {
  return age === "adult" ? [FIND_A_HELPLINE, ISA, WSN] : [CHILD_HELPLINES, FIND_A_HELPLINE, ISA];
}

export function supportFor(region: RegionId): RegionSupport {
  return SUPPORT[region] ?? SUPPORT.other;
}

/** Who to call first in a crisis: for the young, the lines that are there for them. */
export function crisisLines(region: RegionId, age: AgeGroup): Contact[] {
  const support = supportFor(region);
  return age === "adult" ? support.crisis : [...support.young, ...support.crisis];
}

/** "999", "112 or 999", or "your local emergency number". */
export function emergencyNumber(region: RegionId): string {
  return t(supportFor(region).emergency.number);
}
