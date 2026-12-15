import React, { useCallback, useRef } from "react";
import { useFetcher, useLocation, useNavigate } from "react-router";
import {
  Box,
  Burger,
  DEFAULT_THEME,
  Drawer,
  MantineProvider,
  NavLink,
  Stack,
  createTheme,
  rem,
} from "@mantine/core";
import { useDisclosure, useMediaQuery } from "@mantine/hooks";
import { Notifications } from "@mantine/notifications";
import { EditorMenu } from "~/components/EditorMenu";
import GlobalBanner from "~/components/GlobalBanner";
import RouteSearchBox from "~/components/routeSearchBox";
import type { ResolvedUiState, UiSurface } from "~/lib/uiFlags";

const theme = createTheme({
  primaryColor: "blue",
  colors: {
    "route-color": DEFAULT_THEME.colors.blue,
    "sector-color": DEFAULT_THEME.colors.grape,
    "crag-color": DEFAULT_THEME.colors.violet,
    "status-in-moderation": DEFAULT_THEME.colors.pink,
    "status-reported": DEFAULT_THEME.colors.indigo,
    "status-viewed": DEFAULT_THEME.colors.indigo,
    "status-completed": DEFAULT_THEME.colors.green,
    "status-archived": DEFAULT_THEME.colors.red,
  },
  fontFamily: "'Lato', sans-serif",
  headings: {
    fontFamily: "'Lato', sans-serif",
    sizes: {
      h3: { fontSize: "var(--mantine-font-size-md)" },
    },
  },
});

interface LegacyAppShellProps {
  ui?: ResolvedUiState;
  activeSurface?: UiSurface;
  children: React.ReactNode;
}

