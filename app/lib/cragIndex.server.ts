import type { AppLoadContext } from "react-router";
import { sql } from "kysely";
import { getDB } from "~/lib/db";
import { getGradeTier, type GradeTier } from "~/lib/grades";
import type { Crag } from "~/lib/models";

export interface CragDownloadableAttachment {
  id: number;
  name: string | null;
  type: string;
  url: string;
}

export interface CragYearCount {
  year: number;
  count: number;
}

export type GradeCounts = Record<GradeTier, number>;

export interface CragDirectoryItem
  extends Omit<Crag, "sectors" | "statsIssueFlagged" | "statsPublicIssueCount"> {
  id: number;
  name: string;
  slug: string | null;
  latitude: number | null;
  longitude: number | null;
  sectorCount: number;
  routeCount: number;
  multiPitchCount: number;
  topoCount: number;
  pdfCount: number;
  imageCount: number;
  gpxCount: number;
  drawnTopoCount: number;
  cragAttachments: CragDownloadableAttachment[];
  styles: string[];
  gradeCounts: GradeCounts;
  routeYears: CragYearCount[];
  newestRouteYear: number | null;
  statsPublicIssueCount: number;
  statsIssueFlagged: boolean;
}

export interface DatedRouteDirectoryItem {
  id: number;
  name: string;
  gradeYds: string | null;
  climbStyle: string | null;
  boltCount: number | null;
  pitchCount: number | null;
  routeLength: number | null;
  year: number;
  sectorId: number | null;
  sectorName: string | null;
  cragId: number;
  cragName: string;
  cragSlug: string | null;
  hasTopo: boolean;
}

export interface ToposIndexData {
  crags: CragDirectoryItem[];
  datedRoutes: DatedRouteDirectoryItem[];
  availableYears: number[];
}

function emptyGradeCounts(): GradeCounts {
  return { easy: 0, moderate: 0, hard: 0, elite: 0, unknown: 0 };
}

function normalizeStyleLabel(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (lower === "sport") return "Sport";
  if (lower === "trad") return "Trad";
  if (lower === "boulder") return "Boulder";
  if (lower === "ice/mixed" || lower === "ice" || lower === "mixed") return "Ice/Mixed";
  if (lower === "aid") return "Aid";
  return trimmed;
}

function isDownloadableAttachmentType(type: string): boolean {
  const lower = type.toLowerCase();
  return (
    lower === "application/pdf" ||
    lower.startsWith("image/") ||
    lower === "application/gpx+xml" ||
    lower === "application/octet-stream"
  );
}

/**
 * Loads the Bow Valley crag directory enriched with downloadable topo counts,
 * crag-level attachments, grade distributions, climb styles, and route establishment years.
 */
