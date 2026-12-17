import type {
  CragDirectoryItem,
  DatedRouteDirectoryItem,
} from "~/lib/cragIndex.server";
import { getGradeTier, type GradeTier } from "~/lib/grades";
import type { MapBounds } from "~/ui/features/topos/CragMap";

export interface ToposFilterState {
  query: string;
  sinceYear: number | null;
  hasToposOnly: boolean;
  openIssuesOnly: boolean;
  style: string;
  gradeTier: GradeTier | "all";
  bounds: MapBounds | null;
}

export const INITIAL_TOPOS_FILTERS: ToposFilterState = {
  query: "",
  sinceYear: null,
  hasToposOnly: false,
  openIssuesOnly: false,
  style: "all",
  gradeTier: "all",
  bounds: null,
};

/**
 * Builds up to 5 practical "New since" year cutoffs anchored to the latest years in D1
 * (e.g. [2026, 2025, 2024, 2022, 2020]) so options never point to empty future years.
 */
export function buildSinceYearOptions(availableYears: number[]): number[] {
  if (availableYears.length === 0) return [];

  const maxYear = availableYears[0];
  const minYear = availableYears[availableYears.length - 1];
  const candidates = [
    maxYear,
    maxYear - 1,
    maxYear - 2,
    maxYear - 4,
    maxYear - 6,
  ];

  const options: number[] = [];
  for (const year of candidates) {
    if (year < minYear) continue;
    if (!options.includes(year)) {
      options.push(year);
    }
  }
  return options;
}

export function countCragRoutesSince(
  crag: CragDirectoryItem,
  sinceYear: number
): number {
  let sum = 0;
  for (const entry of crag.routeYears) {
    if (entry.year >= sinceYear) {
      sum += entry.count;
    }
  }
  return sum;
}

export function filterCrags(
  crags: CragDirectoryItem[],
  filters: ToposFilterState
): CragDirectoryItem[] {
  const normalizedQuery = filters.query.trim().toLowerCase();

  return crags.filter((crag) => {
    if (normalizedQuery && !crag.name.toLowerCase().includes(normalizedQuery)) {
      return false;
    }
    if (filters.hasToposOnly && crag.topoCount === 0) {
      return false;
    }
    if (filters.openIssuesOnly && crag.statsPublicIssueCount === 0) {
      return false;
    }
    if (
      filters.sinceYear !== null &&
      (crag.newestRouteYear === null || crag.newestRouteYear < filters.sinceYear)
    ) {
      return false;
    }
    if (filters.style !== "all" && !crag.styles.includes(filters.style)) {
      return false;
    }
    if (
      filters.gradeTier !== "all" &&
      crag.gradeCounts[filters.gradeTier] === 0
    ) {
      return false;
    }
    if (filters.bounds) {
      if (crag.latitude == null || crag.longitude == null) return false;
      const { north, south, east, west } = filters.bounds;
      if (
        crag.latitude > north ||
        crag.latitude < south ||
        crag.longitude > east ||
        crag.longitude < west
      ) {
        return false;
      }
    }
    return true;
  });
}

export function filterDatedRoutes(
  routes: DatedRouteDirectoryItem[],
  filters: ToposFilterState
): DatedRouteDirectoryItem[] {
  const normalizedQuery = filters.query.trim().toLowerCase();

  return routes.filter((route) => {
    if (normalizedQuery) {
      const matches =
        route.name.toLowerCase().includes(normalizedQuery) ||
        route.cragName.toLowerCase().includes(normalizedQuery) ||
        (route.sectorName?.toLowerCase().includes(normalizedQuery) ?? false);
      if (!matches) return false;
    }
    if (filters.sinceYear !== null && route.year < filters.sinceYear) {
      return false;
    }
    if (filters.hasToposOnly && !route.hasTopo) {
      return false;
    }
    if (filters.style !== "all") {
      if (filters.style === "Multi-pitch") {
        if (!route.pitchCount || route.pitchCount <= 1) return false;
      } else if (route.climbStyle !== filters.style) {
        return false;
      }
    }
    if (
      filters.gradeTier !== "all" &&
      getGradeTier(route.gradeYds) !== filters.gradeTier
    ) {
      return false;
    }
    return true;
  });
}

export function formatTopoSummary(crag: CragDirectoryItem): string | null {
  if (crag.topoCount === 0) return null;

  const parts: string[] = [];
  if (crag.pdfCount > 0) {
    parts.push(`${crag.pdfCount} ${crag.pdfCount === 1 ? "PDF" : "PDFs"}`);
  }
  if (crag.drawnTopoCount > 0) {
    parts.push(
      `${crag.drawnTopoCount} ${crag.drawnTopoCount === 1 ? "topo" : "topos"}`
    );
  }
  if (crag.imageCount > 0) {
    parts.push(
      `${crag.imageCount} ${crag.imageCount === 1 ? "image" : "images"}`
    );
  }
  if (crag.gpxCount > 0) {
    parts.push("GPX");
  }
  return parts.join(" · ");
}
