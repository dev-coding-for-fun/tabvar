export const UI_SURFACES = ["topos", "issues", "account", "admin"] as const;
export type UiSurface = (typeof UI_SURFACES)[number];

export const SURFACE_MODES = ["off", "dev", "admin", "optin", "on"] as const;
export type SurfaceMode = (typeof SURFACE_MODES)[number];

export const UI_PREFERENCES = ["auto", "v2", "legacy"] as const;
export type UiPreference = (typeof UI_PREFERENCES)[number];

export const THEME_PREFERENCES = ["system", "light", "dark"] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];

export interface ResolvedUiState {
  surfaces: Record<UiSurface, boolean>;
  modes: Record<UiSurface, SurfaceMode>;
  canToggle: Record<UiSurface, boolean>;
  preference: UiPreference;
  theme: ThemePreference;
}

export interface UiRouteHandle {
  uiSurface?: UiSurface;
  uiMode?: "v2" | "legacy";
}

export function isUiSurface(value: string): value is UiSurface {
  return (UI_SURFACES as readonly string[]).includes(value);
}

export function isSurfaceMode(value: string): value is SurfaceMode {
  return (SURFACE_MODES as readonly string[]).includes(value);
}

export function isUiPreference(value: string): value is UiPreference {
  return (UI_PREFERENCES as readonly string[]).includes(value);
}

export function isThemePreference(value: string): value is ThemePreference {
  return (THEME_PREFERENCES as readonly string[]).includes(value);
}
