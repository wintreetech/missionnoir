import Link from "next/link";
import { PageHeading } from "./public-ui";
import { AgentForm } from "./forms";

type Kind = "login" | "signup" | "forgot-password" | "verify-email" | "reset-password";
const titles: Record<Kind, [string, string]> = {
  login: ["Agent sign-in", "Access your missions, Points Account, and agent record."],
  signup: ["Join the agency", "Choose a codename to open your agent account."],
  "forgot-password": ["Recover access", "Request a one-time password reset link."],
  "verify-email": ["Verify email", "Confirm that you control the email address on your account."],
  "reset-password": ["Reset password", "Choose a new password for your Mission Noir account."],
};

export function AccountPage({ kind, token, next }: { kind: Kind; token?: string; next?: string }) {
  const [title, copy] = titles[kind];
  const needsToken = kind === "verify-email" || kind === "reset-password";
  return <div className="auth-frame page-shell">
    <PageHeading title={title} copy={copy} />
    <div className="content-panel">
      {needsToken && !token && <p className="notice error">A valid email link is required.</p>}
      <AgentForm kind={kind} token={token} next={next} />
      {kind === "login" && <p className="form-foot"><Link href="/forgot-password">Forgot password?</Link> · <Link href="/signup">Create an account</Link></p>}
      {kind !== "login" && <p className="form-foot"><Link href="/login">Go to sign-in</Link></p>}
    </div>
  </div>;
}