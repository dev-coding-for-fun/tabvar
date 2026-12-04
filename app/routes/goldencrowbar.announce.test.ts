// @vitest-environment node
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { Kysely, SqliteDialect, type SqliteDatabase } from "kysely";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DB } from "~/lib/db.d";
import { createContext, createGetRequest, createRouteArgs, createUser } from "~/test/helpers";

const mocks = vi.hoisted(() => ({ getDB: vi.fn(), requireUser: vi.fn() }));
vi.mock("~/lib/db", () => ({ getDB: mocks.getDB }));
vi.mock("~/lib/auth.server", () => ({ requireUser: mocks.requireUser }));

import { loader } from "./goldencrowbar.announce";

const Sqlite = createRequire(import.meta.url)("better-sqlite3") as new (path: string) =>
  SqliteDatabase & Pick<DatabaseSync, "exec">;

describe("/goldencrowbar/announce loader", () => {
  let sqlite: InstanceType<typeof Sqlite>;
  let db: Kysely<DB>;

  const makeArgs = () =>
    createRouteArgs({
      request: createGetRequest("https://example.com/goldencrowbar/announce"),
      context: createContext(),
      params: {},
    });

  beforeEach(() => {
    vi.clearAllMocks();
    sqlite = new Sqlite(":memory:");
    db = new Kysely<DB>({ dialect: new SqliteDialect({ database: sqlite }) });
    sqlite.exec(
      "PRAGMA foreign_keys = ON; CREATE TABLE user (uid TEXT PRIMARY KEY); INSERT INTO user VALUES ('u1'), ('u2'), ('u3'), ('u4'), ('u5');"
    );
    for (const file of ["0053_add_goldencrowbar.sql", "0073_golden_crowbar_2026.sql"]) {
      sqlite.exec(readFileSync(resolve("migrations", file), "utf8"));
    }
    sqlite.exec(
      "UPDATE campaign_candidate SET name = 'Sara Lilley & James Walter' WHERE name = 'Sara Lilley'"
    );
    mocks.getDB.mockReturnValue(db);
    mocks.requireUser.mockResolvedValue(createUser({ role: "admin" }));
  });

  afterEach(async () => {
    await db.destroy();
  });

  it("restricts access to administrators", async () => {
    mocks.requireUser.mockResolvedValue(createUser({ role: "member" }));
    await expect(loader(makeArgs())).rejects.toMatchObject({ status: 403 });

    mocks.requireUser.mockResolvedValue(createUser({ role: "super" }));
    await expect(loader(makeArgs())).rejects.toMatchObject({ status: 403 });
  });

  it("returns 404 when the 2026 campaign does not exist", async () => {
    sqlite.exec("DELETE FROM campaign");
    await expect(loader(makeArgs())).rejects.toMatchObject({ status: 404 });
  });

  it("returns the live 2026 winner and runner-up with descriptions and no vote counts", async () => {
    const chris = await db
      .selectFrom("campaign_candidate")
      .select("id")
      .where("name", "=", "Chris Perry")
      .executeTakeFirstOrThrow();
    const madison = await db
      .selectFrom("campaign_candidate")
      .select("id")
      .where("name", "=", "Madison Marchuck")
      .executeTakeFirstOrThrow();
    const removed = await db
      .selectFrom("campaign_candidate")
      .select("id")
      .where("name", "=", "Taylor Hertzsprung")
      .executeTakeFirstOrThrow();

    // Give Chris 3 votes, Madison 1 vote, and even give the removed candidate 1 vote to prove it's excluded.
    sqlite.exec(`
      INSERT INTO vote (campaign_id, uid, campaign_candidate_id) VALUES
        (1, 'u1', ${chris.id}),
        (1, 'u2', ${chris.id}),
        (1, 'u3', ${chris.id}),
        (1, 'u4', ${madison.id}),
        (1, 'u5', ${removed.id});
    `);

    const response = await loader(makeArgs());
    expect(response.init?.headers).toMatchObject({ "Cache-Control": "private, no-store" });

    const payload = response.data;
    expect(payload.campaignName).toBe("2026 Golden Crowbar Award");
    expect(payload.winner).toMatchObject({
      id: chris.id,
      name: "Chris Perry",
    });
    expect(payload.winner?.description).toContain("Forever Yonge");
    expect(payload.runnerUp).toMatchObject({
      id: madison.id,
      name: "Madison Marchuck",
    });
    expect(payload.runnerUp?.description).toContain("Groove Project");

    // Ensure vote counts are never exposed in the announce payload
    expect(payload.winner).not.toHaveProperty("votes");
    expect(payload.winner).not.toHaveProperty("voteCount");
    expect(payload.runnerUp).not.toHaveProperty("votes");
    expect(payload).not.toHaveProperty("total");
  });
});
