import type { LogEvent } from "kysely";
import { afterEach, describe, expect, it, vi } from "vitest";
import { logDatabaseEvent } from "./db";

describe("logDatabaseEvent", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const queryEvent = {
    level: "query",
    query: {
      sql: "select * from user where email = ?",
      parameters: ["climber@example.com"],
    },
    queryDurationMillis: 1,
  } as unknown as LogEvent;

  const dbError = new Error("D1 query failed");
  const errorEvent = {
    level: "error",
    error: dbError,
    query: {
      sql: "select * from user where email = ?",
      parameters: ["climber@example.com"],
    },
    queryDurationMillis: 1,
  } as unknown as LogEvent;

  it("omits query logs and error parameters by default", () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    logDatabaseEvent(queryEvent);
    expect(logSpy).not.toHaveBeenCalled();

    logDatabaseEvent(errorEvent);
    expect(errorSpy).toHaveBeenCalledTimes(2);
    expect(errorSpy).toHaveBeenNthCalledWith(1, dbError);
    expect(errorSpy).toHaveBeenNthCalledWith(2, "select * from user where email = ?");
    expect(errorSpy.mock.calls.flat().join(" ")).not.toContain("climber@example.com");
  });

  it("logs SQL and parameters when includeParameters is true", () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    logDatabaseEvent(queryEvent, { includeParameters: true });
    expect(logSpy).toHaveBeenNthCalledWith(1, "select * from user where email = ?");
    expect(logSpy).toHaveBeenNthCalledWith(2, ["climber@example.com"]);

    logDatabaseEvent(errorEvent, { includeParameters: true });
    expect(errorSpy).toHaveBeenNthCalledWith(1, dbError);
    expect(errorSpy).toHaveBeenNthCalledWith(2, "select * from user where email = ?");
    expect(errorSpy).toHaveBeenNthCalledWith(3, ["climber@example.com"]);
  });
});
