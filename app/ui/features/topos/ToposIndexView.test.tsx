import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DisclaimerAcknowledgementProvider } from "~/contexts/DisclaimerContext";
import { MapboxProvider } from "~/contexts/MapboxContext";
import type {
  CragDirectoryItem,
  DatedRouteDirectoryItem,
} from "~/lib/cragIndex.server";
import * as mapboxglNamespace from "mapbox-gl";
import { ToposIndexView } from "./ToposIndexView";

vi.mock("mapbox-gl", () => ({
  default: {
    Map: vi.fn(() => ({
      addControl: vi.fn(),
      on: vi.fn(),
      remove: vi.fn(),
      resize: vi.fn(),
      getBounds: vi.fn(() => null),
      easeTo: vi.fn(),
    })),
    NavigationControl: vi.fn(),
    FullscreenControl: vi.fn(),
    Marker: vi.fn(() => ({
      setLngLat: vi.fn().mockReturnThis(),
      addTo: vi.fn().mockReturnThis(),
      getElement: vi.fn(() => document.createElement("div")),
      remove: vi.fn(),
    })),
  },
}));

vi.mock("~/lib/hooks/useUser", () => ({
  useUser: () => null,
}));

const SAMPLE_CRAGS: CragDirectoryItem[] = [
  {
    id: 1,
    name: "Tunnel Mountain",
    slug: "tunnel-mountain",
    latitude: 51.178,
    longitude: -115.55,
    sectorCount: 2,
    routeCount: 12,
    multiPitchCount: 3,
    topoCount: 2,
    pdfCount: 1,
    imageCount: 1,
    gpxCount: 0,
    drawnTopoCount: 0,
    cragAttachments: [
      {
        id: 200,
        name: "Tunnel_Mountain_Supplement.pdf",
        type: "application/pdf",
        url: "https://files.tabvar.org/tunnel.pdf",
      },
    ],
    styles: ["Sport", "Multi-pitch"],
    gradeCounts: { easy: 6, moderate: 4, hard: 2, elite: 0, unknown: 0 },
    routeYears: [
      { year: 2025, count: 1 },
      { year: 2024, count: 2 },
    ],
    newestRouteYear: 2025,
    statsPublicIssueCount: 1,
    statsIssueFlagged: true,
  },
  {
    id: 2,
    name: "Grassi Lakes",
    slug: "grassi-lakes",
    latitude: 51.076,
    longitude: -115.405,
    sectorCount: 4,
    routeCount: 40,
    multiPitchCount: 0,
    topoCount: 1,
    pdfCount: 1,
    imageCount: 0,
    gpxCount: 0,
    drawnTopoCount: 0,
    cragAttachments: [],
    styles: ["Sport"],
    gradeCounts: { easy: 25, moderate: 10, hard: 5, elite: 0, unknown: 0 },
    routeYears: [],
    newestRouteYear: null,
    statsPublicIssueCount: 0,
    statsIssueFlagged: false,
  },
  {
    id: 3,
    name: "No Topo Crag",
    slug: "no-topo-crag",
    latitude: 51.1,
    longitude: -115.3,
    sectorCount: 1,
    routeCount: 5,
    multiPitchCount: 0,
    topoCount: 0,
    pdfCount: 0,
    imageCount: 0,
    gpxCount: 0,
    drawnTopoCount: 0,
    cragAttachments: [],
    styles: ["Trad"],
    gradeCounts: { easy: 5, moderate: 0, hard: 0, elite: 0, unknown: 0 },
    routeYears: [],
    newestRouteYear: null,
    statsPublicIssueCount: 0,
    statsIssueFlagged: false,
  },
];

