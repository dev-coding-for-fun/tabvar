import { type ActionFunctionArgs, data } from "react-router";
import { isThemePreference, isUiPreference } from "~/lib/uiFlags";
import {
  serializeThemePreferenceCookie,
  serializeUiPreferenceCookie,
} from "~/lib/uiFlags.server";

export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return data({ error: "Method not allowed" }, { status: 405 });
  }

  const formData = await request.formData();
  const rawPreference = formData.get("preference")?.toString();
  const rawTheme = formData.get("theme")?.toString();

  const headers = new Headers();
  const updated: { preference?: string; theme?: string } = {};

  if (rawPreference !== undefined) {
    if (!isUiPreference(rawPreference)) {
      return data({ error: "Invalid UI preference" }, { status: 400 });
    }
    headers.append(
      "Set-Cookie",
      serializeUiPreferenceCookie(rawPreference, context.cloudflare.env)
    );
    updated.preference = rawPreference;
  }

  if (rawTheme !== undefined) {
    if (!isThemePreference(rawTheme)) {
      return data({ error: "Invalid theme preference" }, { status: 400 });
    }
    headers.append(
      "Set-Cookie",
      serializeThemePreferenceCookie(rawTheme, context.cloudflare.env)
    );
    updated.theme = rawTheme;
  }

  if (!updated.preference && !updated.theme) {
    return data({ error: "No preference provided" }, { status: 400 });
  }

  return data({ ok: true, ...updated }, { headers });
}
