// Canonical TABVAR navigation structure (mirrored from tabvar.org/src/lib/nav.ts).
// Portable: zero framework imports so this module can be extracted directly to @tabvar/header.

export type NavSectionKey = "climbers" | "developers" | "supporters" | "about";

export interface TabvarNavItem {
  label: string;
  /** Paths starting with "app:" resolve against appBaseUrl; others resolve against siteBaseUrl. */
  href: string;
  description?: string;
  app?: boolean;
}

export interface TabvarNavGroup {
  key: NavSectionKey;
  label: string;
  items: TabvarNavItem[];
}

export const DEFAULT_SITE_URL = "https://tabvar.org";
export const DEFAULT_APP_URL = "https://app.tabvar.org";

export const TABVAR_NAV: TabvarNavGroup[] = [
  {
    key: "climbers",
    label: "Climbers",
    items: [
      {
        label: "For climbers",
        href: "/climbers",
        description: "Topos, reporting problems, the Guidemap",
      },
      {
        label: "Topos and crags",
        href: "app:/topos",
        description: "In the TABVAR app",
        app: true,
      },
      {
        label: "Report a problem",
        href: "app:/issues/create",
        description: "In the TABVAR app",
        app: true,
      },
      {
        label: "Golden Crowbar",
        href: "/golden-crowbar",
        description: "Route development award",
      },
    ],
  },
  {
    key: "developers",
    label: "Route developers",
    items: [
      {
        label: "For route developers",
        href: "/developers",
        description: "Overview and current dates",
      },
      {
        label: "Funding & claims",
        href: "/developers/funding",
        description: "What TABVAR pays for and how to claim",
      },
      {
        label: "Bulk hardware order",
        href: "/developers/hardware",
        description: "The yearly group order",
      },
      {
        label: "Issue tracker",
        href: "app:/issues",
        description: "In the TABVAR app",
        app: true,
      },
    ],
  },
  {
    key: "supporters",
    label: "Supporters",
    items: [
      {
        label: "Donate",
        href: "/donate",
        description: "Become a Supporter from $40",
      },
      {
        label: "Sponsors & partners",
        href: "/sponsors",
        description: "Who funds TABVAR",
      },
      {
        label: "Partner with TABVAR",
        href: "/sponsors#partner",
        description: "For businesses",
      },
    ],
  },
  {
    key: "about",
    label: "About",
    items: [
      {
        label: "About TABVAR",
        href: "/about",
        description: "What TABVAR does, history, board",
      },
      {
        label: "Impact & reports",
        href: "/impact",
        description: "Annual reports and figures",
      },
      { label: "News & articles", href: "/news" },
      { label: "Contact", href: "/contact" },
    ],
  },
];

export interface HeaderUrlConfig {
  /** Base URL for marketing site links. Pass "" on tabvar.org to keep relative links. */
  siteBaseUrl: string;
  /** Base URL for app links. Pass "" on app.tabvar.org to keep relative links. */
  appBaseUrl: string;
}

export function resolveNavHref(href: string, urls: HeaderUrlConfig): string {
  if (/^https?:\/\//.test(href)) return href;

  if (href.startsWith("app:")) {
    const path = href.slice(4);
    const base = urls.appBaseUrl.replace(/\/+$/, "");
    return base ? `${base}${path}` : path;
  }

  const base = urls.siteBaseUrl.replace(/\/+$/, "");
  return base ? `${base}${href}` : href;
}

export function isInternalHref(href: string): boolean {
  return href.startsWith("/");
}
