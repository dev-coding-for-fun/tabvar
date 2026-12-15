import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resolveNavHref } from "./nav";
import {
  buildQuickSearchHref,
  getQuickSearchDisplayName,
  getQuickSearchGradeTier,
  getQuickSearchSubtitle,
} from "./search";
import { TabvarHeader } from "./TabvarHeader";

describe("header nav & search helpers", () => {
  it("resolves marketing and app links cleanly for both host sites", () => {
    const appHost = { siteBaseUrl: "https://tabvar.org", appBaseUrl: "" };
    expect(resolveNavHref("/", appHost)).toBe("https://tabvar.org/");
    expect(resolveNavHref("/donate", appHost)).toBe("https://tabvar.org/donate");
    expect(resolveNavHref("app:/topos", appHost)).toBe("/topos");

    const marketingHost = { siteBaseUrl: "", appBaseUrl: "https://app.tabvar.org" };
    expect(resolveNavHref("/", marketingHost)).toBe("/");
    expect(resolveNavHref("/donate", marketingHost)).toBe("/donate");
    expect(resolveNavHref("app:/topos", marketingHost)).toBe("https://app.tabvar.org/topos");
  });

  it("builds deep links and labels for crags, sectors, and routes", () => {
    expect(
      buildQuickSearchHref(
        { type: "route", cragId: 1, cragSlug: "grassi-lakes", sectorId: 5, routeId: 42, routeName: "Golf" },
        ""
      )
    ).toBe("/topos/grassi-lakes#route-42");

    expect(
      buildQuickSearchHref(
        { type: "sector", cragId: 1, cragSlug: "grassi-lakes", sectorId: 5, sectorName: "Golf Wall" },
        "https://app.tabvar.org"
      )
    ).toBe("https://app.tabvar.org/topos/grassi-lakes#sector-5");

    expect(
      buildQuickSearchHref({ type: "crag", cragId: 9, cragName: "Echo Canyon" }, "")
    ).toBe("/topos/9");

    expect(
      getQuickSearchDisplayName({ type: "route", cragId: 1, routeName: "Kangaroo Corner" })
    ).toBe("Kangaroo Corner");
    expect(
      getQuickSearchSubtitle({
        type: "route",
        cragId: 1,
        sectorName: "Main Wall",
        cragName: "Grassi Lakes",
      })
    ).toBe("Main Wall · Grassi Lakes");
    expect(getQuickSearchGradeTier("5.11c")).toBe("moderate");
    expect(getQuickSearchGradeTier("5.13a")).toBe("elite");
  });
});

describe("TabvarHeader & QuickSearchDialog", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("links the TABVAR logo to tabvar.org and opens nav dropdowns", () => {
    render(
      <TabvarHeader
        siteBaseUrl="https://tabvar.org"
        appBaseUrl=""
        searchApiUrl="/api/search"
      />
    );

    const brandLink = screen.getByRole("link", { name: "TABVAR home" });
    expect(brandLink).toHaveAttribute("href", "https://tabvar.org/");

    const climbersButton = screen.getByRole("button", { name: "Climbers" });
    expect(climbersButton).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(climbersButton);
    expect(climbersButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: /Topos and crags/i })).toHaveAttribute("href", "/topos");
  });

  it("opens QuickSearch, fetches results, and navigates via onNavigate", async () => {
    const onNavigate = vi.fn();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        {
          type: "route",
          cragId: 1,
          cragSlug: "cougar-canyon",
          cragName: "Cougar Canyon",
          sectorId: 11,
          sectorName: "Cougar Sector",
          routeId: 101,
          routeName: "Cougar Bait",
          gradeYds: "5.10a",
        },
      ],
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <TabvarHeader
        siteBaseUrl="https://tabvar.org"
        appBaseUrl=""
        searchApiUrl="/api/search"
        onNavigate={onNavigate}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Search crags, sectors, and routes" }));
    const input = screen.getByRole("searchbox", { name: "Search crags, sectors, or routes" });
    fireEvent.change(input, { target: { value: "cougar" } });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/search?query=cougar&searchMode=allObjects&limit=12",
        expect.objectContaining({ method: "GET" })
      );
    });

    const resultLink = await screen.findByRole("link", { name: /Cougar Bait/i });
    expect(resultLink).toHaveAttribute("href", "/topos/cougar-canyon#route-101");

    fireEvent.click(resultLink);
    expect(onNavigate).toHaveBeenCalledWith("/topos/cougar-canyon#route-101", expect.anything());
  });
});
