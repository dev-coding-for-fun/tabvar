import { useCallback, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  IconAlertTriangle,
  IconCalendar,
  IconChevronRight,
  IconFileDescription,
  IconList,
  IconMap,
  IconSearch,
  IconX,
} from "@tabler/icons-react";
import type {
  CragDirectoryItem,
  CragDownloadableAttachment,
  DatedRouteDirectoryItem,
} from "~/lib/cragIndex.server";
import { getClimbStyleKey, getGradeTier, type GradeTier } from "~/lib/grades";
import { cn } from "~/ui/lib/cn";
import { CLIMB_STYLE_BADGE_STYLES, GRADE_TIER_STYLES } from "~/ui/lib/theme";
import { Badge } from "~/ui/primitives/badge";
import { Button } from "~/ui/primitives/button";
import { Input } from "~/ui/primitives/input";
import {
  DisclaimerGateDialog,
  triggerAttachmentDownload,
  useDisclaimerGate,
} from "~/ui/shared/DisclaimerGateDialog";
import { CragDownloadButton } from "~/ui/features/topos/CragDownloadButton";
import { CragMap, type MapBounds } from "~/ui/features/topos/CragMap";
import { GradeSparkbar } from "~/ui/features/topos/GradeSparkbar";
import {
  buildSinceYearOptions,
  countCragRoutesSince,
  filterCrags,
  filterDatedRoutes,
  formatTopoSummary,
  INITIAL_TOPOS_FILTERS,
  type ToposFilterState,
} from "~/ui/features/topos/toposFilters";

interface ToposIndexViewProps {
  crags: CragDirectoryItem[];
  datedRoutes: DatedRouteDirectoryItem[];
  availableYears: number[];
}

const STYLE_OPTIONS = [
  "Sport",
  "Trad",
  "Multi-pitch",
  "Ice/Mixed",
  "Boulder",
];

const GRADE_OPTIONS: { value: GradeTier; label: string }[] = [
  { value: "easy", label: "≤5.10" },
  { value: "moderate", label: "5.11" },
  { value: "hard", label: "5.12" },
  { value: "elite", label: "5.13+" },
];

type PrimaryTab = "crags" | "years";
type MobilePane = "list" | "map";

function buildCragHref(crag: CragDirectoryItem, sinceYear: number | null): string {
  const path = `/topos/${encodeURIComponent(String(crag.slug ?? crag.id))}`;
  return sinceYear ? `${path}?since=${sinceYear}` : path;
}

