// @vitest-environment node

import { createRequire } from "node:module";
import { Kysely, SqliteDialect, type SqliteDatabase } from "kysely";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DB } from "~/lib/db.d";
import { createContext } from "~/test/helpers";

const mocks = vi.hoisted(() => ({
  getDB: vi.fn(),
}));

vi.mock("~/lib/db", () => ({
  getDB: mocks.getDB,
}));

import { loadToposIndexData } from "./cragIndex.server";

const Sqlite = createRequire(import.meta.url)("better-sqlite3") as new (
  path: string
) => SqliteDatabase & { exec: (sql: string) => void };

describe("loadToposIndexData", () => {
  let sqlite: InstanceType<typeof Sqlite>;
  let db: Kysely<DB>;

  beforeEach(() => {
    vi.clearAllMocks();
    sqlite = new Sqlite(":memory:");
    db = new Kysely<DB>({ dialect: new SqliteDialect({ database: sqlite }) });
    sqlite.exec(`
      CREATE TABLE crag (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT,
        latitude REAL,
        longitude REAL,
        stats_public_issue_count INTEGER,
        stats_issue_flagged INTEGER
      );
      CREATE TABLE sector (
        id INTEGER PRIMARY KEY,
        crag_id INTEGER,
        name TEXT NOT NULL
      );
      CREATE TABLE route (
        id INTEGER PRIMARY KEY,
        crag_id INTEGER,
        sector_id INTEGER,
        name TEXT NOT NULL,
        grade_yds TEXT,
        climb_style TEXT,
        bolt_count INTEGER,
        pitch_count INTEGER,
        route_length INTEGER,
        year INTEGER
      );
      CREATE TABLE topo_attachment (
        id INTEGER PRIMARY KEY,
        name TEXT,
        type TEXT NOT NULL,
        url TEXT NOT NULL,
        created_at TEXT
      );
      CREATE TABLE crag_attachment (
        crag_id INTEGER NOT NULL,
        attachment_id INTEGER NOT NULL
      );
      CREATE TABLE sector_attachment (
        sector_id INTEGER NOT NULL,
        attachment_id INTEGER NOT NULL
      );
      CREATE TABLE route_attachment (
        route_id INTEGER NOT NULL,
        attachment_id INTEGER NOT NULL
      );
      CREATE TABLE topo (
        id INTEGER PRIMARY KEY,
        crag_id INTEGER,
        sector_id INTEGER,
        status TEXT NOT NULL DEFAULT 'Active'
      );

      INSERT INTO crag VALUES (1, 'Tunnel Mountain', 'tunnel-mountain', 51.178, -115.55, 2, 1);
      INSERT INTO crag VALUES (2, 'Empty Wall', 'empty-wall', 51.09, -115.35, 0, 0);

      INSERT INTO sector VALUES (10, 1, 'Main Face');
      INSERT INTO sector VALUES (11, 1, 'Upper Tier');

      INSERT INTO route VALUES (100, 1, 10, 'Forever Yonge', '5.10d', 'Sport', 14, 7, 210, 2024);
      INSERT INTO route VALUES (101, 1, 10, 'Running On Empty', '5.11c', 'Sport', 12, 1, 30, 2026);
      INSERT INTO route VALUES (102, 1, 11, 'Old Classic', '5.9', 'Trad', NULL, 1, 25, NULL);

      INSERT INTO topo_attachment VALUES (200, 'Tunnel_Topo.pdf', 'application/pdf', 'https://files.tabvar.org/tunnel.pdf', '2025-04-14');
      INSERT INTO topo_attachment VALUES (201, 'Upper_Photo.jpg', 'image/jpeg', 'https://files.tabvar.org/upper.jpg', '2025-05-01');
      INSERT INTO topo_attachment VALUES (202, 'Approach.gpx', 'application/gpx+xml', 'https://files.tabvar.org/approach.gpx', '2025-05-02');
      INSERT INTO topo_attachment VALUES (203, 'External.html', 'text/html; charset=utf-8', 'https://example.com', '2025-04-14');

      INSERT INTO crag_attachment VALUES (1, 200);
      INSERT INTO crag_attachment VALUES (1, 203);
      INSERT INTO sector_attachment VALUES (11, 201);
      INSERT INTO route_attachment VALUES (100, 202);
      INSERT INTO topo VALUES (300, 1, 10, 'Active');
      INSERT INTO topo VALUES (301, 2, NULL, 'Draft');
    `);
    mocks.getDB.mockReturnValue(db);
  });

  afterEach(async () => {
    await db.destroy();
  });

  it("aggregates topo counts, crag downloads, styles, grades, issues, and dated routes", async () => {
    const result = await loadToposIndexData(createContext());

    expect(result.availableYears).toEqual([2026, 2024]);
    expect(result.crags).toHaveLength(2);

    const emptyWall = result.crags[0];
    expect(emptyWall).toMatchObject({
      name: "Empty Wall",
      routeCount: 0,
      topoCount: 0,
      drawnTopoCount: 0,
      cragAttachments: [],
      newestRouteYear: null,
    });

    const tunnel = result.crags[1];
    expect(tunnel).toMatchObject({
      name: "Tunnel Mountain",
      slug: "tunnel-mountain",
      sectorCount: 2,
      routeCount: 3,
      multiPitchCount: 1,
      pdfCount: 1,
      imageCount: 1,
      gpxCount: 1,
      drawnTopoCount: 1,
      topoCount: 4,
      newestRouteYear: 2026,
      statsPublicIssueCount: 2,
      statsIssueFlagged: true,
    });
    expect(tunnel.styles).toEqual(expect.arrayContaining(["Sport", "Trad", "Multi-pitch"]));
    expect(tunnel.gradeCounts).toEqual({
      easy: 2,
      moderate: 1,
      hard: 0,
      elite: 0,
      unknown: 0,
    });
    expect(tunnel.routeYears).toEqual([
      { year: 2026, count: 1 },
      { year: 2024, count: 1 },
    ]);
    // Only downloadable file types (PDF/image/GPX) appear in quick crag downloads, not text/html.
    expect(tunnel.cragAttachments).toEqual([
      {
        id: 200,
        name: "Tunnel_Topo.pdf",
        type: "application/pdf",
        url: "https://files.tabvar.org/tunnel.pdf",
      },
    ]);

    expect(result.datedRoutes).toHaveLength(2);
    expect(result.datedRoutes[0]).toMatchObject({
      name: "Running On Empty",
      year: 2026,
      cragSlug: "tunnel-mountain",
      hasTopo: true,
    });
    expect(result.datedRoutes[1]).toMatchObject({
      name: "Forever Yonge",
      year: 2024,
      pitchCount: 7,
      hasTopo: true,
    });
  });
});
