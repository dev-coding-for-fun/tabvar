import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  IconAlertTriangle,
  IconArrowRight,
  IconLoader2,
  IconMap,
  IconSearch,
  IconX,
} from "@tabler/icons-react";
import {
  buildQuickSearchHref,
  fetchQuickSearchResults,
  getQuickSearchDisplayName,
  getQuickSearchGradeTier,
  getQuickSearchKey,
  getQuickSearchSubtitle,
  type QuickSearchResult,
} from "./search";

interface QuickSearchDialogProps {
  open: boolean;
  onClose: () => void;
  searchApiUrl: string;
  appBaseUrl: string;
  onNavigate?: (href: string, event?: React.MouseEvent) => void;
}

const QUICK_LINKS = [
  {
    id: "quick-topos",
    label: "Browse all crags & topos",
    subtitle: "Interactive map and Bow Valley climbing directory",
    path: "/topos",
    icon: "map" as const,
  },
  {
    id: "quick-report",
    label: "Report a hardware problem",
    subtitle: "Flag loose hangers, rusty bolts, or worn anchors",
    path: "/issues/create",
    icon: "alert" as const,
  },
  {
    id: "quick-issues",
    label: "View issue tracker",
    subtitle: "Open and recently resolved route issues",
    path: "/issues",
    icon: "alert" as const,
  },
];