export function ToposIndexView({
  crags,
  datedRoutes,
  availableYears,
}: ToposIndexViewProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab: PrimaryTab =
    searchParams.get("view") === "years" ? "years" : "crags";
  const initialSinceParam = Number(searchParams.get("since"));
  const initialSinceYear =
    Number.isInteger(initialSinceParam) && initialSinceParam >= 1900
      ? initialSinceParam
      : null;

  const [activeTab, setActiveTab] = useState<PrimaryTab>(initialTab);
  const [mobilePane, setMobilePane] = useState<MobilePane>("list");
  const [filters, setFilters] = useState<ToposFilterState>({
    ...INITIAL_TOPOS_FILTERS,
    sinceYear: initialSinceYear,
  });
  const [filterByBounds, setFilterByBounds] = useState(false);
  const [selectedCragId, setSelectedCragId] = useState<number | null>(null);
  const [hoveredCragId, setHoveredCragId] = useState<number | null>(null);
  const listRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  const { runGated, dialogProps } = useDisclaimerGate();

  const sinceYearOptions = useMemo(
    () => buildSinceYearOptions(availableYears),
    [availableYears]
  );

  const cragsWithToposTotal = useMemo(
    () => crags.filter((c) => c.topoCount > 0).length,
    [crags]
  );

  const filteredCrags = useMemo(
    () => filterCrags(crags, filters),
    [crags, filters]
  );

  const filteredDatedRoutes = useMemo(
    () => filterDatedRoutes(datedRoutes, filters),
    [datedRoutes, filters]
  );

  const routesGroupedByYear = useMemo(() => {
    const groups = new Map<number, DatedRouteDirectoryItem[]>();
    for (const route of filteredDatedRoutes) {
      const list = groups.get(route.year) ?? [];
      list.push(route);
      groups.set(route.year, list);
    }
    return Array.from(groups.entries()).sort((a, b) => b[0] - a[0]);
  }, [filteredDatedRoutes]);

  const undatedWithToposCount = useMemo(() => {
    if (filters.sinceYear === null) return 0;
    return crags.filter(
      (c) =>
        c.topoCount > 0 &&
        (c.newestRouteYear === null || c.newestRouteYear < filters.sinceYear!)
    ).length;
  }, [crags, filters.sinceYear]);

  const selectedCrag = useMemo(
    () => filteredCrags.find((c) => c.id === selectedCragId) ?? null,
    [filteredCrags, selectedCragId]
  );

  const hasActiveFilters =
    filters.query.trim() !== "" ||
    filters.sinceYear !== null ||
    filters.hasToposOnly ||
    filters.openIssuesOnly ||
    filters.style !== "all" ||
    filters.gradeTier !== "all" ||
    filterByBounds;

  const updateUrlParams = useCallback(
    (nextTab: PrimaryTab, nextSince: number | null) => {
      const next = new URLSearchParams(searchParams);
      if (nextTab === "years") next.set("view", "years");
      else next.delete("view");

      if (nextSince !== null) next.set("since", String(nextSince));
      else next.delete("since");

      setSearchParams(next, { replace: true, preventScrollReset: true });
    },
    [searchParams, setSearchParams]
  );

  const handleTabChange = (tab: PrimaryTab) => {
    setActiveTab(tab);
    updateUrlParams(tab, filters.sinceYear);
  };

  const handleSinceYearChange = (year: number | null) => {
    setFilters((prev) => ({ ...prev, sinceYear: year }));
    updateUrlParams(activeTab, year);
  };

  const handleBoundsChange = useCallback((bounds: MapBounds | null) => {
    setFilters((prev) => ({ ...prev, bounds }));
  }, []);

  const handleResetFilters = () => {
    setFilters(INITIAL_TOPOS_FILTERS);
    setFilterByBounds(false);
    updateUrlParams(activeTab, null);
  };

  const handleDownloadAttachment = useCallback(
    (attachment: CragDownloadableAttachment) => {
      runGated(() => triggerAttachmentDownload(attachment));
    },
    [runGated]
  );

  const handleSelectCragFromMap = useCallback((cragId: number | null) => {
    setSelectedCragId(cragId);
    if (cragId !== null) {
      const node = listRefs.current.get(cragId);
      node?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {/* Compact page header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Bow Valley Topos
            </h1>
            <Badge
              variant="secondary"
              className="border-primary/20 bg-brand-lime-subtle font-mono text-xs text-foreground"
            >
              {cragsWithToposTotal} crags with topos
            </Badge>
          </div>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Downloadable topo supplements, newer routes not yet in print guidebooks, and community hardware notices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/issues">
              <IconAlertTriangle className="size-4 text-destructive" />
              Route Issues
            </Link>
          </Button>

          {/* Primary mode switch: Crags vs By Year */}
          <div
            className="inline-flex items-center rounded-md border border-border bg-secondary/70 p-0.5 text-xs"
            role="tablist"
            aria-label="Browse mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "crags"}
              onClick={() => handleTabChange("crags")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 font-medium transition-colors cursor-pointer",
                activeTab === "crags"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <IconMap className="size-3.5" />
              <span>Crags</span>
              <span className="font-mono text-[11px] text-muted-foreground">
                {filteredCrags.length}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "years"}
              onClick={() => handleTabChange("years")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 font-medium transition-colors cursor-pointer",
                activeTab === "years"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <IconCalendar className="size-3.5" />
              <span>By Year</span>
              <span className="font-mono text-[11px] text-muted-foreground">
                {filteredDatedRoutes.length}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter bar */}
      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <IconSearch className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={filters.query}
            onChange={(event) =>
              setFilters((prev) => ({ ...prev, query: event.target.value }))
            }
            placeholder={
              activeTab === "crags"
                ? "Filter crags by name…"
                : "Filter routes, sectors, or crags…"
            }
            aria-label={
              activeTab === "crags"
                ? "Filter crags by name"
                : "Filter routes, sectors, or crags"
            }
            className="h-9 pl-9"
          />
        </div>

        {/* Flexible "New since" year filter */}
        {sinceYearOptions.length > 0 && (
          <div className="inline-flex items-center gap-1.5 rounded-md border border-input bg-card px-2.5 h-9 text-xs">
            <IconCalendar className="size-3.5 text-primary shrink-0" aria-hidden="true" />
            <label htmlFor="topos-since-year" className="text-muted-foreground whitespace-nowrap">
              New since
            </label>
            <select
              id="topos-since-year"
              value={filters.sinceYear ?? ""}
              onChange={(event) =>
                handleSinceYearChange(
                  event.target.value ? Number(event.target.value) : null
                )
              }
              className="bg-transparent font-mono font-medium text-foreground outline-none cursor-pointer pr-1"
            >
              <option value="">Any year</option>
              {sinceYearOptions.map((year) => (
                <option key={year} value={year}>
                  {year}+
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Has topos quick toggle */}
        <button
          type="button"
          onClick={() =>
            setFilters((prev) => ({ ...prev, hasToposOnly: !prev.hasToposOnly }))
          }
          aria-pressed={filters.hasToposOnly}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors cursor-pointer",
            filters.hasToposOnly
              ? "border-primary bg-primary text-primary-foreground"
              : "border-input bg-card text-foreground hover:bg-secondary"
          )}
        >
          <IconFileDescription className="size-3.5" />
          <span>Has topos</span>
        </button>

        {/* Style filter */}
        <select
          aria-label="Filter by climb style"
          value={filters.style}
          onChange={(event) =>
            setFilters((prev) => ({ ...prev, style: event.target.value }))
          }
          className="h-9 rounded-md border border-input bg-card px-2.5 text-xs font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
        >
          <option value="all">All styles</option>
          {STYLE_OPTIONS.map((style) => (
            <option key={style} value={style}>
              {style}
            </option>
          ))}
        </select>

        {/* Grade tier filter */}
        <select
          aria-label="Filter by grade"
          value={filters.gradeTier}
          onChange={(event) =>
            setFilters((prev) => ({
              ...prev,
              gradeTier: event.target.value as GradeTier | "all",
            }))
          }
          className="h-9 rounded-md border border-input bg-card px-2.5 text-xs font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
        >
          <option value="all">All grades</option>
          {GRADE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        {/* Open issues toggle (Crags view) */}
        {activeTab === "crags" && (
          <button
            type="button"
            onClick={() =>
              setFilters((prev) => ({
                ...prev,
                openIssuesOnly: !prev.openIssuesOnly,
              }))
            }
            aria-pressed={filters.openIssuesOnly}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors cursor-pointer",
              filters.openIssuesOnly
                ? "border-destructive bg-destructive text-destructive-foreground"
                : "border-input bg-card text-foreground hover:bg-secondary"
            )}
          >
            <IconAlertTriangle className="size-3.5" />
            <span>Open issues</span>
          </button>
        )}

        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleResetFilters}
            className="h-9 px-2.5 text-xs text-muted-foreground"
          >
            <IconX className="size-3.5" />
            Reset
          </Button>
        )}
      </div>

      {/* Main Content */}
      {activeTab === "crags" ? (
        <div className="mt-4">
          {/* Mobile List | Map toggle */}
          <div className="mb-3 flex items-center justify-between lg:hidden">
            <span className="text-xs text-muted-foreground">
              Showing <strong className="text-foreground">{filteredCrags.length}</strong>{" "}
              of {crags.length} crags
            </span>
            <div className="inline-flex items-center rounded-md border border-border bg-secondary/70 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMobilePane("list")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-sm px-2.5 py-1 font-medium cursor-pointer",
                  mobilePane === "list"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground"
                )}
              >
                <IconList className="size-3.5" />
                List
              </button>
              <button
                type="button"
                onClick={() => setMobilePane("map")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-sm px-2.5 py-1 font-medium cursor-pointer",
                  mobilePane === "map"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground"
                )}
              >
                <IconMap className="size-3.5" />
                Map
              </button>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-12">
            {/* Left pane: Crag Directory List */}
            <div
              className={cn(
                "space-y-2.5 lg:col-span-5 lg:max-h-[calc(100vh-15.5rem)] lg:min-h-[560px] lg:overflow-y-auto lg:pr-1",
                mobilePane === "map" ? "hidden lg:block" : "block"
              )}
            >
              {filteredCrags.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border bg-card/50 p-8 text-center">
                  <p className="text-sm font-medium text-foreground">
                    No crags match these filters.
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Try widening the &ldquo;New since&rdquo; year or clearing active filters.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleResetFilters}
                    className="mt-3"
                  >
                    Reset filters
                  </Button>
                </div>
              ) : (
                filteredCrags.map((crag) => {
                  const isSelected = selectedCragId === crag.id;
                  const isHovered = hoveredCragId === crag.id;
                  const topoSummary = formatTopoSummary(crag);
                  const sinceCount =
                    filters.sinceYear !== null
                      ? countCragRoutesSince(crag, filters.sinceYear)
                      : 0;

                  return (
                    <div
                      key={crag.id}
                      ref={(node) => {
                        if (node) listRefs.current.set(crag.id, node);
                        else listRefs.current.delete(crag.id);
                      }}
                      onMouseEnter={() => setHoveredCragId(crag.id)}
                      onMouseLeave={() =>
                        setHoveredCragId((prev) => (prev === crag.id ? null : prev))
                      }
                      onClick={() => setSelectedCragId(crag.id)}
                      role="presentation"
                      className={cn(
                        "group rounded-lg border bg-card p-3.5 transition-colors",
                        isSelected
                          ? "border-primary ring-1 ring-primary/30"
                          : isHovered
                            ? "border-primary/45 bg-card"
                            : "border-border hover:border-primary/35"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={buildCragHref(crag, filters.sinceYear)}
                              onClick={(event) => event.stopPropagation()}
                              className="font-display text-xl font-bold leading-tight text-foreground hover:text-primary hover:underline"
                            >
                              {crag.name}
                            </Link>

                            {filters.sinceYear !== null && sinceCount > 0 ? (
                              <Badge
                                variant="secondary"
                                className="border-primary/25 bg-brand-lime-subtle font-mono text-[11px] text-foreground"
                              >
                                {sinceCount} {sinceCount === 1 ? "route" : "routes"} (
                                {filters.sinceYear}+)
                              </Badge>
                            ) : (
                              crag.newestRouteYear && (
                                <span className="rounded-xs bg-secondary px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                                  {crag.newestRouteYear}
                                </span>
                              )
                            )}
                          </div>

                          <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                            {crag.routeCount}{" "}
                            {crag.routeCount === 1 ? "route" : "routes"} ·{" "}
                            {crag.sectorCount}{" "}
                            {crag.sectorCount === 1 ? "sector" : "sectors"}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <CragDownloadButton
                            attachments={crag.cragAttachments}
                            onDownload={handleDownloadAttachment}
                          />
                          <Link
                            to={buildCragHref(crag, filters.sinceYear)}
                            onClick={(event) => event.stopPropagation()}
                            aria-label={`Open ${crag.name}`}
                            className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
                          >
                            <IconChevronRight className="size-4" />
                          </Link>
                        </div>
                      </div>

                      <GradeSparkbar counts={crag.gradeCounts} className="mt-2.5" />

                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {topoSummary && (
                          <span className="inline-flex items-center gap-1 rounded-sm border border-primary/20 bg-brand-lime-subtle/70 px-1.5 py-0.5 font-mono text-[11px] font-medium text-foreground">
                            <IconFileDescription className="size-3 text-primary" />
                            {topoSummary}
                          </span>
                        )}

                        {crag.styles.slice(0, 3).map((style) => (
                          <span
                            key={style}
                            className={cn(
                              "rounded-sm border px-1.5 py-0.5 text-[11px] font-medium",
                              CLIMB_STYLE_BADGE_STYLES[getClimbStyleKey(style)]
                            )}
                          >
                            {style}
                          </span>
                        ))}

                        {crag.statsPublicIssueCount > 0 && (
                          <Badge variant="destructive" className="text-[11px]">
                            <IconAlertTriangle className="size-3" />
                            {crag.statsPublicIssueCount}{" "}
                            {crag.statsPublicIssueCount === 1 ? "issue" : "issues"}
                          </Badge>
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              {/* Honest explanation for undated topos whenever a year filter is active */}
              {filters.sinceYear !== null && undatedWithToposCount > 0 && (
                <div className="rounded-md border border-border bg-secondary/40 px-3 py-2.5 text-xs text-muted-foreground">
                  Showing crags with dated routes from{" "}
                  <span className="font-mono font-medium text-foreground">
                    {filters.sinceYear}+
                  </span>
                  . {undatedWithToposCount} other{" "}
                  {undatedWithToposCount === 1 ? "crag has" : "crags have"} undated or
                  older topos.{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setFilters((prev) => ({
                        ...prev,
                        sinceYear: null,
                        hasToposOnly: true,
                      }));
                      updateUrlParams("crags", null);
                    }}
                    className="font-medium text-primary underline underline-offset-2 cursor-pointer"
                  >
                    Show all with topos
                  </button>
                </div>
              )}
            </div>

            {/* Right pane: Sticky Mapbox Map */}
            <div
              className={cn(
                "lg:col-span-7",
                mobilePane === "list" ? "hidden lg:block" : "block"
              )}
            >
              <CragMap
                crags={filteredCrags}
                selectedCrag={selectedCrag}
                hoveredCragId={hoveredCragId}
                sinceYear={filters.sinceYear}
                filterByBounds={filterByBounds}
                onToggleFilterByBounds={setFilterByBounds}
                onBoundsChange={handleBoundsChange}
                onSelectCrag={handleSelectCragFromMap}
                onHoverCrag={setHoveredCragId}
                onDownloadAttachment={handleDownloadAttachment}
                className="h-[68vh] min-h-[420px] lg:sticky lg:top-20 lg:h-[calc(100vh-15.5rem)] lg:min-h-[560px]"
              />
            </div>
          </div>
        </div>
      ) : (
        /* By Year feed: year-grouped newer & dated routes */
        <div className="mt-5 space-y-6">
          {routesGroupedByYear.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-card/50 p-10 text-center">
              <p className="text-sm font-medium text-foreground">
                No dated routes match these filters.
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Older routes without a recorded establishment year are still browsable in the Crags view.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetFilters}
                className="mt-3"
              >
                Reset filters
              </Button>
            </div>
          ) : (
            routesGroupedByYear.map(([year, routes]) => (
              <section key={year} aria-labelledby={`routes-year-${year}`}>
                <div className="mb-2.5 flex items-baseline gap-2.5 border-b border-border pb-1.5">
                  <h2
                    id={`routes-year-${year}`}
                    className="font-display text-2xl font-bold tracking-tight"
                  >
                    {year}
                  </h2>
                  <span className="font-mono text-xs text-muted-foreground">
                    {routes.length} {routes.length === 1 ? "route" : "routes"}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {routes.map((route) => {
                    const tier = getGradeTier(route.gradeYds);
                    const cragSegment = encodeURIComponent(
                      String(route.cragSlug ?? route.cragId)
                    );
                    const href = `/topos/${cragSegment}#route-${route.id}`;
                    const metaBits = [
                      route.pitchCount && route.pitchCount > 1
                        ? `${route.pitchCount}p`
                        : null,
                      route.boltCount ? `${route.boltCount}b` : null,
                      route.routeLength ? `${route.routeLength}m` : null,
                    ].filter(Boolean);

                    return (
                      <Link
                        key={route.id}
                        to={href}
                        className="relative flex flex-wrap items-center justify-between gap-2 overflow-hidden rounded-md border border-border bg-card py-2.5 pr-3 pl-4 transition-colors hover:border-primary/40 hover:bg-secondary/40"
                      >
                        <span
                          className={cn(
                            "absolute inset-y-0 left-0 w-1.5",
                            GRADE_TIER_STYLES[tier].rail
                          )}
                          aria-hidden="true"
                        />

                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <span className="font-medium text-foreground">
                            {route.name}
                          </span>
                          {route.gradeYds && (
                            <span
                              className={cn(
                                "rounded-sm border px-1.5 py-0.5 font-mono text-xs font-semibold",
                                GRADE_TIER_STYLES[tier].pill
                              )}
                            >
                              {route.gradeYds}
                            </span>
                          )}
                          {route.climbStyle && (
                            <span
                              className={cn(
                                "rounded-sm border px-1.5 py-0.5 text-[11px] font-medium",
                                CLIMB_STYLE_BADGE_STYLES[
                                  getClimbStyleKey(route.climbStyle)
                                ]
                              )}
                            >
                              {route.climbStyle}
                            </span>
                          )}
                          {metaBits.length > 0 && (
                            <span className="font-mono text-xs text-muted-foreground">
                              {metaBits.join(" · ")}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="truncate">
                            {route.sectorName ? `${route.sectorName} · ` : ""}
                            <strong className="font-medium text-foreground">
                              {route.cragName}
                            </strong>
                          </span>
                          {route.hasTopo && (
                            <span className="inline-flex items-center gap-1 rounded-sm border border-primary/20 bg-brand-lime-subtle px-1.5 py-0.5 font-mono text-[11px] font-medium text-foreground">
                              <IconFileDescription className="size-3 text-primary" />
                              Topo
                            </span>
                          )}
                          <IconChevronRight className="size-4 shrink-0" />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>
      )}

      <DisclaimerGateDialog {...dialogProps} />
    </div>
  );
}
