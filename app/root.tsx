import { captureException } from "@sentry/core";
import { useEffect } from "react";
import {
  Links,
  type LoaderFunction,
  Meta,
  type MetaFunction,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLoaderData,
  useMatches,
  useRouteError,
} from "react-router";
import "./styles/layers.css";
import "@mantine/core/styles.layer.css";
import "mantine-datatable/styles.layer.css";
import "@mantine/notifications/styles.layer.css";
import "@mantine/dates/styles.layer.css";
import "@mantine/tiptap/styles.layer.css";
import "./styles/custom.css";
import "./styles/header.css";
import "./ui/styles/ui.css";
import { ColorSchemeScript, mantineHtmlProps } from "@mantine/core";
import { DisclaimerAcknowledgementProvider } from "~/contexts/DisclaimerContext";
import { MapboxProvider } from "~/contexts/MapboxContext";
import { LegacyAppShell } from "~/legacy/LegacyAppShell";
import { getAuthenticator } from "~/lib/auth.server";
import { UserProvider } from "~/lib/hooks/useUser";
import type { User } from "~/lib/models";
import { DEFAULT_SITE_DESCRIPTION } from "~/lib/seo";
import type { ResolvedUiState, UiRouteHandle, UiSurface } from "~/lib/uiFlags";
import { resolveUiState } from "~/lib/uiFlags.server";
import { ThemeProvider } from "~/ui/lib/theme";
import { AppShell } from "~/ui/shell/AppShell";

export const meta: MetaFunction = () => {
  return [
    { title: "TABVAR" },
    { name: "description", content: DEFAULT_SITE_DESCRIPTION },
  ];
};

export const loader: LoaderFunction = async ({ request, context }) => {
  const user = await getAuthenticator(context).isAuthenticated(request);
  const mapboxAccessToken = context.cloudflare.env.MAPBOX_ACCESS_TOKEN;
  const mapboxStyleUrl = context.cloudflare.env.MAPBOX_STYLE_URL;

  if (!mapboxAccessToken || !mapboxStyleUrl) {
    console.warn("Mapbox configuration missing in environment variables.");
  }

  const ui = resolveUiState({
    request,
    user,
    env: context.cloudflare.env,
  });

  return {
    user,
    mapboxAccessToken: mapboxAccessToken || undefined,
    mapboxStyleUrl: mapboxStyleUrl || undefined,
    ui,
  };
};

interface RootLoaderData {
  user: User | null;
  mapboxAccessToken: string | undefined;
  mapboxStyleUrl: string | undefined;
  ui: ResolvedUiState;
}

export const ErrorBoundary = () => {
  const error = useRouteError();

  useEffect(() => {
    captureException(error);
  }, [error]);

  return <div>Something went wrong</div>;
};

// Prevents flash of wrong theme when user preference is "system" before React hydrates.
const SYSTEM_THEME_INIT_SCRIPT = `(function(){try{if(window.matchMedia('(prefers-color-scheme: dark)').matches){document.documentElement.classList.add('dark');}}catch(e){}})();`;

function resolveActiveRouteUi(
  matches: ReturnType<typeof useMatches>,
  ui: ResolvedUiState
): { isV2: boolean; activeSurface?: UiSurface } {
  for (let i = matches.length - 1; i >= 0; i--) {
    const handle = matches[i]?.handle as UiRouteHandle | undefined;
    if (!handle) continue;

    if (handle.uiMode === "v2") {
      return { isV2: true, activeSurface: handle.uiSurface };
    }
    if (handle.uiMode === "legacy") {
      return { isV2: false, activeSurface: handle.uiSurface };
    }
    if (handle.uiSurface) {
      return {
        isV2: ui.surfaces[handle.uiSurface],
        activeSurface: handle.uiSurface,
      };
    }
  }
  return { isV2: false };
}

export default function App() {
  const { user, mapboxAccessToken, mapboxStyleUrl, ui } =
    useLoaderData<RootLoaderData>();
  const matches = useMatches();
  const { isV2, activeSurface } = resolveActiveRouteUi(matches, ui);
  const htmlClassName = ui.theme === "dark" ? "dark" : undefined;

  return (
    <html
      lang="en"
      {...mantineHtmlProps}
      className={htmlClassName}
      suppressHydrationWarning
    >
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=DM+Mono:wght@400;500&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap"
        />
        <ColorSchemeScript />
        {ui.theme === "system" && (
          <script
            dangerouslySetInnerHTML={{ __html: SYSTEM_THEME_INIT_SCRIPT }}
          />
        )}
      </head>
      <body
        data-ui={isV2 ? "v2" : "legacy"}
        style={{
          display: "flex",
          flexDirection: "column",
          minHeight: "100vh",
          margin: 0,
        }}
      >
        <UserProvider user={user}>
          <MapboxProvider
            accessToken={mapboxAccessToken}
            styleUrl={mapboxStyleUrl}
          >
            <DisclaimerAcknowledgementProvider>
              {isV2 ? (
                <ThemeProvider initialTheme={ui.theme}>
                  <AppShell ui={ui} activeSurface={activeSurface}>
                    <Outlet />
                  </AppShell>
                </ThemeProvider>
              ) : (
                <LegacyAppShell ui={ui} activeSurface={activeSurface}>
                  <Outlet />
                </LegacyAppShell>
              )}
            </DisclaimerAcknowledgementProvider>
          </MapboxProvider>
        </UserProvider>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}
