"use client";

import { EXPERIENCE_OPTIONS, GOAL_OPTIONS, REGION_OPTIONS, SITUATION_OPTIONS } from "@/lib/content/options";
import { useApp, useData, useTx } from "@/lib/hooks";
import { ChoiceChips, Segmented, Select, TextInput } from "./ui/form";

/** The same questions, asked while setting up and changeable later in Settings. */

export function NameField() {
  const name = useData((d) => d.profile.preferredName);
  const update = useApp((s) => s.updateProfile);
  return (
    <TextInput
      label="What should we call you?"
      optional
      autoComplete="given-name"
      maxLength={40}
      value={name ?? ""}
      onChange={(e) => update({ preferredName: e.target.value || undefined })}
    />
  );
}

export function TermField() {
  const term = useData((d) => d.profile.term);
  const update = useApp((s) => s.updateProfile);
  return (
    <Segmented
      legend="Which word do you use?"
      options={[
        { id: "stammer", label: "Stammer" },
        { id: "stutter", label: "Stutter" },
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
      label="Where are you?"
      hint="So the right support numbers are ready if you need them."
      value={region}
      onChange={(e) => update({ region: e.target.value as typeof region })}
    >
      {REGION_OPTIONS.map((r) => (
        <option key={r.id} value={r.id}>
          {r.label}
        </option>
      ))}
    </Select>
  );
}

export function ModeField() {
  const mode = useData((d) => d.profile.mode);
  const update = useApp((s) => s.updateProfile);
  return (
    <Segmented
      legend="Would you rather speak or type?"
      options={[
        { id: "text", label: "Type" },
        { id: "voice", label: "Speak" },
      ]}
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
      legend="How long would you like a session to be?"
      options={[
        { id: "short", label: "Short, 5–10 min" },
        { id: "standard", label: "Longer, 15–20 min" },
      ]}
      value={length}
      onChange={(next) => update({ sessionLength: next })}
    />
  );
}

export function GoalsField() {
  const tx = useTx();
  const goalIds = useData((d) => d.profile.goalIds);
  const update = useApp((s) => s.updateProfile);
  return (
    <ChoiceChips
      legend="What would you like from this?"
      hint="Pick any, or none."
      options={GOAL_OPTIONS.map((o) => ({ ...o, label: tx(o.label) }))}
      value={goalIds}
      onChange={(next) => update({ goalIds: next })}
      columns
    />
  );
}

export function SituationsField() {
  const situationIds = useData((d) => d.profile.situationIds);
  const update = useApp((s) => s.updateProfile);
  return (
    <ChoiceChips
      legend="Which situations matter most?"
      hint="Scenes that match will be shown first in Talk."
      options={SITUATION_OPTIONS}
      value={situationIds}
      onChange={(next) => update({ situationIds: next })}
    />
  );
}

export function ExperiencesField() {
  const tx = useTx();
  const experienceIds = useData((d) => d.profile.experienceIds);
  const update = useApp((s) => s.updateProfile);
  return (
    <ChoiceChips
      legend="What is it like for you?"
      hint="Optional, and only for you. Nothing here is a diagnosis."
      options={EXPERIENCE_OPTIONS.map((o) => ({ ...o, label: tx(o.label) }))}
      value={experienceIds}
      onChange={(next) => update({ experienceIds: next })}
      columns
    />
  );
}
