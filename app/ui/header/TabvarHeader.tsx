import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  IconAlertTriangle,
  IconChevronDown,
  IconMap,
  IconMenu2,
  IconSearch,
  IconX,
} from "@tabler/icons-react";
import {
  DEFAULT_APP_URL,
  DEFAULT_SITE_URL,
  TABVAR_NAV,
  isInternalHref,
  resolveNavHref,
  type NavSectionKey,
  type TabvarNavGroup,
} from "./nav";
import { QuickSearchDialog } from "./QuickSearchDialog";

export interface TabvarHeaderProps {
  /** Base URL for marketing site links. Pass "" when running on tabvar.org. */
  siteBaseUrl?: string;
  /** Base URL for app links. Pass "" when running on app.tabvar.org. */
  appBaseUrl?: string;
  /** Endpoint for quicksearch GET queries (defaults to `${appBaseUrl}/api/search`). */
  searchApiUrl?: string;
  /** Current pathname for highlighting active links. */
  currentPath?: string;
  /** Active top-level nav section (used on tabvar.org). */
  activeSection?: NavSectionKey;
  /** Optional custom navigation handler (e.g. React Router navigate for internal links). */
  onNavigate?: (href: string, event?: React.MouseEvent) => void;
  /** Optional right-side slot for host-specific actions (e.g. ThemeToggle on app.tabvar.org). */
  actionsSlot?: React.ReactNode;
  /** Logo asset paths (defaults to /tabvar-logo.png and /tabvar-logo-light.png). */
  logoLightSrc?: string;
  logoDarkSrc?: string;
  /** Organization tagline shown on the right of the top utility bar. */
  orgTagline?: string;
  /** Navigation groups override (defaults to TABVAR_NAV). */
  navGroups?: TabvarNavGroup[];
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

export function TabvarHeader({
  siteBaseUrl = DEFAULT_SITE_URL,
  appBaseUrl = DEFAULT_APP_URL,
  searchApiUrl,
  currentPath = "",
  activeSection,
  onNavigate,
  actionsSlot,
  logoLightSrc = "/tabvar-logo.png",
  logoDarkSrc = "/tabvar-logo-light.png",
  orgTagline = "The Association of Bow Valley Area Rockclimbers",
  navGroups = TABVAR_NAV,
}: TabvarHeaderProps) {
  const [openGroup, setOpenGroup] = useState<NavSectionKey | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  const urls = { siteBaseUrl, appBaseUrl };
  const resolvedSearchApiUrl =
    searchApiUrl ??
    `${appBaseUrl.replace(/\/+$/, "")}/api/search`;

  const logoHref = resolveNavHref("/", urls);
  const donateHref = resolveNavHref("/donate", urls);
  const toposHref = resolveNavHref("app:/topos", urls);
  const reportHref = resolveNavHref("app:/issues/create", urls);

  const handleLinkClick = useCallback(
    (href: string, event: React.MouseEvent<HTMLAnchorElement>) => {
      setOpenGroup(null);
      setMobileMenuOpen(false);

      if (
        onNavigate &&
        isInternalHref(href) &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.shiftKey &&
        !event.altKey &&
        event.button === 0
      ) {
        event.preventDefault();
        onNavigate(href, event);
      }
    },
    [onNavigate]
  );

  // Close dropdowns on outside click & Escape; wire global Cmd/Ctrl+K and "/" shortcuts.
  useEffect(() => {
    const handleDocumentClick = (event: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setOpenGroup(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpenGroup(null);
        setMobileMenuOpen(false);
        setSearchOpen((prev) => !prev);
        return;
      }

      if (event.key === "/" && !searchOpen && !isEditableTarget(event.target)) {
        event.preventDefault();
        setOpenGroup(null);
        setMobileMenuOpen(false);
        setSearchOpen(true);
        return;
      }

      if (event.key === "Escape") {
        setOpenGroup(null);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleDocumentClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleDocumentClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [searchOpen]);

  return (
    <>
      <div className="tv-appbar">
        <div className="tv-container tv-appbar__inner">
          <nav className="tv-appbar__links" aria-label="TABVAR app">
            <a
              href={toposHref}
              onClick={(event) => handleLinkClick(toposHref, event)}
            >
              <IconMap size={15} stroke={1.8} aria-hidden="true" />
              <span>Topos &amp; crags</span>
            </a>
            <a
              href={reportHref}
              onClick={(event) => handleLinkClick(reportHref, event)}
            >
              <IconAlertTriangle size={15} stroke={1.8} aria-hidden="true" />
              <span>Report a problem</span>
            </a>
          </nav>
          <span className="tv-appbar__org">{orgTagline}</span>
        </div>
      </div>

      <header className="tv-header" ref={headerRef}>
        <div className="tv-container tv-header__inner">
          <a
            href={logoHref}
            className="tv-brand"
            aria-label="TABVAR home"
            onClick={(event) => handleLinkClick(logoHref, event)}
          >
            <img
              src={logoLightSrc}
              alt="TABVAR"
              className="tv-brand__logo tv-brand__logo--light"
            />
            <img
              src={logoDarkSrc}
              alt="TABVAR"
              className="tv-brand__logo tv-brand__logo--dark"
            />
          </a>

          <button
            type="button"
            className="tv-search-trigger"
            onClick={() => {
              setOpenGroup(null);
              setMobileMenuOpen(false);
              setSearchOpen(true);
            }}
            aria-label="Search crags, sectors, and routes"
            aria-keyshortcuts="Meta+K Control+K /"
          >
            <IconSearch size={16} stroke={1.8} aria-hidden="true" />
            <span className="tv-search-trigger__label">Search crags &amp; routes…</span>
            <kbd className="tv-search-trigger__kbd">⌘K</kbd>
          </button>

          <nav className="tv-nav" aria-label="Main">
            <ul className="tv-nav__list">
              {navGroups.map((group) => {
                const isOpen = openGroup === group.key;
                return (
                  <li
                    key={group.key}
                    className={`tv-nav__item ${isOpen ? "tv-nav__item--open" : ""}`}
                    onBlur={(event) => {
                      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                        setOpenGroup((prev) => (prev === group.key ? null : prev));
                      }
                    }}
                  >
                    <button
                      type="button"
                      className="tv-nav__toggle"
                      aria-expanded={isOpen}
                      aria-controls={`tv-nav-${group.key}`}
                      data-current={activeSection === group.key ? "true" : undefined}
                      onClick={() =>
                        setOpenGroup((prev) => (prev === group.key ? null : group.key))
                      }
                    >
                      <span>{group.label}</span>
                      <IconChevronDown
                        size={15}
                        stroke={2}
                        className="tv-nav__chevron"
                        aria-hidden="true"
                      />
                    </button>

                    {isOpen && (
                      <div className="tv-nav__panel" id={`tv-nav-${group.key}`}>
                        <ul>
                          {group.items.map((item) => {
                            const href = resolveNavHref(item.href, urls);
                            const isCurrent =
                              currentPath !== "" &&
                              (href === currentPath ||
                                (item.app && item.href.slice(4) === currentPath));
                            return (
                              <li key={item.href}>
                                <a
                                  href={href}
                                  aria-current={isCurrent ? "page" : undefined}
                                  onClick={(event) => handleLinkClick(href, event)}
                                >
                                  <span className="tv-nav__label">{item.label}</span>
                                  {item.description && (
                                    <span className="tv-nav__desc">{item.description}</span>
                                  )}
                                </a>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="tv-header__right">
            <a
              href={donateHref}
              className="tv-donate tv-donate--header"
              onClick={(event) => handleLinkClick(donateHref, event)}
            >
              Donate
            </a>

            {actionsSlot && <div className="tv-actions-slot">{actionsSlot}</div>}

            <button
              type="button"
              className="tv-menu-toggle"
              aria-expanded={mobileMenuOpen}
              aria-controls="tv-mobile-menu"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              {mobileMenuOpen ? <IconX size={20} /> : <IconMenu2 size={20} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="tv-mobile-menu" id="tv-mobile-menu">
            <div className="tv-container tv-mobile-menu__inner">
              {navGroups.map((group) => (
                <section key={group.key}>
                  <h2>{group.label}</h2>
                  <ul>
                    {group.items.map((item) => {
                      const href = resolveNavHref(item.href, urls);
                      return (
                        <li key={item.href}>
                          <a
                            href={href}
                            onClick={(event) => handleLinkClick(href, event)}
                          >
                            {item.label}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
              <a
                href={donateHref}
                className="tv-donate"
                onClick={(event) => handleLinkClick(donateHref, event)}
              >
                Donate
              </a>
            </div>
          </div>
        )}
      </header>

      <QuickSearchDialog
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        searchApiUrl={resolvedSearchApiUrl}
        appBaseUrl={appBaseUrl}
        onNavigate={onNavigate}
      />
    </>
  );
}
