// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCookieSessionStorage } from "react-router";
import { createContext, createGetRequest, createMockDb, createRouteArgs, createUser } from "~/test/helpers";

const mocks = vi.hoisted(() => ({
  getDB: vi.fn(),
  googleUserProfile: vi.fn(),
}));

vi.mock("~/lib/db", () => ({
  getDB: mocks.getDB,
}));

vi.mock("@coji/remix-auth-google", () => {
  class GoogleStrategy {
    static userProfile = mocks.googleUserProfile;
    name = "google";

    private verify: (args: { tokens: { accessToken: string } }) => Promise<unknown>;

    constructor(
      _options: unknown,
      verify: (args: { tokens: { accessToken: string } }) => Promise<unknown>
    ) {
      this.verify = verify;
    }

    async authenticate() {
      return this.verify({ tokens: { accessToken: "test-access-token" } });
    }
  }

  return { GoogleStrategy };
});

import {
  ADMIN_SESSION_MAX_AGE_SECONDS,
  createUserSession,
  getAuthenticator,
  getSessionUser,
  logout,
  requireUser,
} from "./auth.server";

function setCookieHeaders(response: Response) {
  const headers = response.headers as Headers & { getSetCookie?: () => string[] };
  return headers.getSetCookie?.() ?? [response.headers.get("Set-Cookie") ?? ""];
}

function sessionCookieFrom(response: Response) {
  const setCookie = setCookieHeaders(response).join(", ");
  const match = setCookie.match(/_session=[^;]+/);

  if (!match) {
    throw new Error("Session cookie was not set");
  }

  return match[0];
}

