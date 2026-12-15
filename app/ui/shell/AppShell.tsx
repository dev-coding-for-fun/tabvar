import React, { useCallback } from "react";
import { useLocation, useNavigate } from "react-router";
import type { ResolvedUiState, UiSurface } from "~/lib/uiFlags";
import { TabvarHeader } from "~/ui/header/TabvarHeader";
import { Toaster } from "~/ui/primitives/sonner";
import { TooltipProvider } from "~/ui/primitives/tooltip";
import { AdminNav } from "~/ui/shell/AdminNav";
import { DisclaimerBanner } from "~/ui/shell/DisclaimerBanner";
import { ThemeToggle } from "~/ui/shell/ThemeToggle";
import { UiPreferenceSwitcher } from "~/ui/shell/UiPreferenceSwitcher";

interface AppShellProps {
  ui: ResolvedUiState;
  activeSurface?: UiSurface;
  children: React.ReactNode;
}

export function AppShell({ ui, activeSurface, children }: AppShellProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const showUiSwitcher = activeSurface ? ui.canToggle[activeSurface] : false;
  const isToposRoute =
    location.pathname === "/topos" || location.pathname.startsWith("/topos/");

  const handleNavigate = useCallback(
    (href: string) => {
      if (href.startsWith("/")) {
        navigate(href);
      } else {
        window.location.href = href;
      }
    },
    [navigate]
  );

  return (
    <TooltipProvider>
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <TabvarHeader
          siteBaseUrl="https://tabvar.org"
          appBaseUrl=""
          searchApiUrl="/api/search"
          currentPath={location.pathname}
          onNavigate={handleNavigate}
          actionsSlot={<ThemeToggle />}
        />

        {isToposRoute && <DisclaimerBanner />}

        <main className="relative flex-1">
          <AdminNav />
          {children}
        </main>

        <footer className="mt-auto border-t border-border bg-card/60">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-muted-foreground sm:px-6">
            <div className="flex items-center gap-3">
              <a
                href="https://github.com/dev-coding-for-fun/tabvar/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground underline-offset-4 hover:underline"
              >
                Report a bug
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://github.com/dev-coding-for-fun/tabvar/discussions/categories/ideas"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground underline-offset-4 hover:underline"
              >
                Suggest a feature
              </a>
            </div>
            {showUiSwitcher && <UiPreferenceSwitcher preference={ui.preference} />}
          </div>
        </footer>
      </div>
      <Toaster />
    </TooltipProvider>
  );
}