export async function loadToposIndexData(
  context: AppLoadContext
): Promise<ToposIndexData> {
  const db = getDB(context);

  const [
    cragRows,
    sectorCounts,
    routeRows,
    cragAttachmentRows,
    sectorAttachmentRows,
    routeAttachmentRows,
    drawnTopoRows,
  ] = await Promise.all([
    db
      .selectFrom("crag")
      .select([
        "id",
        "name",
        "slug",
        "latitude",
        "longitude",
        "stats_public_issue_count",
        "stats_issue_flagged",
      ])
      .orderBy("name", "asc")
      .execute(),
    db
      .selectFrom("sector")
      .select(["crag_id", sql<number>`COUNT(*)`.as("cnt")])
      .where("crag_id", "is not", null)
      .groupBy("crag_id")
      .execute(),
    db
      .selectFrom("route")
      .leftJoin("sector", "sector.id", "route.sector_id")
      .select([
        "route.id",
        "route.name",
        "route.crag_id",
        "route.sector_id",
        "sector.name as sector_name",
        "route.grade_yds",
        "route.climb_style",
        "route.bolt_count",
        "route.pitch_count",
        "route.route_length",
        "route.year",
      ])
      .where("route.crag_id", "is not", null)
      .execute(),
    db
      .selectFrom("crag_attachment")
      .innerJoin("topo_attachment", "topo_attachment.id", "crag_attachment.attachment_id")
      .select([
        "crag_attachment.crag_id",
        "topo_attachment.id",
        "topo_attachment.name",
        "topo_attachment.type",
        "topo_attachment.url",
      ])
      .orderBy("topo_attachment.created_at", "desc")
      .execute(),
    db
      .selectFrom("sector_attachment")
      .innerJoin("sector", "sector.id", "sector_attachment.sector_id")
      .innerJoin("topo_attachment", "topo_attachment.id", "sector_attachment.attachment_id")
      .select([
        "sector.crag_id",
        "sector_attachment.sector_id",
        "topo_attachment.id",
        "topo_attachment.type",
      ])
      .where("sector.crag_id", "is not", null)
      .execute(),
    db
      .selectFrom("route_attachment")
      .innerJoin("route", "route.id", "route_attachment.route_id")
      .innerJoin("topo_attachment", "topo_attachment.id", "route_attachment.attachment_id")
      .select([
        "route.crag_id",
        "route_attachment.route_id",
        "topo_attachment.id",
        "topo_attachment.type",
      ])
      .where("route.crag_id", "is not", null)
      .execute(),
    db
      .selectFrom("topo")
      .leftJoin("sector", "sector.id", "topo.sector_id")
      .select([
        "topo.id",
        "topo.crag_id",
        "topo.sector_id",
        "sector.crag_id as sector_crag_id",
      ])
      .where("topo.status", "=", "Active")
      .execute(),
  ]);

  const sectorCountByCrag = new Map<number, number>();
  for (const row of sectorCounts) {
    if (row.crag_id != null) {
      sectorCountByCrag.set(row.crag_id, Number(row.cnt));
    }
  }

  // Track unique attachments per crag (deduplicated by attachment id) and crag-level files.
  const uniqueAttachmentsByCrag = new Map<number, Map<number, string>>();
  const cragAttachmentsByCrag = new Map<number, CragDownloadableAttachment[]>();
  const sectorsWithTopo = new Set<number>();
  const routesWithTopo = new Set<number>();
  const drawnTopoCountByCrag = new Map<number, number>();

  const recordAttachment = (cragId: number, attachmentId: number, type: string) => {
    let map = uniqueAttachmentsByCrag.get(cragId);
    if (!map) {
      map = new Map<number, string>();
      uniqueAttachmentsByCrag.set(cragId, map);
    }
    map.set(attachmentId, type);
  };

  for (const row of cragAttachmentRows) {
    recordAttachment(row.crag_id, row.id, row.type);
    if (isDownloadableAttachmentType(row.type)) {
      const list = cragAttachmentsByCrag.get(row.crag_id) ?? [];
      if (!list.some((item) => item.id === row.id)) {
        list.push({
          id: row.id,
          name: row.name,
          type: row.type,
          url: row.url,
        });
        cragAttachmentsByCrag.set(row.crag_id, list);
      }
    }
  }

  for (const row of sectorAttachmentRows) {
    if (row.crag_id != null) {
      recordAttachment(row.crag_id, row.id, row.type);
    }
    sectorsWithTopo.add(row.sector_id);
  }

  for (const row of routeAttachmentRows) {
    if (row.crag_id != null) {
      recordAttachment(row.crag_id, row.id, row.type);
    }
    routesWithTopo.add(row.route_id);
  }

  for (const row of drawnTopoRows) {
    const resolvedCragId = row.crag_id ?? row.sector_crag_id;
    if (resolvedCragId != null) {
      drawnTopoCountByCrag.set(
        resolvedCragId,
        (drawnTopoCountByCrag.get(resolvedCragId) ?? 0) + 1
      );
    }
    if (row.sector_id != null) {
      sectorsWithTopo.add(row.sector_id);
    }
  }

  // Index crags for fast route aggregation.
  const cragLookup = new Map<number, { name: string; slug: string | null }>();
  for (const crag of cragRows) {
    cragLookup.set(crag.id, { name: crag.name, slug: crag.slug });
  }

  const routeCountByCrag = new Map<number, number>();
  const multiPitchCountByCrag = new Map<number, number>();
  const stylesByCrag = new Map<number, Set<string>>();
  const gradeCountsByCrag = new Map<number, GradeCounts>();
  const yearsByCrag = new Map<number, Map<number, number>>();
  const allYearsSet = new Set<number>();
  const datedRoutes: DatedRouteDirectoryItem[] = [];

  for (const route of routeRows) {
    const cragId = route.crag_id;
    if (cragId == null) continue;

    routeCountByCrag.set(cragId, (routeCountByCrag.get(cragId) ?? 0) + 1);

    if (route.pitch_count != null && route.pitch_count > 1) {
      multiPitchCountByCrag.set(cragId, (multiPitchCountByCrag.get(cragId) ?? 0) + 1);
    }

    const style = normalizeStyleLabel(route.climb_style);
    if (style) {
      let styleSet = stylesByCrag.get(cragId);
      if (!styleSet) {
        styleSet = new Set<string>();
        stylesByCrag.set(cragId, styleSet);
      }
      styleSet.add(style);
    }

    let gradeCounts = gradeCountsByCrag.get(cragId);
    if (!gradeCounts) {
      gradeCounts = emptyGradeCounts();
      gradeCountsByCrag.set(cragId, gradeCounts);
    }
    gradeCounts[getGradeTier(route.grade_yds)] += 1;

    if (route.year != null && route.year >= 1900) {
      allYearsSet.add(route.year);

      let cragYearMap = yearsByCrag.get(cragId);
      if (!cragYearMap) {
        cragYearMap = new Map<number, number>();
        yearsByCrag.set(cragId, cragYearMap);
      }
      cragYearMap.set(route.year, (cragYearMap.get(route.year) ?? 0) + 1);

      const cragInfo = cragLookup.get(cragId);
      if (cragInfo) {
        const hasTopo =
          routesWithTopo.has(route.id) ||
          (route.sector_id != null && sectorsWithTopo.has(route.sector_id)) ||
          (cragAttachmentsByCrag.get(cragId)?.length ?? 0) > 0 ||
          (drawnTopoCountByCrag.get(cragId) ?? 0) > 0;

        datedRoutes.push({
          id: route.id,
          name: route.name,
          gradeYds: route.grade_yds,
          climbStyle: style,
          boltCount: route.bolt_count,
          pitchCount: route.pitch_count,
          routeLength: route.route_length,
          year: route.year,
          sectorId: route.sector_id,
          sectorName: route.sector_name,
          cragId,
          cragName: cragInfo.name,
          cragSlug: cragInfo.slug,
          hasTopo,
        });
      }
    }
  }

  datedRoutes.sort((a, b) => {
    if (b.year !== a.year) return b.year - a.year;
    const cragCmp = a.cragName.localeCompare(b.cragName);
    if (cragCmp !== 0) return cragCmp;
    return a.name.localeCompare(b.name);
  });

  const availableYears = Array.from(allYearsSet).sort((a, b) => b - a);

  const crags: CragDirectoryItem[] = cragRows.map((crag) => {
    const attachmentMap = uniqueAttachmentsByCrag.get(crag.id);
    let pdfCount = 0;
    let imageCount = 0;
    let gpxCount = 0;

    if (attachmentMap) {
      for (const type of attachmentMap.values()) {
        const lower = type.toLowerCase();
        if (lower === "application/pdf") pdfCount += 1;
        else if (lower.startsWith("image/")) imageCount += 1;
        else if (lower === "application/gpx+xml") gpxCount += 1;
      }
    }

    const drawnTopoCount = drawnTopoCountByCrag.get(crag.id) ?? 0;
    const topoCount = pdfCount + imageCount + gpxCount + drawnTopoCount;

    const multiPitchCount = multiPitchCountByCrag.get(crag.id) ?? 0;
    const styleList = Array.from(stylesByCrag.get(crag.id) ?? []);
    if (multiPitchCount > 0) {
      styleList.push("Multi-pitch");
    }

    const yearEntries = Array.from(yearsByCrag.get(crag.id)?.entries() ?? [])
      .map(([year, count]) => ({ year, count }))
      .sort((a, b) => b.year - a.year);

    return {
      id: crag.id,
      name: crag.name,
      slug: crag.slug,
      latitude: crag.latitude,
      longitude: crag.longitude,
      sectorCount: sectorCountByCrag.get(crag.id) ?? 0,
      routeCount: routeCountByCrag.get(crag.id) ?? 0,
      multiPitchCount,
      topoCount,
      pdfCount,
      imageCount,
      gpxCount,
      drawnTopoCount,
      cragAttachments: cragAttachmentsByCrag.get(crag.id) ?? [],
      styles: styleList,
      gradeCounts: gradeCountsByCrag.get(crag.id) ?? emptyGradeCounts(),
      routeYears: yearEntries,
      newestRouteYear: yearEntries[0]?.year ?? null,
      statsPublicIssueCount: Number(crag.stats_public_issue_count ?? 0),
      statsIssueFlagged: Boolean(crag.stats_issue_flagged),
    };
  });

  return { crags, datedRoutes, availableYears };
}