describe("auth.server session helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("creates a session and redirects to the requested path", async () => {
    const response = await createUserSession(
      createGetRequest("https://example.com/login"),
      createContext(),
      createUser({ uid: "user-1" }),
      "/topos"
    );

    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe("/topos");
    expect(setCookieHeaders(response).join(", ")).toContain("_session=");
    expect(setCookieHeaders(response).join(", ")).toContain("redirectTo=;");
  });

  it("passes absolute same-domain redirects through createUserSession", async () => {
    const response = await createUserSession(
      createGetRequest("https://example.com/login"),
      createContext(),
      createUser({ uid: "user-1" }),
      "https://app.tabvar.org/issues"
    );

    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe("https://app.tabvar.org/issues");
  });

  it("falls back to /topos when createUserSession redirect is off-domain", async () => {
    const response = await createUserSession(
      createGetRequest("https://example.com/login"),
      createContext(),
      createUser({ uid: "user-1" }),
      "https://evil.com/phish"
    );

    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe("/topos");
  });

  it("redirects unauthenticated users to login with the current path", async () => {
    try {
      await requireUser(
        createRouteArgs({
          request: createGetRequest("https://example.com/private?x=1"),
          context: createContext(),
          params: {},
        })
      );
      expect.unreachable("requireUser should have redirected");
    } catch (response) {
      expect(response).toBeInstanceOf(Response);
      expect((response as Response).status).toBe(302);
      expect((response as Response).headers.get("Location")).toBe(
        "/login?redirectTo=%2Fprivate%3Fx%3D1"
      );
    }
  });

  it("uses the route url to construct redirectTo", async () => {
    try {
      const args = createRouteArgs({
        request: createGetRequest("https://example.com/issues.data"),
        context: createContext(),
        params: {},
      });
      args.url = new URL("https://example.com/issues?status=open");
      await requireUser(args);
      expect.unreachable("requireUser should have redirected");
    } catch (response) {
      expect(response).toBeInstanceOf(Response);
      expect((response as Response).status).toBe(302);
      expect((response as Response).headers.get("Location")).toBe(
        "/login?redirectTo=%2Fissues%3Fstatus%3Dopen"
      );
    }
  });

  it("returns the session user when a valid cookie is present", async () => {
    const context = createContext();
    const user = createUser({ uid: "user-1", role: "admin" });
    const loginResponse = await createUserSession(
      createGetRequest("https://example.com/login"),
      context,
      user,
      "/"
    );

    const request = new Request("https://example.com/private", {
      headers: { Cookie: sessionCookieFrom(loginResponse) },
    });

    await expect(
      requireUser(
        createRouteArgs({
          request,
          context,
          params: {},
        })
      )
    ).resolves.toMatchObject({
      uid: "user-1",
      role: "admin",
    });
  });

  it("omits email from the serialized session cookie and returned session user", async () => {
    const context = createContext();
    const user = createUser({ uid: "user-1", email: "secret@example.com", role: "member" });
    const loginResponse = await createUserSession(
      createGetRequest("https://example.com/login"),
      context,
      user,
      "/"
    );

    const rawCookie = sessionCookieFrom(loginResponse);
    const cookieValue = decodeURIComponent(rawCookie.slice("_session=".length));
    const encodedPayload = cookieValue.split(".")[0];
    const decodedPayload = Buffer.from(encodedPayload, "base64").toString("utf8");
    expect(decodedPayload).not.toContain("secret@example.com");
    expect(decodedPayload).not.toContain('"email"');

    const sessionUser = await getSessionUser(
      new Request("https://example.com/topos", { headers: { Cookie: rawCookie } }),
      context
    );
    expect(sessionUser).toMatchObject({ uid: "user-1", role: "member" });
    expect(sessionUser).not.toHaveProperty("email");
  });

  it("strips email when reading a legacy session cookie that still contains one", async () => {
    const context = createContext();
    const legacyStorage = createCookieSessionStorage({
      cookie: {
        name: "_session",
        sameSite: "lax",
        path: "/",
        httpOnly: true,
        secrets: [context.cloudflare.env.COOKIE_SECRET],
      },
    });
    const session = await legacyStorage.getSession();
    session.set("user", createUser({ uid: "legacy-user", email: "legacy@example.com", role: "member" }));
    const rawCookie = (await legacyStorage.commitSession(session)).split(";")[0];

    const sessionUser = await getSessionUser(
      new Request("https://example.com/topos", { headers: { Cookie: rawCookie } }),
      context
    );
    expect(sessionUser).toMatchObject({ uid: "legacy-user", role: "member" });
    expect(sessionUser).not.toHaveProperty("email");
  });

  it("destroys the session on logout", async () => {
    const context = createContext();
    const loginResponse = await createUserSession(
      createGetRequest("https://example.com/login"),
      context,
      createUser(),
      "/"
    );
    const request = new Request("https://example.com/logout", {
      method: "POST",
      headers: { Cookie: sessionCookieFrom(loginResponse) },
    });

    const response = await logout(request, context);

    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe("/login");
    expect(setCookieHeaders(response).join(", ")).toContain("_session=;");
    expect(setCookieHeaders(response).join(", ")).toContain("Expires=Thu, 01 Jan 1970");
  });

  it("limits admin sessions to 4 hours via both cookie Max-Age and server-side expiry", async () => {
    vi.useFakeTimers();
    const start = new Date("2026-01-01T12:00:00.000Z");
    vi.setSystemTime(start);

    const context = createContext();
    const admin = createUser({ uid: "admin-1", role: "admin" });
    const loginResponse = await createUserSession(
      createGetRequest("https://example.com/login"),
      context,
      admin,
      "/admin"
    );

    const sessionSetCookie = setCookieHeaders(loginResponse).find((header) =>
      header.startsWith("_session=")
    );
    expect(sessionSetCookie).toContain(`Max-Age=${ADMIN_SESSION_MAX_AGE_SECONDS}`);

    const cookie = sessionCookieFrom(loginResponse);
    const makeAuthedRequest = () =>
      new Request("https://example.com/admin/query", {
        headers: { Cookie: cookie },
      });

    // Still valid 1 ms before the 4-hour mark
    vi.setSystemTime(new Date(start.getTime() + ADMIN_SESSION_MAX_AGE_SECONDS * 1000 - 1));
    await expect(getSessionUser(makeAuthedRequest(), context)).resolves.toMatchObject({
      uid: "admin-1",
      role: "admin",
    });

    // Expired at the 4-hour mark even if the cookie is replayed
    vi.setSystemTime(new Date(start.getTime() + ADMIN_SESSION_MAX_AGE_SECONDS * 1000));
    await expect(getSessionUser(makeAuthedRequest(), context)).resolves.toBeNull();

    await expect(
      requireUser(
        createRouteArgs({
          request: makeAuthedRequest(),
          context,
          params: {},
        })
      )
    ).rejects.toMatchObject({
      status: 302,
    });
  });

  it("rejects legacy admin session cookies without an embedded expiresAt", async () => {
    const context = createContext();
    const legacyStorage = createCookieSessionStorage({
      cookie: {
        name: "_session",
        sameSite: "lax",
        path: "/",
        httpOnly: true,
        secrets: [context.cloudflare.env.COOKIE_SECRET],
      },
    });
    const session = await legacyStorage.getSession();
    session.set("user", createUser({ uid: "legacy-admin", role: "admin" }));
    const rawCookie = (await legacyStorage.commitSession(session)).split(";")[0];

    const request = new Request("https://example.com/admin/query", {
      headers: { Cookie: rawCookie },
    });

    await expect(getSessionUser(request, context)).resolves.toBeNull();
  });

  it("does not expire non-admin sessions after 4 hours", async () => {
    vi.useFakeTimers();
    const start = new Date("2026-01-01T12:00:00.000Z");
    vi.setSystemTime(start);

    const context = createContext();
    for (const role of ["member", "super"] as const) {
      const loginResponse = await createUserSession(
        createGetRequest("https://example.com/login"),
        context,
        createUser({ uid: `${role}-1`, role }),
        "/topos"
      );

      const sessionSetCookie = setCookieHeaders(loginResponse).find((header) =>
        header.startsWith("_session=")
      );
      expect(sessionSetCookie).not.toContain("Max-Age=");

      const request = new Request("https://example.com/topos", {
        headers: { Cookie: sessionCookieFrom(loginResponse) },
      });

      vi.setSystemTime(new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000));
      await expect(getSessionUser(request, context)).resolves.toMatchObject({
        uid: `${role}-1`,
        role,
      });
      vi.setSystemTime(start);
    }
  });
});

