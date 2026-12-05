import { MantineProvider } from "@mantine/core";
import { render, screen } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { describe, expect, it } from "vitest";
import * as GoldenCrowbarIndexModule from "./goldencrowbar._index";
import GoldenCrowbarWinners from "./goldencrowbar._index";

function renderWinnersPage() {
  const Routes = createRoutesStub([
    {
      path: "/goldencrowbar",
      Component: GoldenCrowbarWinners,
      HydrateFallback: () => null,
    },
  ]);

  return render(
    <MantineProvider env="test">
      <Routes initialEntries={["/goldencrowbar"]} />
    </MantineProvider>,
  );
}

describe("/goldencrowbar winners page", () => {
  it("does not expose a voting action", () => {
    expect("action" in GoldenCrowbarIndexModule).toBe(false);
  });

  it("displays the 2026 and 2025 winners and runners-up with topo links", async () => {
    renderWinnersPage();

    expect(await screen.findByRole("heading", { level: 1, name: /Golden Crowbar Winners/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Golden Crowbar 2026" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Golden Crowbar 2025" })).toBeInTheDocument();

    // 2026 Winner & Runner-up
    expect(screen.getByRole("heading", { level: 3, name: "Rhys Beaudry & Joel Freund" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Cloud Break at Bataan" })).toHaveAttribute(
      "href",
      "https://app.tabvar.org/topos/bataan#sector-1248",
    );
    expect(screen.getByRole("heading", { level: 3, name: "Chris Perry" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Forever Yonge" })).toHaveAttribute(
      "href",
      "https://app.tabvar.org/topos/tunnel-mountain#route-3681",
    );
    expect(screen.getByRole("link", { name: "Running On Empty" })).toHaveAttribute(
      "href",
      "https://app.tabvar.org/topos/tunnel-mountain#route-4253",
    );

    // 2025 Winner & Runner-up
    expect(screen.getByRole("heading", { level: 3, name: "Matt Laird & Andrew Slootweg" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Bastion – 5.10c" })).toHaveAttribute(
      "href",
      "https://app.tabvar.org/topos/127#route-3685",
    );
    expect(screen.getByRole("heading", { level: 3, name: "Dan Padeanu" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Birdwatcher's Crag" })).toHaveAttribute(
      "href",
      "https://app.tabvar.org/topos/180",
    );

    // Voting UI is gone
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
    expect(screen.queryByRole("button", { name: /cast my vote/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /sign in to vote/i })).not.toBeInTheDocument();
  });
});
