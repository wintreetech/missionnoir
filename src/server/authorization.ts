import { redirect } from "next/navigation";
import { currentAgent } from "@/auth";
import { assert } from "./errors";

export async function requireAgent(admin = false) {
  const agent = await currentAgent();
  assert(agent, 401, "Sign in to continue.");
  assert(!admin || agent.role === "ADMIN", 403, "Administrator access is required.");
  return agent;
}

export async function pageAgent(admin = false) {
  const agent = await currentAgent();
  if (!agent) redirect(admin ? "/login?next=/admin" : "/login?next=/hq");
  if (admin && agent.role !== "ADMIN") redirect("/hq");
  return agent;
}
