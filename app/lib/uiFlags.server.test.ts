// @vitest-environment node

import { describe, expect, it } from "vitest";
import { createGetRequest, createUser } from "~/test/helpers";
import {
  parseSurfaceOverrides,
  resolveUiState,
  serializeThemePreferenceCookie,
  serializeUiPreferenceCookie,
} from "./uiFlags.server";

function requestWithCookie(cookie?: string) {
  return new Request("https://example.com/topos", {
    method: "GET",
    headers: cookie ? { Cookie: cookie } : undefined,
  });
}

describe("parseSurfaceOverrides", () => {
  it("parses valid surface:mode pairs and ignores invalid entries", () => {
    expect(parseSurfaceOverrides("topos:admin, issues:on, bad:on, admin:bogus, ")).toEqual({
      topos: "admin",
      issues: "on",
    });
  });

  it("handles empty or nullish input", () => {
    expect(parseSurfaceOverrides("")).toEqual({});
    expect(parseSurfaceOverrides(undefined)).toEqual({});
  });
});

describe("resolveUiState", () => {
  it("evaluates surface rollout modes by environment and user role", () => {
    const defaults = { topos: "dev", issues: "admin", account: "on", admin: "off" } as const;

    const prodGuest = resolveUiState({
      request: createGetRequest("https://example.com/topos"),
      user: null,
      env: { ENVIRONMENT: "production" },
      defaults: { ...defaults },
    });
    expect(prodGuest.surfaces).toEqual({
      topos: false,
      issues: false,
      account: true,
      admin: false,
    });
    expect(prodGuest.canToggle).toEqual({
      topos: false,
      issues: false,
      account: true,
      admin: false,
    });

    const prodAdmin = resolveUiState({
      request: createGetRequest("https://example.com/topos"),
      user: createUser({ role: "admin" }),
      env: { ENVIRONMENT: "production" },
      defaults: { ...defaults },
    });
    expect(prodAdmin.surfaces).toEqual({
      topos: false,
      issues: true,
      account: true,
      admin: false,
    });
    expect(prodAdmin.canToggle.topos).toBe(true);
    expect(prodAdmin.canToggle.admin).toBe(true);

    const prodSuper = resolveUiState({
      request: createGetRequest("https://example.com/topos"),
      user: createUser({ role: "super" }),
      env: { ENVIRONMENT: "production" },
      defaults: { ...defaults },
    });
    expect(prodSuper.surfaces).toEqual({
      topos: false,
      issues: false,
      account: true,
      admin: false,
    });
    expect(prodSuper.canToggle).toEqual({
      topos: false,
      issues: false,
      account: true,
      admin: false,
    });

    const devGuest = resolveUiState({
      request: createGetRequest("https://example.com/topos"),
      user: null,
      env: { ENVIRONMENT: "dev" },
      defaults: { ...defaults },
    });
    expect(devGuest.surfaces).toEqual({
      topos: true,
      issues: true,
      account: true,
      admin: false,
    });
  });

  it("applies UI_V2_SURFACES env overrides and cookie preferences safely", () => {
    const optedInGuest = resolveUiState({
      request: requestWithCookie("tabvar_ui=v2; tabvar_theme=dark"),
      user: null,
      env: { ENVIRONMENT: "production", UI_V2_SURFACES: "topos:optin,issues:off" },
    });

    expect(optedInGuest.surfaces.topos).toBe(true);
    expect(optedInGuest.surfaces.issues).toBe(false);
    expect(optedInGuest.theme).toBe("dark");
    expect(optedInGuest.preference).toBe("v2");

    const rollbackProd = resolveUiState({
      request: requestWithCookie("tabvar_ui=legacy"),
      user: null,
      env: { ENVIRONMENT: "production", UI_V2_SURFACES: "topos:on" },
    });
    expect(rollbackProd.surfaces.topos).toBe(false);
  });

  it("falls back to auto/system on invalid cookie values", () => {
    const state = resolveUiState({
      request: requestWithCookie("tabvar_ui=invalid; tabvar_theme=neon"),
      user: null,
      env: { ENVIRONMENT: "production" },
    });
    expect(state.preference).toBe("auto");
    expect(state.theme).toBe("system");
  });
});

describe("cookie serializers", () => {
  it("sets Secure in production and clears cookies for auto/system", () => {
    expect(serializeUiPreferenceCookie("v2", { ENVIRONMENT: "production" })).toContain("Secure");
    expect(serializeUiPreferenceCookie("auto", { ENVIRONMENT: "dev" })).toContain("Max-Age=0");
    expect(serializeThemePreferenceCookie("dark", { ENVIRONMENT: "dev" })).not.toContain("Secure");
    expect(serializeThemePreferenceCookie("system", { ENVIRONMENT: "production" })).toContain("Max-Age=0");
  });
});
