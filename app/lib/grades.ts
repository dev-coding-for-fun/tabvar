export type GradeTier = "easy" | "moderate" | "hard" | "elite" | "unknown";

export type ClimbStyleKey =
  | "sport"
  | "trad"
  | "boulder"
  | "ice-mixed"
  | "aid"
  | "other";

/**
 * Maps a climbing grade (primarily YDS) to a semantic difficulty tier
 * without coupling to any UI library's color tokens.
 */
export function getGradeTier(grade: string | null | undefined): GradeTier {
  if (!grade) return "unknown";

  const trimmed = grade.trim();
  if (!trimmed || trimmed === "?") return "unknown";

  const cleanGrade = trimmed.replace(/[-+]/g, "");
  if (!cleanGrade.startsWith("5.")) return "unknown";

  const numericGrade = parseFloat(cleanGrade.slice(2));
  if (Number.isNaN(numericGrade)) return "unknown";

  if (numericGrade <= 10.4) return "easy";
  if (numericGrade <= 11.4) return "moderate";
  if (numericGrade <= 12.4) return "hard";
  return "elite";
}

export function getClimbStyleKey(style: string | null | undefined): ClimbStyleKey {
  switch (style?.trim().toLowerCase()) {
    case "sport":
      return "sport";
    case "trad":
      return "trad";
    case "boulder":
      return "boulder";
    case "ice/mixed":
      return "ice-mixed";
    case "aid":
      return "aid";
    default:
      return "other";
  }
}
