import { describe, expect, it } from "vitest";
import { databaseSetupIssue, failure } from "@/server/errors";

describe("MongoDB deployment errors", () => {
  it.each([
    [13, "not authorized", "read and write"],
    [18, "authentication failed", "authentication failed"],
    [20, "Transaction numbers are only allowed on a replica set member or mongos", "transactions require a replica set"],
  ])("maps database error %d to a safe error response", async (code, message, hint) => {
    const error = Object.assign(new Error(message), { name: "MongoServerError", code });
    expect(databaseSetupIssue(error)).toContain(hint);
    const response = failure(error);
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "This service is temporarily unavailable. Please try again later." });
  });

  it("describes a server selection problem without echoing a database URI", () => {
    const error = Object.assign(new Error("mongodb://example"), { name: "MongooseServerSelectionError" });
    expect(databaseSetupIssue(error)).toContain("could not be reached");
    expect(databaseSetupIssue(error)).not.toContain("mongodb://");
  });
});