describe("auth.server Google account creation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates a new Google user with the invited role", async () => {
    const insertedUser = createUser({
      uid: "google-user-1",
      email: "new-user@example.com",
      displayName: "New User",
      avatarUrl: "https://example.com/avatar.jpg",
      role: "member",
    });
    const db = createMockDb({
      select: [
        { executeTakeFirst: undefined },
        { executeTakeFirst: { email: "new-user@example.com", role: "member" } },
      ],
      insert: [
        { executeTakeFirstOrThrow: insertedUser },
        { executeTakeFirst: { signin_id: 1, uid: "google-user-1" } },
      ],
    });
    mocks.getDB.mockReturnValue(db);
    mocks.googleUserProfile.mockResolvedValue({
      id: "google-user-1",
      displayName: "New User",
      emails: [{ value: "new-user@example.com" }],
      photos: [{ value: "https://example.com/avatar.jpg" }],
    });

    await expect(
      getAuthenticator(createContext()).authenticate("google", createGetRequest("https://example.com/auth/google/callback"))
    ).resolves.toEqual(insertedUser);

    expect(db.insertInto).toHaveBeenCalledWith("user");
    expect(db.__queries[2].values).toHaveBeenCalledWith({
      uid: "google-user-1",
      email: "new-user@example.com",
      display_name: "New User",
      email_verified: 1,
      provider_id: "google",
      avatar_url: "https://example.com/avatar.jpg",
      role: "member",
    });
    expect(db.insertInto).toHaveBeenCalledWith("signin_event");
  });

  it("creates a new Google user when Google does not provide a profile photo", async () => {
    const insertedUser = createUser({
      uid: "google-user-2",
      email: "photo-less@example.com",
      displayName: "Photo Less",
      avatarUrl: null,
      role: "anonymous",
    });
    const db = createMockDb({
      select: [
        { executeTakeFirst: undefined },
        { executeTakeFirst: undefined },
      ],
      insert: [
        { executeTakeFirstOrThrow: insertedUser },
        { executeTakeFirst: { signin_id: 2, uid: "google-user-2" } },
      ],
    });
    mocks.getDB.mockReturnValue(db);
    mocks.googleUserProfile.mockResolvedValue({
      id: "google-user-2",
      displayName: "Photo Less",
      emails: [{ value: "photo-less@example.com" }],
      photos: [],
    });

    await expect(
      getAuthenticator(createContext()).authenticate("google", createGetRequest("https://example.com/auth/google/callback"))
    ).resolves.toEqual(insertedUser);

    expect(db.__queries[2].values).toHaveBeenCalledWith(
      expect.objectContaining({
        uid: "google-user-2",
        email: "photo-less@example.com",
        avatar_url: null,
        role: "anonymous",
      })
    );
  });

  it("links to an existing email-registered user when signing in with Google", async () => {
    const existingUser = createUser({
      uid: "email-user-uuid-1234",
      email: "climber@example.com",
      displayName: "climber",
      avatarUrl: null,
      emailVerified: false,
      role: "member",
      providerId: "email",
    });

    const db = createMockDb({
      select: [
        { executeTakeFirst: existingUser }, // lookup by uid or email returns existing user
        { executeTakeFirst: undefined },   // no pending invite
      ],
      update: [{ execute: undefined }],    // profile update (avatar, verified, displayName)
      insert: [
        { executeTakeFirst: { signin_id: 10, uid: "email-user-uuid-1234" } }, // signin_event
      ],
    });
    mocks.getDB.mockReturnValue(db);
    mocks.googleUserProfile.mockResolvedValue({
      id: "google-subject-99999",
      displayName: "Climber Pro",
      emails: [{ value: "climber@example.com" }],
      photos: [{ value: "https://example.com/avatar.png" }],
    });

    const authenticatedUser = await getAuthenticator(createContext()).authenticate(
      "google",
      createGetRequest("https://example.com/auth/google/callback")
    );

    // Retains canonical existing UID
    expect(authenticatedUser.uid).toBe("email-user-uuid-1234");
    expect(authenticatedUser.email).toBe("climber@example.com");

    // Did NOT create a duplicate user
    expect(db.insertInto).not.toHaveBeenCalledWith("user");

    // Enriched profile fields on existing user
    expect(db.updateTable).toHaveBeenCalledWith("user");

    // signin_event uses the canonical existing UID, not the Google subject ID
    expect(db.insertInto).toHaveBeenCalledWith("signin_event");
    expect(db.__queries[3].values).toHaveBeenCalledWith({
      uid: "email-user-uuid-1234",
    });
  });

  it("consumes pending invite and applies tags when existing user logs in with Google", async () => {
    const existingUser = createUser({
      uid: "email-user-uuid-5678",
      email: "supporter@example.com",
      displayName: "Supporter",
      avatarUrl: "https://example.com/existing.png",
      emailVerified: true,
      role: "member",
      providerId: "email",
    });

    const db = createMockDb({
      select: [
        { executeTakeFirst: existingUser },
        { executeTakeFirst: { email: "supporter@example.com", role: "member", invited_by_uid: "admin-1" } },
        { execute: [{ tag_id: 42 }] }, // user_invite_tag
        { executeTakeFirst: undefined }, // assignUserTag existing check
      ],
      insert: [
        { execute: undefined }, // user_tag_assignment insert
        { executeTakeFirst: { signin_id: 11, uid: "email-user-uuid-5678" } },
      ],
      delete: [
        { execute: undefined }, // user_invite_tag delete
        { execute: undefined }, // user_invite delete
      ],
    });
    mocks.getDB.mockReturnValue(db);
    mocks.googleUserProfile.mockResolvedValue({
      id: "google-subject-88888",
      displayName: "Supporter",
      emails: [{ value: "supporter@example.com" }],
      photos: [{ value: "https://example.com/existing.png" }],
    });

    const authenticatedUser = await getAuthenticator(createContext()).authenticate(
      "google",
      createGetRequest("https://example.com/auth/google/callback")
    );

    expect(authenticatedUser.uid).toBe("email-user-uuid-5678");
    expect(db.insertInto).not.toHaveBeenCalledWith("user");
    expect(db.insertInto).toHaveBeenCalledWith("user_tag_assignment");
    expect(db.deleteFrom).toHaveBeenCalledWith("user_invite_tag");
    expect(db.deleteFrom).toHaveBeenCalledWith("user_invite");
  });
});
