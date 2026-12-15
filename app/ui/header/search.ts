// Portable QuickSearch data contract and helpers for @tabvar/header.
// Zero React Router or app-internal dependencies.

export type SearchResultType = "crag" | "sector" | "route";

export interface QuickSearchResult {
  type: SearchResultType;
  cragId: number;
  cragSlug?: string | null;
  cragName?: string | null;
  sectorId?: number | null;
  sectorName?: string | null;
  routeId?: number | null;
  routeName?: string | null;
  routeAltNames?: string | null;
  gradeYds?: string | null;
  boltCount?: string | number | null;
  pitchCount?: string | number | null;
}

export type QuickSearchGradeTier = "easy" | "moderate" | "hard" | "elite" | "unknown";

export function getQuickSearchKey(item: QuickSearchResult): string {
  const id =
    item.type === "route"
      ? item.routeId
      : item.type === "sector"
        ? item.sectorId
        : item.cragId;
  return `${item.type}:${id ?? "x"}:${item.cragSlug ?? item.cragId}`;
}

export function getQuickSearchDisplayName(item: QuickSearchResult): string {
  switch (item.type) {
    case "route":
      return item.routeName || "Unnamed Route";
    case "sector":
      return item.sectorName || item.routeName || "Unnamed Sector";
    case "crag":
      return item.cragName || item.routeName || "Unnamed Crag";
    default:
      return "Unknown";
  }
}

export function getQuickSearchSubtitle(item: QuickSearchResult): string {
  if (item.type === "route") {
    return [item.sectorName, item.cragName].filter(Boolean).join(" · ");
  }
  if (item.type === "sector") {
    return item.cragName || "Sector";
  }
  return "Climbing area";
}

export function buildQuickSearchHref(
  item: QuickSearchResult,
  appBaseUrl: string
): string {
  const base = appBaseUrl.replace(/\/+$/, "");
  const cragSegment = encodeURIComponent(String(item.cragSlug ?? item.cragId));
  let path = `/topos/${cragSegment}`;

  if (item.type === "route" && item.routeId != null) {
    path += `#route-${item.routeId}`;
  } else if (item.type === "sector" && item.sectorId != null) {
    path += `#sector-${item.sectorId}`;
  }

  return base ? `${base}${path}` : path;
}

export function getQuickSearchGradeTier(
  grade?: string | null
): QuickSearchGradeTier {
  if (!grade) return "unknown";
  const trimmed = grade.trim();
  if (!trimmed || trimmed === "?") return "unknown";
  const clean = trimmed.replace(/[-+]/g, "");
  if (!clean.startsWith("5.")) return "unknown";
  const num = parseFloat(clean.slice(2));
  if (Number.isNaN(num)) return "unknown";
  if (num <= 10.4) return "easy";
  if (num <= 11.4) return "moderate";
  if (num <= 12.4) return "hard";
  return "elite";
}

export async function fetchQuickSearchResults(args: {
  searchApiUrl: string;
  query: string;
  limit?: number;
  signal?: AbortSignal;
}): Promise<QuickSearchResult[]> {
  const { searchApiUrl, query, limit = 12, signal } = args;
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const separator = searchApiUrl.includes("?") ? "&" : "?";
  const url = `${searchApiUrl}${separator}query=${encodeURIComponent(trimmed)}&searchMode=allObjects&limit=${limit}`;

  const response = await fetch(url, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal,
  });

  if (!response.ok) {
    throw new Error(`Search failed (${response.status})`);
  }

  const payload: unknown = await response.json();
  return Array.isArray(payload) ? (payload as QuickSearchResult[]) : [];
}
