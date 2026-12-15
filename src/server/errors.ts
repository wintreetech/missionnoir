import { ZodError } from "zod";

export class AppError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

export function assert(condition: unknown, status: number, message: string): asserts condition {
  if (!condition) throw new AppError(message, status);
}

export function isDuplicate(error: unknown) {
  return !!error && typeof error === "object" && "code" in error && error.code === 11000;
}

export function databaseSetupIssue(error: unknown) {
  if (!(error instanceof Error)) return undefined;
  const code = "code" in error ? error.code : undefined;
  if (code === 18 || (code === 8000 && /authentication failed/i.test(error.message))) {
    return "MongoDB authentication failed. Check the database user and password in MONGODB_URI.";
  }
  if (code === 13) {
    return "MongoDB denied this operation. Check that the app's database user can read and write MONGODB_DB.";
  }
  if (code === 20 && /transaction numbers are only allowed/i.test(error.message)) {
    return "MongoDB transactions require a replica set or sharded cluster. Use an Atlas or equivalent deployment.";
  }
  if (["MongooseServerSelectionError", "MongoServerSelectionError", "MongoNetworkError", "MongoNetworkTimeoutError"].includes(error.name)) {
    return "MongoDB could not be reached. Check MONGODB_URI and the hosting server's access to the database.";
  }
}

export function failure(error: unknown) {
  if (error instanceof AppError) return Response.json({ error: error.message }, { status: error.status });
  if (error instanceof ZodError) return Response.json({ error: error.issues[0]?.message ?? "Invalid input." }, { status: 400 });
  const databaseIssue = databaseSetupIssue(error);
  if (databaseIssue) {
    console.error("Mission Noir database:", databaseIssue);
    return Response.json({ error: "This service is temporarily unavailable. Please try again later." }, { status: 503 });
  }
  console.error("Mission Noir request failed", error instanceof Error ? error.name : "UnknownError");
  return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}
