"use client";

import {
  EXPERIENCE_OPTIONS,
  GOAL_OPTIONS,
  REGION_OPTIONS,
  SITUATION_OPTIONS,
  TAKE_PART,
  optionsFor,
  type Option,
} from "@/lib/content/options";
import { useApp, useData, useTx } from "@/lib/hooks";
import { currentLanguage, t } from "@/lib/i18n";
import { ChoiceCards, ChoiceChips, Segmented, Select, TextInput } from "./ui/form";

/** The same questions, asked while setting up and changeable later in Settings. */

/** The choices for this person's age, in their language and their own word for their speech. */
function useOptions(options: Option[]) {
  const tx = useTx();
  const age = useData((d) => d.profile.ageGroup);
  return optionsFor(options, age).map((o) => ({ id: o.id, label: tx(o.label) }));
}

export function NameField({ label }: { label?: string }) {
  const name = useData((d) => d.profile.preferredName);
  const update = useApp((s) => s.updateProfile);
  return (
    <TextInput
      label={label ?? t("What should we call you?")}
      optional
      autoComplete={label ? "off" : "given-name"}
      maxLength={40}
      value={name ?? ""}
      onChange={(e) => update({ preferredName: e.target.value || undefined })}
    />
  );
}

export function TermField() {
  const term = useData((d) => d.profile.term);
  const update = useApp((s) => s.updateProfile);
  // Only English has two words to choose between.
  if (currentLanguage() !== "en") return null;
  return (
    <Segmented
      legend={t("Which word do you use?")}
      options={[
        { id: "stammer", label: t("Stammer") },
        { id: "stutter", label: t("Stutter") },
      ]}
      value={term}
      onChange={(next) => update({ term: next })}
    />
  );
}

export function RegionField() {
  const region = useData((d) => d.profile.region);
  const update = useApp((s) => s.updateProfile);
  return (
    <Select
      label={t("Where are you?")}
      hint={t("So the right support numbers are ready if you need them.")}
      value={region}
      onChange={(e) => update({ region: e.target.value as typeof region })}
    >
      {REGION_OPTIONS.map((r) => (
        <option key={r.id} value={r.id}>
          {t(r.label)}
        </option>
      ))}
    </Select>
  );
}

export function ModeField() {
  const mode = useData((d) => d.profile.mode);
  const update = useApp((s) => s.updateProfile);
  return (
    <ChoiceCards
      legend={t("How would you like to take part?")}
      hint={t("You can change this before any conversation.")}
      options={TAKE_PART.map((o) => ({ id: o.id, label: t(o.label), detail: t(o.detail) }))}
      value={mode}
      onChange={(next) => update({ mode: next })}
    />
  );
}

export function LengthField() {
  const length = useData((d) => d.profile.sessionLength);
  const update = useApp((s) => s.updateProfile);
  return (
    <Segmented
      legend={t("How long would you like a session to be?")}
      options={[
        { id: "short", label: t("Short, 5–10 min") },
        { id: "standard", label: t("Longer, 15–20 min") },
      ]}
      value={length}
      onChange={(next) => update({ sessionLength: next })}
    />
  );
}

export function GoalsField() {
  const options = useOptions(GOAL_OPTIONS);
  const goalIds = useData((d) => d.profile.goalIds);
  const update = useApp((s) => s.updateProfile);
  return (
    <ChoiceChips
      legend={t("What would you like from this?")}
      hint={t("Pick any, or none.")}
      options={options}
      value={goalIds}
      onChange={(next) => update({ goalIds: next })}
      columns
    />
  );
}

export function SituationsField() {
  const options = useOptions(SITUATION_OPTIONS);
  const situationIds = useData((d) => d.profile.situationIds);
  const update = useApp((s) => s.updateProfile);
  return (
    <ChoiceChips
      legend={t("Which situations matter most?")}
      hint={t("Scenes that match will be shown first in Talk.")}
      options={options}
      value={situationIds}
      onChange={(next) => update({ situationIds: next })}
    />
  );
}

export function ExperiencesField() {
  const options = useOptions(EXPERIENCE_OPTIONS);
  const experienceIds = useData((d) => d.profile.experienceIds);
  const update = useApp((s) => s.updateProfile);
  return (
    <ChoiceChips
      legend={t("What is it like for you?")}
      hint={t("Optional, and only for you. Nothing here is a diagnosis.")}
      options={options}
      value={experienceIds}
      onChange={(next) => update({ experienceIds: next })}
      columns
    />
  );
}