export function LegacyAppShell({ ui, activeSurface, children }: LegacyAppShellProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const uiSwitcherFetcher = useFetcher();
  const canSwitchToV2 = activeSurface ? Boolean(ui?.canToggle[activeSurface]) : false;
  const searchBoxRef = useRef<{ reset: () => void }>(null);
  const [drawerOpened, { toggle: toggleDrawer, close: closeDrawer }] = useDisclosure(false);
  const isMobile = useMediaQuery("(max-width: 1100px)", true, { getInitialValueInEffect: false });
  const isToposRoute =
    location.pathname === "/topos" || location.pathname.startsWith("/topos/");

  const handleSearchSelect = useCallback(
    (selected: { value: string | null; boltCount: number | null }) => {
      if (selected.value) {
        const parts = selected.value.split(":");
        const type = parts[0];
        const id = parts[1];
        const cragPath = parts[2];

        if (type === "route") {
          navigate(`/topos/${cragPath}#route-${id}`);
        } else if (type === "sector") {
          navigate(`/topos/${cragPath}#sector-${id}`);
        } else if (type === "crag") {
          navigate(`/topos/${cragPath}`);
        }

        searchBoxRef.current?.reset();
      }
    },
    [navigate]
  );

  const handleDrawerNavigate = (path: string) => {
    closeDrawer();
    navigate(path);
  };

  const handleDrawerExternalLink = (url: string) => {
    closeDrawer();
    window.location.href = url;
  };

  return (
    <MantineProvider theme={theme} defaultColorScheme="light">
      <Notifications position="top-center" />
      <Box
        className="legacy-shell"
        style={{ display: "flex", flexDirection: "column", flexGrow: 1 }}
      >
        <header>
          <Drawer
            opened={drawerOpened}
            onClose={closeDrawer}
            title="Navigation"
            padding="md"
            size="md"
          >
            <Stack>
              <NavLink
                label="Home"
                onClick={() => handleDrawerExternalLink("https://www.tabvar.org/home")}
              />
              <NavLink
                label="Donate"
                onClick={() => handleDrawerExternalLink("https://www.tabvar.org/donatenew")}
              />
              <NavLink label="Routebuilders Section" defaultOpened>
                <NavLink
                  label="Submission and Funding"
                  onClick={() =>
                    handleDrawerExternalLink(
                      "https://www.tabvar.org/routebuilders/submission-and-funding"
                    )
                  }
                />
                <NavLink
                  label="Bulk Hardware Orders"
                  onClick={() =>
                    handleDrawerExternalLink(
                      "https://www.tabvar.org/routebuilders/bulk-hardware-orders"
                    )
                  }
                />
              </NavLink>
              <NavLink
                label="Supporters"
                onClick={() => handleDrawerExternalLink("https://www.tabvar.org/supporters")}
              />
              <NavLink label="About" defaultOpened>
                <NavLink
                  label="News"
                  onClick={() => handleDrawerExternalLink("https://www.tabvar.org/about/news")}
                />
                <NavLink
                  label="Annual Reports"
                  onClick={() =>
                    handleDrawerExternalLink("https://www.tabvar.org/about/annualreports")
                  }
                />
              </NavLink>
              <NavLink label="Issues" onClick={() => handleDrawerNavigate("/issues")} />
              <NavLink label="Topos" onClick={() => handleDrawerNavigate("/topos")} />
            </Stack>
          </Drawer>

          <div
            className="header-container"
            style={{ display: "flex", alignItems: "center", gap: "1rem" }}
          >
            {isMobile ? (
              <Burger
                opened={drawerOpened}
                onClick={toggleDrawer}
                aria-label="Toggle navigation"
                size="sm"
              />
            ) : (
              <div style={{ width: rem(28), height: rem(28) }} />
            )}

            <a href="https://www.tabvar.org/home" aria-hidden="false">
              <img src="../tabvar.png" alt="TABVAR" className="logo" />
            </a>

            <div style={{ flex: "1", maxWidth: "600px", margin: "0 auto" }}>
              <RouteSearchBox
                ref={searchBoxRef}
                label=""
                name="globalSearch"
                onChange={handleSearchSelect}
                value={null}
                searchMode="allObjects"
              />
            </div>

            {!isMobile && (
              <nav className="main-navigation" role="navigation">
                <ul className="nav-list">
                  <li className="nav-item">
                    <a href="https://www.tabvar.org/donatenew" className="nav-link">
                      Donate
                    </a>
                  </li>
                  <li className="nav-item has-submenu">
                    <a
                      href="https://www.tabvar.org/routebuilders"
                      className="nav-link"
                      aria-expanded="false"
                      aria-haspopup="true"
                    >
                      Routebuilders Section
                    </a>
                    <svg viewBox="0 0 24 24" stroke="currentColor" focusable="false">
                      <g transform="translate(9.7,12) rotate(45)">
                        <path d="M-4.2 0 L4.2 0" strokeWidth="2" />
                      </g>
                      <g transform="translate(14.3,12) rotate(-45)">
                        <path className="MrYMx" d="M-4.2 0 L4.2 0" strokeWidth="2" />
                      </g>
                    </svg>
                    <div className="submenu">
                      <ul className="submenu-list">
                        <li className="submenu-item">
                          <a
                            href="https://www.tabvar.org/routebuilders/submission-and-funding"
                            className="submenu-link"
                          >
                            Submission and Funding
                          </a>
                        </li>
                        <li className="submenu-item">
                          <a
                            href="https://www.tabvar.org/routebuilders/bulk-hardware-orders"
                            className="submenu-link"
                          >
                            Bulk Hardware Orders
                          </a>
                        </li>
                      </ul>
                    </div>
                  </li>
                  <li className="nav-item">
                    <a href="https://www.tabvar.org/supporters" className="nav-link">
                      Supporters
                    </a>
                  </li>
                  <li className="nav-item has-submenu">
                    <a
                      href="https://www.tabvar.org/about"
                      className="nav-link"
                      aria-expanded="false"
                      aria-haspopup="true"
                    >
                      About
                    </a>
                    <svg viewBox="0 0 24 24" stroke="currentColor" focusable="false">
                      <g transform="translate(9.7,12) rotate(45)">
                        <path d="M-4.2 0 L4.2 0" strokeWidth="2" />
                      </g>
                      <g transform="translate(14.3,12) rotate(-45)">
                        <path className="MrYMx" d="M-4.2 0 L4.2 0" strokeWidth="2" />
                      </g>
                    </svg>
                    <div className="submenu">
                      <ul className="submenu-list">
                        <li className="submenu-item">
                          <a
                            href="https://www.tabvar.org/about/news"
                            className="submenu-link"
                          >
                            News
                          </a>
                        </li>
                        <li className="submenu-item">
                          <a
                            href="https://www.tabvar.org/about/annualreports"
                            className="submenu-link"
                          >
                            Annual Reports
                          </a>
                        </li>
                      </ul>
                    </div>
                  </li>
                  <li className="nav-item">
                    <a href="/issues" className="nav-link">
                      Issues
                    </a>
                  </li>
                  <li className="nav-item">
                    <a href="/topos" className="nav-link">
                      Topos
                    </a>
                  </li>
                </ul>
              </nav>
            )}
          </div>
        </header>
        {isToposRoute && <GlobalBanner />}
        <Box style={{ flexGrow: 1 }}>
          <EditorMenu />
          {children}
        </Box>

        <footer
          style={{
            textAlign: "center",
            marginTop: "auto",
            padding: "1rem 0",
            borderTop: "1px solid var(--mantine-color-gray-3)",
            fontSize: "var(--mantine-font-size-sm)",
          }}
        >
          <a
            href="https://github.com/dev-coding-for-fun/tabvar/issues"
            target="_blank"
            rel="noopener noreferrer"
            style={{ marginRight: "0.5rem" }}
          >
            report a bug
          </a>
          |
          <a
            href="https://github.com/dev-coding-for-fun/tabvar/discussions/categories/ideas"
            target="_blank"
            rel="noopener noreferrer"
            style={{ marginLeft: "0.5rem" }}
          >
            suggest a feature
          </a>
          {canSwitchToV2 && (
            <>
              <span style={{ margin: "0 0.5rem" }}>|</span>
              <button
                type="button"
                onClick={() => {
                  const formData = new FormData();
                  formData.append("preference", "v2");
                  uiSwitcherFetcher.submit(formData, {
                    method: "post",
                    action: "/action/ui-preference",
                  });
                }}
                style={{
                  background: "none",
                  border: 0,
                  padding: 0,
                  color: "var(--mantine-color-blue-6)",
                  cursor: "pointer",
                  textDecoration: "underline",
                  font: "inherit",
                }}
              >
                Try New UI
              </button>
            </>
          )}
        </footer>
      </Box>
    </MantineProvider>
  );
}
