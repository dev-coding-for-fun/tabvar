import type { GradeCounts } from "~/lib/cragIndex.server";
import type { GradeTier } from "~/lib/grades";
import { cn } from "~/ui/lib/cn";
import { GRADE_TIER_STYLES } from "~/ui/lib/theme";

const ORDERED_TIERS: { key: GradeTier; shortLabel: string }[] = [
  { key: "easy", shortLabel: "≤5.10" },
  { key: "moderate", shortLabel: "5.11" },
  { key: "hard", shortLabel: "5.12" },
  { key: "elite", shortLabel: "5.13+" },
  { key: "unknown", shortLabel: "Other" },
];

interface GradeSparkbarProps {
  counts: GradeCounts;
  className?: string;
}

export function GradeSparkbar({ counts, className }: GradeSparkbarProps) {
  const total =
    counts.easy + counts.moderate + counts.hard + counts.elite + counts.unknown;
  if (total === 0) return null;

  const summary = ORDERED_TIERS.filter(({ key }) => counts[key] > 0)
    .map(({ key, shortLabel }) => `${counts[key]} ${shortLabel}`)
    .join(" · ");

  return (
    <div
      className={cn(
        "flex h-1.5 w-full overflow-hidden rounded-full bg-secondary",
        className
      )}
      role="img"
      aria-label={`Grade distribution: ${summary}`}
      title={summary}
    >
      {ORDERED_TIERS.map(({ key }) => {
        const count = counts[key];
        if (count === 0) return null;
        const pct = (count / total) * 100;
        return (
          <span
            key={key}
            className={cn("h-full first:rounded-l-full last:rounded-r-full", GRADE_TIER_STYLES[key].rail)}
            style={{ width: `${pct}%` }}
          />
        );
      })}
    </div>
  );
}
