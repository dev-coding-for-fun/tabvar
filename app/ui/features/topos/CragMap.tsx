import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import * as mapboxglNamespace from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import {
  IconAlertTriangle,
  IconArrowRight,
  IconExternalLink,
  IconFileDescription,
  IconMapPin,
  IconX,
} from "@tabler/icons-react";
import { useMapboxContext } from "~/contexts/MapboxContext";
import type {
  CragDirectoryItem,
  CragDownloadableAttachment,
} from "~/lib/cragIndex.server";
import { cn } from "~/ui/lib/cn";
import { Badge } from "~/ui/primitives/badge";
import { Button } from "~/ui/primitives/button";
import { CragDownloadButton } from "~/ui/features/topos/CragDownloadButton";
import { GradeSparkbar } from "~/ui/features/topos/GradeSparkbar";

const mapboxgl = mapboxglNamespace.default;

const BOW_VALLEY_CENTER: [number, number] = [-115.5708, 51.1784];
const DEFAULT_ZOOM = 9;

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

interface CragMapProps {
  crags: CragDirectoryItem[];
  selectedCrag: CragDirectoryItem | null;
  hoveredCragId: number | null;
  sinceYear: number | null;
  filterByBounds: boolean;
  onToggleFilterByBounds: (next: boolean) => void;
  onBoundsChange: (bounds: MapBounds | null) => void;
  onSelectCrag: (cragId: number | null) => void;
  onHoverCrag: (cragId: number | null) => void;
  onDownloadAttachment: (attachment: CragDownloadableAttachment) => void;
  className?: string;
}

function buildCragHref(crag: CragDirectoryItem, sinceYear: number | null): string {
  const path = `/topos/${encodeURIComponent(String(crag.slug ?? crag.id))}`;
  return sinceYear ? `${path}?since=${sinceYear}` : path;
}

function createMarkerElement(
  crag: CragDirectoryItem,
  isSelected: boolean,
  isHovered: boolean,
  onSelect: () => void,
  onHover: (hovering: boolean) => void
): HTMLButtonElement {
  const hasTopos = crag.topoCount > 0;
  const isFlagged = crag.statsIssueFlagged;
  const active = isSelected || isHovered;

  const el = document.createElement("button");
  el.type = "button";
  el.setAttribute("aria-label", `${crag.name}${hasTopos ? ` (${crag.topoCount} topos)` : ""}`);
  el.title = crag.name;

  el.style.display = "inline-flex";
  el.style.alignItems = "center";
  el.style.justifyContent = "center";
  el.style.borderRadius = "9999px";
  el.style.cursor = "pointer";
  el.style.padding = "0";
  el.style.transition = "transform 140ms ease, box-shadow 140ms ease";
  el.style.fontFamily = "var(--font-mono)";
  el.style.fontWeight = "600";
  el.style.lineHeight = "1";

  if (hasTopos) {
    el.style.width = active ? "28px" : "24px";
    el.style.height = active ? "28px" : "24px";
    el.style.fontSize = "11px";
    el.style.backgroundColor = isSelected ? "#0d241d" : "#057c41";
    el.style.color = "#fffefa";
    el.style.border = isFlagged ? "2.5px solid #e07656" : "2px solid #fffefa";
    el.textContent = crag.topoCount > 9 ? "9+" : String(crag.topoCount);
  } else {
    el.style.width = active ? "16px" : "12px";
    el.style.height = active ? "16px" : "12px";
    el.style.backgroundColor = isSelected ? "#18352b" : "#64746b";
    el.style.border = isFlagged ? "2.5px solid #e07656" : "2px solid #fffefa";
  }

  el.style.boxShadow = active
    ? "0 0 0 4px rgba(5, 124, 65, 0.28), 0 4px 12px rgba(0, 0, 0, 0.35)"
    : "0 2px 6px rgba(0, 0, 0, 0.28)";

  el.addEventListener("click", (event) => {
    event.stopPropagation();
    onSelect();
  });
  el.addEventListener("mouseenter", () => onHover(true));
  el.addEventListener("mouseleave", () => onHover(false));

  return el;
}

