import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useFetcher } from "react-router";
import type { ClimbStyleKey, GradeTier } from "~/lib/grades";
import { isThemePreference, type ThemePreference } from "~/lib/uiFlags";

interface ThemeContextValue {
  theme: ThemePreference;
  resolvedTheme: "light" | "dark";
  setTheme: (next: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function resolveSystemTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyDarkClass(isDark: boolean) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", isDark);
}

export function ThemeProvider({
  initialTheme,
  children,
}: React.PropsWithChildren<{ initialTheme: ThemePreference }>) {
  const [systemTheme, setSystemTheme] = useState<"light" | "dark">(() => resolveSystemTheme());
  const fetcher = useFetcher();

  const pendingRaw = fetcher.formData?.get("theme")?.toString();
  const theme: ThemePreference =
    pendingRaw && isThemePreference(pendingRaw) ? pendingRaw : initialTheme;

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => setSystemTheme(media.matches ? "dark" : "light");
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  const resolvedTheme: "light" | "dark" = theme === "system" ? systemTheme : theme;

  useEffect(() => {
    applyDarkClass(resolvedTheme === "dark");
  }, [resolvedTheme]);

  const setTheme = useCallback(
    (next: ThemePreference) => {
      applyDarkClass(next === "system" ? resolveSystemTheme() === "dark" : next === "dark");

      const formData = new FormData();
      formData.append("theme", next);
      fetcher.submit(formData, { method: "post", action: "/action/ui-preference" });
    },
    [fetcher]
  );

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}

export const GRADE_TIER_STYLES: Record<
  GradeTier,
  { rail: string; pill: string; label: string }
> = {
  easy: {
    rail: "bg-[var(--grade-easy)]",
    pill: "bg-[var(--grade-easy-bg)] text-[var(--grade-easy-fg)] border-[var(--grade-easy)]/25",
    label: "5.0–5.10d",
  },
  moderate: {
    rail: "bg-[var(--grade-moderate)]",
    pill: "bg-[var(--grade-moderate-bg)] text-[var(--grade-moderate-fg)] border-[var(--grade-moderate)]/25",
    label: "5.11a–5.11d",
  },
  hard: {
    rail: "bg-[var(--grade-hard)]",
    pill: "bg-[var(--grade-hard-bg)] text-[var(--grade-hard-fg)] border-[var(--grade-hard)]/25",
    label: "5.12a–5.12d",
  },
  elite: {
    rail: "bg-[var(--grade-elite)]",
    pill: "bg-[var(--grade-elite-bg)] text-[var(--grade-elite-fg)] border-[var(--grade-elite)]/25",
    label: "5.13a+",
  },
  unknown: {
    rail: "bg-[var(--grade-unknown)]",
    pill: "bg-[var(--grade-unknown-bg)] text-[var(--grade-unknown-fg)] border-[var(--grade-unknown)]/25",
    label: "Other / Unrated",
  },
};

export const CLIMB_STYLE_BADGE_STYLES: Record<ClimbStyleKey, string> = {
  sport: "bg-secondary text-secondary-foreground border-border",
  trad: "bg-amber-100/80 text-amber-950 border-amber-300/60 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-700/40",
  boulder: "bg-[var(--brand-lime-subtle)] text-foreground border-primary/25",
  "ice-mixed": "bg-sky-100/80 text-sky-950 border-sky-300/60 dark:bg-sky-950/50 dark:text-sky-200 dark:border-sky-700/40",
  aid: "bg-stone-200/80 text-stone-900 border-stone-300 dark:bg-stone-800/70 dark:text-stone-200 dark:border-stone-700",
  other: "bg-muted text-muted-foreground border-border",
};
