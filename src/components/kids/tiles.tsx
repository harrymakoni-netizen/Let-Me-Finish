import Link from "next/link";
import type { Scenario } from "@/lib/content/scenarios";
import { sceneWords } from "@/lib/content/scenarios";
import type { Tx } from "@/lib/terms";
import { cx } from "@/lib/util";
import { Picture, SceneArt } from "../scene-art";

const tile =
  "group flex h-full flex-col rounded-card bg-surface p-3 text-center transition-colors duration-200 hover:bg-sea-wash sm:p-5";
const picture = "aspect-[5/3] w-full transition-transform duration-300 group-hover:scale-[1.03]";

/** Two pictures side by side on a phone, or one where the text is very large. */
export const tileGrid = "grid grid-cols-2 gap-3 @max-2xs:grid-cols-1 sm:gap-4";

export function SceneTile({ scenario, tx }: { scenario: Scenario; tx: Tx }) {
  const words = sceneWords(scenario, tx);
  return (
    <Link href={`/talk/session?scenario=${scenario.id}`} className={tile}>
      <SceneArt scenario={scenario} className={picture} />
      <span className="mt-3 block text-balance font-display text-lg font-semibold leading-tight sm:mt-4 sm:text-xl">
        {words.title}
      </span>
      <span className="mt-1.5 block text-[0.9375rem] leading-snug text-ink-soft max-sm:hidden">{words.summary}</span>
    </Link>
  );
}

export function PictureTile({
  href,
  art,
  light,
  title,
  detail,
  className,
}: {
  href: string;
  art: string;
  light?: "everyday" | "phone" | "work";
  title: string;
  detail?: string;
  className?: string;
}) {
  return (
    <Link href={href} className={cx(tile, className)}>
      <Picture art={art} light={light} className={picture} />
      <span className="mt-3 block text-balance font-display text-lg font-semibold leading-tight sm:mt-4 sm:text-xl">{title}</span>
      {detail ? <span className="mt-1.5 block text-[0.9375rem] leading-snug text-ink-soft max-sm:hidden">{detail}</span> : null}
    </Link>
  );
}