export function CragMap({
  crags,
  selectedCrag,
  hoveredCragId,
  sinceYear,
  filterByBounds,
  onToggleFilterByBounds,
  onBoundsChange,
  onSelectCrag,
  onHoverCrag,
  onDownloadAttachment,
  className,
}: CragMapProps) {
  const { mapboxAccessToken, mapboxStyleUrl } = useMapboxContext();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<Map<number, mapboxgl.Marker>>(new Map());
  const [mapError, setMapError] = useState<string | null>(null);
  const filterByBoundsRef = useRef(filterByBounds);
  const onBoundsChangeRef = useRef(onBoundsChange);
  const onSelectCragRef = useRef(onSelectCrag);
  const onHoverCragRef = useRef(onHoverCrag);

  useEffect(() => {
    filterByBoundsRef.current = filterByBounds;
  }, [filterByBounds]);

  useEffect(() => {
    onBoundsChangeRef.current = onBoundsChange;
  }, [onBoundsChange]);

  useEffect(() => {
    onSelectCragRef.current = onSelectCrag;
  }, [onSelectCrag]);

  useEffect(() => {
    onHoverCragRef.current = onHoverCrag;
  }, [onHoverCrag]);

  // Initialize Mapbox once per mount. Catch WebGL failures so the crag directory stays usable.
  useEffect(() => {
    if (!containerRef.current || !mapboxAccessToken || !mapboxStyleUrl) return;
    const markers = markersRef.current;

    let mapInstance: mapboxgl.Map;
    try {
      mapInstance = new mapboxgl.Map({
        container: containerRef.current,
        style: mapboxStyleUrl,
        accessToken: mapboxAccessToken,
        center: BOW_VALLEY_CENTER,
        zoom: DEFAULT_ZOOM,
        cooperativeGestures:
          "ontouchstart" in window || navigator.maxTouchPoints > 0,
      });
    } catch (error) {
      console.error("Failed to initialize Mapbox map:", error);
      setMapError(
        error instanceof Error
          ? error.message
          : "Interactive map could not be initialized."
      );
      return;
    }

    mapInstance.addControl(new mapboxgl.NavigationControl(), "top-right");
    mapInstance.addControl(new mapboxgl.FullscreenControl(), "bottom-right");

    const emitBoundsIfFiltering = () => {
      if (!filterByBoundsRef.current) return;
      const b = mapInstance.getBounds();
      if (!b) return;
      onBoundsChangeRef.current({
        north: b.getNorth(),
        south: b.getSouth(),
        east: b.getEast(),
        west: b.getWest(),
      });
    };

    mapInstance.on("moveend", emitBoundsIfFiltering);
    mapInstance.on("click", () => onSelectCragRef.current(null));

    mapRef.current = mapInstance;

    const resizeObserver = new ResizeObserver(() => {
      mapInstance.resize();
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      markers.forEach((marker) => marker.remove());
      markers.clear();
      mapInstance.remove();
      mapRef.current = null;
    };
  }, [mapboxAccessToken, mapboxStyleUrl]);

  // Emit current bounds immediately when user enables "Filter to map view".
  useEffect(() => {
    const mapInstance = mapRef.current;
    if (!mapInstance) return;
    if (!filterByBounds) {
      onBoundsChange(null);
      return;
    }
    const b = mapInstance.getBounds();
    if (b) {
      onBoundsChange({
        north: b.getNorth(),
        south: b.getSouth(),
        east: b.getEast(),
        west: b.getWest(),
      });
    }
  }, [filterByBounds, onBoundsChange]);

  // Smoothly pan to selected crag if it's currently outside the viewport.
  useEffect(() => {
    const mapInstance = mapRef.current;
    if (!mapInstance || !selectedCrag) return;
    if (selectedCrag.latitude == null || selectedCrag.longitude == null) return;

    const lngLat: [number, number] = [selectedCrag.longitude, selectedCrag.latitude];
    const bounds = mapInstance.getBounds();
    if (!bounds || !bounds.contains(lngLat)) {
      mapInstance.easeTo({ center: lngLat, duration: 400 });
    }
  }, [selectedCrag]);

  // Sync markers with filtered crags and active highlight state.
  useEffect(() => {
    const mapInstance = mapRef.current;
    if (!mapInstance) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    for (const crag of crags) {
      if (crag.latitude == null || crag.longitude == null) continue;

      const isSelected = selectedCrag?.id === crag.id;
      const isHovered = hoveredCragId === crag.id;
      const el = createMarkerElement(
        crag,
        isSelected,
        isHovered,
        () => onSelectCragRef.current(crag.id),
        (hovering) => onHoverCragRef.current(hovering ? crag.id : null)
      );

      const marker = new mapboxgl.Marker({ element: el, anchor: "center" })
        .setLngLat([crag.longitude, crag.latitude])
        .addTo(mapInstance);

      const wrapper = marker.getElement();
      if (isSelected) {
        wrapper.style.zIndex = "30";
      } else if (isHovered) {
        wrapper.style.zIndex = "20";
      } else if (crag.topoCount > 0) {
        wrapper.style.zIndex = "10";
      } else {
        wrapper.style.zIndex = "1";
      }

      markersRef.current.set(crag.id, marker);
    }
  }, [crags, selectedCrag, hoveredCragId]);

  if (!mapboxAccessToken || !mapboxStyleUrl || mapError) {
    return (
      <div
        role="status"
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-lg border border-border bg-secondary/40 p-6 text-center text-sm text-muted-foreground",
          className
        )}
      >
        <IconAlertTriangle className="size-6 text-destructive" aria-hidden="true" />
        <p className="font-medium text-foreground">Interactive map unavailable</p>
        <p className="max-w-sm text-xs text-muted-foreground">
          {mapError
            ? `Your browser could not initialize WebGL (${mapError}). You can still browse, filter, and download topos from the list.`
            : "Map configuration is unavailable in this environment."}
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-lg border border-border bg-secondary/30",
        className
      )}
    >
      <div ref={containerRef} className="h-full w-full" />

      {/* Top-left map area filter toggle + compact legend */}
      <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onToggleFilterByBounds(!filterByBounds)}
          className={cn(
            "pointer-events-auto inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium shadow-sm transition-colors cursor-pointer",
            filterByBounds
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card/95 text-foreground hover:bg-secondary backdrop-blur-xs"
          )}
        >
          <IconMapPin className="size-3.5" />
          <span>{filterByBounds ? "Filtering by map area" : "Filter to map area"}</span>
        </button>

        <div className="hidden sm:inline-flex items-center gap-2.5 rounded-md border border-border bg-card/90 px-2.5 py-1.5 text-[11px] text-muted-foreground shadow-sm backdrop-blur-xs">
          <span className="inline-flex items-center gap-1">
            <span className="size-2.5 rounded-full bg-[#057c41]" />
            Has topos
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2 rounded-full bg-[#64746b]" />
            Routes only
          </span>
        </div>
      </div>

      {/* Bottom-left React preview card for selected crag */}
      {selectedCrag && (
        <div className="absolute right-3 bottom-3 left-3 z-20 sm:right-auto sm:w-80">
          <div className="rounded-lg border border-border bg-card/98 p-3.5 text-card-foreground shadow-lg backdrop-blur-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <Link
                  to={buildCragHref(selectedCrag, sinceYear)}
                  className="font-display text-xl font-bold leading-tight text-foreground hover:text-primary hover:underline"
                >
                  {selectedCrag.name}
                </Link>
                <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                  {selectedCrag.routeCount}{" "}
                  {selectedCrag.routeCount === 1 ? "route" : "routes"} ·{" "}
                  {selectedCrag.sectorCount}{" "}
                  {selectedCrag.sectorCount === 1 ? "sector" : "sectors"}
                  {selectedCrag.newestRouteYear ? ` · ${selectedCrag.newestRouteYear}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectCrag(null)}
                aria-label="Close crag preview"
                className="rounded-sm p-1 text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
              >
                <IconX className="size-4" />
              </button>
            </div>

            <GradeSparkbar counts={selectedCrag.gradeCounts} className="mt-2.5" />

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {selectedCrag.topoCount > 0 && (
                <Badge
                  variant="secondary"
                  className="border-primary/20 bg-brand-lime-subtle text-foreground font-mono text-[11px]"
                >
                  <IconFileDescription className="size-3 text-primary" />
                  {selectedCrag.topoCount}{" "}
                  {selectedCrag.topoCount === 1 ? "topo" : "topos"}
                </Badge>
              )}
              {selectedCrag.statsPublicIssueCount > 0 && (
                <Badge variant="destructive" className="text-[11px]">
                  <IconAlertTriangle className="size-3" />
                  {selectedCrag.statsPublicIssueCount}{" "}
                  {selectedCrag.statsPublicIssueCount === 1 ? "issue" : "issues"}
                </Badge>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
              <div className="flex items-center gap-1.5">
                <CragDownloadButton
                  attachments={selectedCrag.cragAttachments}
                  onDownload={onDownloadAttachment}
                />
                {selectedCrag.latitude != null && selectedCrag.longitude != null && (
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs text-muted-foreground"
                  >
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${selectedCrag.latitude},${selectedCrag.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Directions
                      <IconExternalLink className="size-3" />
                    </a>
                  </Button>
                )}
              </div>

              <Button asChild size="sm" className="h-7 px-2.5 text-xs">
                <Link to={buildCragHref(selectedCrag, sinceYear)}>
                  Open crag
                  <IconArrowRight className="size-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
