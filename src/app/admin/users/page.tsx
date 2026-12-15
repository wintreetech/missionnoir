import Link from "next/link";
import { DataTable, timeLabel } from "@/components/account-ui";
import { ActionButton } from "@/components/forms";
import { PageHeading } from "@/components/public-ui";
import { Button } from "@/components/ui/button";
import { pageAgent } from "@/server/authorization";
import { AgentProfile, User } from "@/server/models";

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await pageAgent(true);
  const raw = (await searchParams).q;
  const query = typeof raw === "string" ? raw.trim().slice(0, 100) : "";
  const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const matches = query ? await AgentProfile.find({ codename: pattern }).select("userId").limit(100).lean() : [];
  const users = await User.find(query ? { $or: [{ email: pattern }, { _id: { $in: matches.map(item => item.userId) } }] } : {})
    .select("-passwordHash").sort({ createdAt: -1 }).limit(100).lean();
  const profiles = await AgentProfile.find({ userId: { $in: users.map(user => user._id) } }).lean();
  const codenames = new Map(profiles.map(profile => [String(profile.userId), profile.codename]));
  return <div className="stack"><PageHeading title="Manage users" />
    <form method="get" className="form content-panel">
      <label>Search by email or codename<input name="q" type="search" maxLength={100} defaultValue={query} /></label>
      <div><Button type="submit">Search users</Button></div>
    </form>
    <DataTable columns={["Email", "Codename", "Role", "Account", "Joined", "Actions"]} rows={users.map(user => [
      user.email, codenames.get(String(user._id)) || "—", user.role,
      user.disabled ? "Suspended" : user.emailVerified ? "Verified" : "Unverified", timeLabel(user.createdAt),
      <div className="actions-row" key={String(user._id)}>
        <Link href={`/admin/points-accounts?user=${user._id}`}>Adjust Points</Link>
        {user.role === "USER" && <ActionButton label={user.disabled ? "Reactivate" : "Suspend"} endpoint="admin-user"
          payload={{ id: String(user._id), disabled: !user.disabled }} confirm={user.disabled ? undefined : `Suspend ${user.email}?`} />}
      </div>,
    ])} />
  </div>;
}