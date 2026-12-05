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

import { loader as resultsLoader } from "./goldencrowbar.results";

const Sqlite = createRequire(import.meta.url)("better-sqlite3") as new (path: string) =>
  SqliteDatabase & Pick<DatabaseSync, "exec">;

describe("/goldencrowbar/results loader", () => {
  let sqlite: InstanceType<typeof Sqlite>;
  let db: Kysely<DB>;

  beforeEach(() => {
    vi.clearAllMocks();
    sqlite = new Sqlite(":memory:");
    db = new Kysely<DB>({ dialect: new SqliteDialect({ database: sqlite }) });
    sqlite.exec("PRAGMA foreign_keys = ON; CREATE TABLE user (uid TEXT PRIMARY KEY); INSERT INTO user VALUES ('voter');");
    for (const file of ["0053_add_goldencrowbar.sql", "0073_golden_crowbar_2026.sql"]) {
      sqlite.exec(readFileSync(resolve("migrations", file), "utf8"));
    }
    mocks.getDB.mockReturnValue(db);
    mocks.requireUser.mockResolvedValue(createUser({ uid: "voter" }));
  });

  afterEach(async () => {
    await db.destroy();
  });

  it("keeps results private and counts votes including nominees with no votes", async () => {
    const request = createRouteArgs({
      request: createGetRequest("https://example.com/goldencrowbar/results"),
      context: createContext(),
      params: {},
    });
    await expect(resultsLoader(request)).rejects.toMatchObject({ status: 403 });

    mocks.requireUser.mockResolvedValue(createUser({ role: "super" }));
    await expect(resultsLoader(request)).rejects.toMatchObject({ status: 403 });

    sqlite.exec("INSERT INTO vote (campaign_id, uid, campaign_candidate_id) VALUES (1, 'voter', 1)");
    mocks.requireUser.mockResolvedValue(createUser({ role: "admin" }));
    const result = (await resultsLoader(request)).data;
    expect(result.total).toBe(1);
    expect(result.candidates).toHaveLength(15);
    expect(result.candidates[0]).toMatchObject({ name: "Ethan Woodside", votes: 1 });
    expect(result.candidates.filter((candidate) => Number(candidate.votes) === 0)).toHaveLength(14);
  });
});