const SAMPLE_DATED_ROUTES: DatedRouteDirectoryItem[] = [
  {
    id: 101,
    name: "Running On Empty",
    gradeYds: "5.11c",
    climbStyle: "Sport",
    boltCount: 12,
    pitchCount: 1,
    routeLength: 30,
    year: 2025,
    sectorId: 10,
    sectorName: "Main Face",
    cragId: 1,
    cragName: "Tunnel Mountain",
    cragSlug: "tunnel-mountain",
    hasTopo: true,
  },
  {
    id: 100,
    name: "Forever Yonge",
    gradeYds: "5.10d",
    climbStyle: "Sport",
    boltCount: 14,
    pitchCount: 7,
    routeLength: 210,
    year: 2024,
    sectorId: 10,
    sectorName: "Main Face",
    cragId: 1,
    cragName: "Tunnel Mountain",
    cragSlug: "tunnel-mountain",
    hasTopo: true,
  },
];

function renderToposIndex(
  initialEntry = "/topos",
  mapbox: { accessToken?: string; styleUrl?: string } = {}
) {
  const Routes = createRoutesStub([
    {
      path: "/topos",
      Component: () => (
        <ToposIndexView
          crags={SAMPLE_CRAGS}
          datedRoutes={SAMPLE_DATED_ROUTES}
          availableYears={[2025, 2024]}
        />
      ),
    },
  ]);

  return render(
    <MapboxProvider accessToken={mapbox.accessToken} styleUrl={mapbox.styleUrl}>
      <DisclaimerAcknowledgementProvider>
        <Routes initialEntries={[initialEntry]} />
      </DisclaimerAcknowledgementProvider>
    </MapboxProvider>
  );
}

describe("ToposIndexView", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("shows all crags by default and filters cleanly with New since and Has topos", () => {
    renderToposIndex();

    expect(screen.getByRole("link", { name: "Tunnel Mountain" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Grassi Lakes" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "No Topo Crag" })).toBeInTheDocument();

    // Filter to "Has topos"
    fireEvent.click(screen.getByRole("button", { name: /Has topos/i }));
    expect(screen.queryByRole("link", { name: "No Topo Crag" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Grassi Lakes" })).toBeInTheDocument();

    // Filter by "New since 2024+"
    fireEvent.change(screen.getByLabelText("New since"), {
      target: { value: "2024" },
    });
    expect(screen.getByRole("link", { name: "Tunnel Mountain" })).toHaveAttribute(
      "href",
      "/topos/tunnel-mountain?since=2024"
    );
    expect(screen.queryByRole("link", { name: "Grassi Lakes" })).not.toBeInTheDocument();
    expect(screen.getByText(/undated or older topos/i)).toBeInTheDocument();
  });

  it("switches to the By Year tab and groups dated routes by year", () => {
    renderToposIndex();

    fireEvent.click(screen.getByRole("tab", { name: /By Year/i }));

    expect(screen.getByRole("heading", { level: 2, name: "2025" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "2024" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Running On Empty/i })).toHaveAttribute(
      "href",
      "/topos/tunnel-mountain#route-101"
    );
  });

  it("gates quick crag-level topo downloads behind the safety disclaimer", async () => {
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    renderToposIndex();

    fireEvent.click(screen.getByRole("button", { name: /Topo PDF/i }));

    // Disclaimer dialog blocks immediate download for unacknowledged guest
    expect(screen.getByText("Important Safety Notice")).toBeInTheDocument();
    expect(clickSpy).not.toHaveBeenCalled();

    const confirmBtn = screen.getByRole("button", {
      name: "Acknowledge & Download",
    });
    expect(confirmBtn).toBeDisabled();

    fireEvent.click(
      screen.getByLabelText("I have read and understand this safety notice.")
    );
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(clickSpy).toHaveBeenCalledTimes(1);
    });
    clickSpy.mockRestore();
  });

  it("degrades gracefully when WebGL fails to initialize the map", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(mapboxglNamespace.default.Map).mockImplementationOnce(() => {
      throw new Error("Failed to initialize WebGL");
    });

    renderToposIndex("/topos", {
      accessToken: "pk.test",
      styleUrl: "mapbox://styles/mapbox/outdoors-v12",
    });

    expect(screen.getByText("Interactive map unavailable")).toBeInTheDocument();
    expect(screen.getByText(/Failed to initialize WebGL/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tunnel Mountain" })).toBeInTheDocument();

    errorSpy.mockRestore();
  });
});
