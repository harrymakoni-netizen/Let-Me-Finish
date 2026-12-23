"use client";

import { RATING_ITEMS, RATING_ORDER } from "@/lib/content/options";
import type { SelfRatings } from "@/lib/types";
import { RatingScale } from "./ui/form";

/** The four optional self-ratings, worded for today or for one moment. */
export function Ratings({
  about,
  value,
  onChange,
}: {
  about: "today" | "moment";
  value: SelfRatings;
  onChange: (next: SelfRatings) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-x-10 gap-y-7 md:grid-cols-2">
      {RATING_ORDER.map((key) => (
        <RatingScale
          key={key}
          legend={about === "today" ? RATING_ITEMS[key].question : RATING_ITEMS[key].momentQuestion}
          low={RATING_ITEMS[key].low}
          high={RATING_ITEMS[key].high}
          value={value[key]}
          onChange={(rating) => {
            const next = { ...value };
            if (rating === undefined) delete next[key];
            else next[key] = rating;
            onChange(next);
          }}
        />
      ))}
    </div>
  );
}
