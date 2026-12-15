import type { User } from "~/lib/models";
import {
  UI_SURFACES,
  isSurfaceMode,
  isThemePreference,
  isUiPreference,
  isUiSurface,
  type ResolvedUiState,
  type SurfaceMode,
  type ThemePreference,
  type UiPreference,
  type UiSurface,
} from "~/lib/uiFlags";

export const UI_PREFERENCE_COOKIE = "tabvar_ui";
export const THEME_PREFERENCE_COOKIE = "tabvar_theme";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export const DEFAULT_SURFACE_MODES: Record<UiSurface, SurfaceMode> = {
  topos: "off",
  issues: "off",
  account: "off",
  admin: "off",
};

/**
 * Parses a comma-separated override string such as "topos:admin,issues:dev".
 * Unknown surfaces or invalid modes are ignored so a typo never breaks SSR.
 */
export function parseSurfaceOverrides(
  raw?: string | null
): Partial<Record<UiSurface, SurfaceMode>> {
  if (!raw) return {};

  const overrides: Partial<Record<UiSurface, SurfaceMode>> = {};
  for (const entry of raw.split(",")) {
    const trimmed = entry.trim();
    if (!trimmed) continue;

    const [surfaceRaw, modeRaw] = trimmed.split(":").map((part) => part.trim().toLowerCase());
    if (surfaceRaw && modeRaw && isUiSurface(surfaceRaw) && isSurfaceMode(modeRaw)) {
      overrides[surfaceRaw] = modeRaw;
    }
  }
  return overrides;
}

function readCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(";")) {
    const [rawKey, ...rawValue] = part.split("=");
    if (rawKey?.trim() === name) {
      return decodeURIComponent(rawValue.join("=").trim());
    }
  }
  return null;
}

export function readUiPreference(request: Request): UiPreference {
  const value = readCookieValue(request.headers.get("Cookie"), UI_PREFERENCE_COOKIE);
  return value && isUiPreference(value) ? value : "auto";
}

export function readThemePreference(request: Request): ThemePreference {
  const value = readCookieValue(request.headers.get("Cookie"), THEME_PREFERENCE_COOKIE);
  return value && isThemePreference(value) ? value : "system";
}

function serializePlainCookie(
  name: string,
  value: string,
  env: Pick<Env, "ENVIRONMENT">,
  maxAge: number
): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "SameSite=Lax",
    `Max-Age=${maxAge}`,
  ];
  if (env.ENVIRONMENT === "production") {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export function serializeUiPreferenceCookie(
  preference: UiPreference,
  env: Pick<Env, "ENVIRONMENT">
): string {
  if (preference === "auto") {
    return serializePlainCookie(UI_PREFERENCE_COOKIE, "", env, 0);
  }
  return serializePlainCookie(UI_PREFERENCE_COOKIE, preference, env, ONE_YEAR_SECONDS);
}

export function serializeThemePreferenceCookie(
  theme: ThemePreference,
  env: Pick<Env, "ENVIRONMENT">
): string {
  if (theme === "system") {
    return serializePlainCookie(THEME_PREFERENCE_COOKIE, "", env, 0);
  }
  return serializePlainCookie(THEME_PREFERENCE_COOKIE, theme, env, ONE_YEAR_SECONDS);
}

export function resolveUiState(args: {
  request: Request;
  user: User | null;
  env: Pick<Env, "ENVIRONMENT"> & { UI_V2_SURFACES?: string };
  defaults?: Record<UiSurface, SurfaceMode>;
}): ResolvedUiState {
  const { request, user, env, defaults = DEFAULT_SURFACE_MODES } = args;
  const overrides = parseSurfaceOverrides(env.UI_V2_SURFACES);
  const preference = readUiPreference(request);
  const theme = readThemePreference(request);

  const isDev = env.ENVIRONMENT === "dev";
  const isAdmin = user?.role === "admin" || user?.role === "super";

  const modes = {} as Record<UiSurface, SurfaceMode>;
  const canToggle = {} as Record<UiSurface, boolean>;
  const surfaces = {} as Record<UiSurface, boolean>;

  for (const surface of UI_SURFACES) {
    const mode = overrides[surface] ?? defaults[surface];
    modes[surface] = mode;

    const toggleAllowed =
      mode === "optin" || mode === "on" || isDev || isAdmin;
    canToggle[surface] = toggleAllowed;

    if (toggleAllowed && preference === "v2") {
      surfaces[surface] = true;
    } else if (toggleAllowed && preference === "legacy") {
      surfaces[surface] = false;
    } else {
      switch (mode) {
        case "on":
          surfaces[surface] = true;
          break;
        case "admin":
          surfaces[surface] = isDev || isAdmin;
          break;
        case "dev":
          surfaces[surface] = isDev;
          break;
        case "optin":
        case "off":
        default:
          surfaces[surface] = false;
          break;
      }
    }
  }

  return {
    surfaces,
    modes,
    canToggle,
    preference,
    theme,
  };
}
