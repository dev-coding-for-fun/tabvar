// @vitest-environment node

import { describe, expect, it } from "vitest";
import {
  createContext,
  createFormRequest,
  createRouteArgs,
  getStatus,
  readJson,
} from "~/test/helpers";
import { action } from "./action.ui-preference";

describe("action.ui-preference", () => {
  it("persists valid UI and theme preferences via Set-Cookie headers", async () => {
    const response = await action(
      createRouteArgs({
        request: createFormRequest("https://example.com/action/ui-preference", {
          preference: "v2",
          theme: "dark",
        }),
        context: createContext({ ENVIRONMENT: "dev" }),
        params: {},
      })
    );

    expect(getStatus(response)).toBe(200);
    expect(await readJson(response)).toEqual({ ok: true, preference: "v2", theme: "dark" });

    const headers =
      response && typeof response === "object" && "init" in response && response.init?.headers
        ? new Headers(response.init.headers)
        : new Headers();
    const cookies = headers.getSetCookie?.() ?? [headers.get("Set-Cookie") ?? ""];
    expect(cookies.join("; ")).toContain("tabvar_ui=v2");
    expect(cookies.join("; ")).toContain("tabvar_theme=dark");
  });

  it("rejects invalid preference or theme values", async () => {
    const badPref = await action(
      createRouteArgs({
        request: createFormRequest("https://example.com/action/ui-preference", {
          preference: "invalid",
        }),
        context: createContext(),
        params: {},
      })
    );
    expect(getStatus(badPref)).toBe(400);

    const badTheme = await action(
      createRouteArgs({
        request: createFormRequest("https://example.com/action/ui-preference", {
          theme: "solarized",
        }),
        context: createContext(),
        params: {},
      })
    );
    expect(getStatus(badTheme)).toBe(400);
  });

  it("rejects empty payloads", async () => {
    const response = await action(
      createRouteArgs({
        request: createFormRequest("https://example.com/action/ui-preference", {}),
        context: createContext(),
        params: {},
      })
    );
    expect(getStatus(response)).toBe(400);
  });
});
