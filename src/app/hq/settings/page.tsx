import Link from "next/link";
import { AccountEmailStatus, AgentForm } from "@/components/forms";
import { PageHeading } from "@/components/public-ui";
import { buttonVariants } from "@/components/ui/button";
import { pageAgent } from "@/server/authorization";
import { AgentProfile } from "@/server/models";

export const metadata = { title: "Account settings" };
export default async function SettingsPage() {
  const user = await pageAgent();
  const profile = await AgentProfile.findOne({ userId: user._id }).lean();
  return <div className="stack"><PageHeading title="Account settings" />
    <div className="content-panel stack"><h3>Gameplay accessibility</h3>
      <AgentForm kind="preferences" initial={{ sound: Boolean(profile?.sound), reducedMotion: Boolean(profile?.reducedMotion) }} />
    </div>
    <div className="content-panel stack"><h3>Email</h3><p>{user.email}</p>
      <AccountEmailStatus email={user.email} verified={Boolean(user.emailVerified)} />
    </div>
    <div className="content-panel"><h3>Password</h3><Link className={buttonVariants({ variant: "outline" })} href="/forgot-password">Request password reset</Link></div>
  </div>;
}