export function QuickSearchDialog({
  open,
  onClose,
  searchApiUrl,
  appBaseUrl,
  onNavigate,
}: QuickSearchDialogProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<QuickSearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const trimmedQuery = query.trim();
  const isSearchingMode = trimmedQuery.length >= 2;
  const visibleResults = isSearchingMode ? results : [];
  const visibleLoading = isSearchingMode && isLoading;
  const visibleError = isSearchingMode ? error : null;
  const selectableCount = isSearchingMode ? visibleResults.length : QUICK_LINKS.length;

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  // Debounced live search with AbortController so stale responses never overwrite newer ones.
  useEffect(() => {
    if (!open || !isSearchingMode) return;

    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      setIsLoading(true);
      setError(null);
      try {
        const nextResults = await fetchQuickSearchResults({
          searchApiUrl,
          query: trimmedQuery,
          limit: 12,
          signal: controller.signal,
        });
        setResults(nextResults);
        setActiveIndex(0);
        setIsLoading(false);
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        setResults([]);
        setError("Search is temporarily unavailable.");
        setIsLoading(false);
      }
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, isSearchingMode, searchApiUrl, trimmedQuery]);

  // Keep active item visible when arrowing through results.
  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(
      `[data-qs-index="${activeIndex}"]`
    );
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  const navigateTo = useCallback(
    (href: string, event?: React.MouseEvent) => {
      onClose();
      setQuery("");
      if (onNavigate) {
        onNavigate(href, event);
      } else {
        window.location.href = href;
      }
    },
    [onClose, onNavigate]
  );

  const resolveAppPath = useCallback(
    (path: string) => {
      const base = appBaseUrl.replace(/\/+$/, "");
      return base ? `${base}${path}` : path;
    },
    [appBaseUrl]
  );

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (selectableCount > 0) {
        setActiveIndex((prev) => (prev + 1) % selectableCount);
      }
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (selectableCount > 0) {
        setActiveIndex((prev) => (prev - 1 + selectableCount) % selectableCount);
      }
      return;
    }

    if (event.key === "Enter" && selectableCount > 0) {
      event.preventDefault();
      if (isSearchingMode) {
        const selected = results[activeIndex];
        if (selected) {
          navigateTo(buildQuickSearchHref(selected, appBaseUrl));
        }
      } else {
        const selected = QUICK_LINKS[activeIndex];
        if (selected) {
          navigateTo(resolveAppPath(selected.path));
        }
      }
    }
  };

  if (!open) return null;

  return (
    <div
      className="tv-qs-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div
        className="tv-qs-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Search crags, sectors, and routes"
        onKeyDown={handleKeyDown}
      >
        <div className="tv-qs-input-row">
          {visibleLoading ? (
            <IconLoader2
              size={18}
              className="tv-spin"
              style={{ color: "var(--tv-muted)", flexShrink: 0 }}
              aria-hidden="true"
            />
          ) : (
            <IconSearch
              size={18}
              style={{ color: "var(--tv-muted)", flexShrink: 0 }}
              aria-hidden="true"
            />
          )}

          <input
            ref={inputRef}
            type="search"
            className="tv-qs-input"
            value={query}
            onChange={(event) => {
              const next = event.target.value;
              setQuery(next);
              setActiveIndex(0);
              if (next.trim().length < 2) {
                setResults([]);
                setError(null);
                setIsLoading(false);
              }
            }}
            placeholder="Search crags, sectors, or routes…"
            aria-label="Search crags, sectors, or routes"
            autoComplete="off"
            spellCheck={false}
          />

          {query && (
            <button
              type="button"
              className="tv-qs-icon-btn"
              onClick={() => {
                setQuery("");
                setResults([]);
                setError(null);
                setIsLoading(false);
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
            >
              <IconX size={16} />
            </button>
          )}

          <button
            type="button"
            className="tv-qs-icon-btn"
            onClick={onClose}
            aria-label="Close search"
          >
            <span className="tv-search-trigger__kbd">Esc</span>
          </button>
        </div>

        <ul className="tv-qs-list" ref={listRef} role="listbox" aria-label="Search results">
          {!isSearchingMode ? (
            <>
              <li className="tv-qs-section-title" role="presentation">
                Quick links
              </li>
              {QUICK_LINKS.map((link, index) => {
                const href = resolveAppPath(link.path);
                return (
                  <li key={link.id} role="option" aria-selected={activeIndex === index}>
                    <a
                      href={href}
                      data-qs-index={index}
                      className={`tv-qs-item ${activeIndex === index ? "tv-qs-item--active" : ""}`}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={(event) => {
                        if (onNavigate) {
                          event.preventDefault();
                        }
                        navigateTo(href, event);
                      }}
                    >
                      <div className="tv-qs-item__main">
                        {link.icon === "map" ? (
                          <IconMap size={16} style={{ color: "var(--tv-primary)", flexShrink: 0 }} />
                        ) : (
                          <IconAlertTriangle size={16} style={{ color: "var(--tv-muted)", flexShrink: 0 }} />
                        )}
                        <div className="tv-qs-item__text">
                          <span className="tv-qs-item__name">{link.label}</span>
                          <span className="tv-qs-item__sub">{link.subtitle}</span>
                        </div>
                      </div>
                      <IconArrowRight size={15} style={{ color: "var(--tv-muted)", flexShrink: 0 }} />
                    </a>
                  </li>
                );
              })}
            </>
          ) : visibleError ? (
            <li className="tv-qs-empty" role="status">
              {visibleError}
            </li>
          ) : !visibleLoading && visibleResults.length === 0 ? (
            <li className="tv-qs-empty" role="status">
              No crags, sectors, or routes matched &ldquo;{trimmedQuery}&rdquo;.
            </li>
          ) : (
            <>
              <li className="tv-qs-section-title" role="presentation">
                {visibleLoading && visibleResults.length === 0
                  ? "Searching…"
                  : `Results (${visibleResults.length})`}
              </li>
              {visibleResults.map((item, index) => {
                const href = buildQuickSearchHref(item, appBaseUrl);
                const displayName = getQuickSearchDisplayName(item);
                const subtitle = getQuickSearchSubtitle(item);
                const gradeTier =
                  item.type === "route"
                    ? getQuickSearchGradeTier(item.gradeYds)
                    : null;

                return (
                  <li
                    key={getQuickSearchKey(item)}
                    role="option"
                    aria-selected={activeIndex === index}
                  >
                    <a
                      href={href}
                      data-qs-index={index}
                      className={`tv-qs-item ${activeIndex === index ? "tv-qs-item--active" : ""}`}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={(event) => {
                        if (onNavigate) {
                          event.preventDefault();
                        }
                        navigateTo(href, event);
                      }}
                    >
                      <div className="tv-qs-item__main">
                        <span className={`tv-qs-type tv-qs-type--${item.type}`}>
                          {item.type === "crag"
                            ? "Crag"
                            : item.type === "sector"
                              ? "Sector"
                              : "Route"}
                        </span>
                        <div className="tv-qs-item__text">
                          <div className="tv-qs-item__title-row">
                            <span className="tv-qs-item__name" title={displayName}>
                              {displayName}
                            </span>
                            {item.type === "route" && item.gradeYds && gradeTier && (
                              <span className={`tv-qs-grade tv-qs-grade--${gradeTier}`}>
                                {item.gradeYds}
                              </span>
                            )}
                          </div>
                          {subtitle && <span className="tv-qs-item__sub">{subtitle}</span>}
                        </div>
                      </div>
                      <IconArrowRight size={15} style={{ color: "var(--tv-muted)", flexShrink: 0 }} />
                    </a>
                  </li>
                );
              })}
            </>
          )}
        </ul>

        <div className="tv-qs-footer">
          <div className="tv-qs-hints">
            <span>↑↓ navigate</span>
            <span>↵ open</span>
            <span>esc close</span>
          </div>
          <span>Type 2+ characters to search</span>
        </div>
      </div>
    </div>
  );
}
