"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { action, post } from "@/lib/browser-api";
import { Button } from "./ui/button";
import { ShieldCheck } from "lucide-react";

type Fields = {
  email: string; password: string; codename: string; terms: boolean;
  subject: string; message: string; announcement: string; brandSubtitle: string; supportEmail: string;
  avatar: string; sound: boolean; reducedMotion: boolean;
};

type FormKind = "login" | "signup" | "forgot-password" | "reset-password" | "verify-email" | "resend-verification" | "contact" | "profile" | "preferences" | "admin-settings";
const titles: Record<FormKind, string> = {
  login: "Sign in", signup: "Create agent account", "forgot-password": "Send reset link",
  "reset-password": "Save new password", "verify-email": "Verify email", "resend-verification": "Send verification link",
  contact: "Send support request", profile: "Save profile", preferences: "Save preferences", "admin-settings": "Save announcement",
};

export function AgentForm({ kind, initial = {}, token, next = "/hq" }: {
  kind: FormKind; initial?: Partial<Fields>; token?: string; next?: string;
}) {
  const router = useRouter();
  const { register, handleSubmit, formState: { isSubmitting, errors }, reset } = useForm<Fields>({ defaultValues: initial });
  const [notice, setNotice] = useState<{ text: string; error: boolean }>();
  const needsEmail = ["login", "signup", "forgot-password", "resend-verification", "contact"].includes(kind);
  const needsPassword = ["login", "signup", "reset-password"].includes(kind);
  const needsCodename = ["signup", "profile"].includes(kind);

  const submit = handleSubmit(async data => {
    setNotice(undefined);
    try {
      if (kind === "login") {
        const result = await signIn("credentials", { email: data.email, password: data.password, redirect: false });
        if (!result?.ok || result.error) throw new Error("Email or password is incorrect, or sign-in is temporarily unavailable.");
        router.replace(next);
        router.refresh();
        return;
      }
      const result = await action(kind, { ...data, token });
      setNotice({ text: result.message ?? "Changes saved.", error: false });
      if (kind === "contact") reset({ email: "", subject: "", message: "" });
      if (["profile", "preferences", "admin-settings"].includes(kind)) router.refresh();
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : "The request failed.", error: true });
    }
  });

  return <form className="form" onSubmit={submit}>
    {needsCodename && <label>Agent codename<input autoComplete="nickname" maxLength={24} {...register("codename", { required: "Enter a codename.", minLength: 2 })} />
      {errors.codename && <span className="field-error">{errors.codename.message || "Use at least two characters."}</span>}</label>}
    {needsEmail && <label>Email address<input type="email" autoComplete="email" maxLength={254} required {...register("email", { required: true })} /></label>}
    {needsPassword && <label>{kind === "reset-password" ? "New password" : "Password"}<input type="password" required minLength={kind === "login" ? undefined : 12}
      maxLength={128} autoComplete={kind === "login" ? "current-password" : "new-password"} {...register("password", { required: true })} />
      {kind !== "login" && <span className="muted small">At least 12 characters.</span>}</label>}
    {kind === "signup" && <label className="check"><input type="checkbox" required {...register("terms", { required: true })} />
      <span>I agree to the <Link href="/terms">Terms</Link> and have read the <Link href="/privacy">Privacy Policy</Link>.</span></label>}
    {kind === "contact" && <>
      <label>Subject<input required minLength={4} maxLength={120} {...register("subject", { required: true })} /></label>
      <label>Message<textarea rows={6} required minLength={12} maxLength={3000} {...register("message", { required: true })} /></label>
    </>}
    {kind === "profile" && <label>Avatar<select {...register("avatar")}><option value="signal">Signal</option><option value="specter">Specter</option><option value="vector">Vector</option></select></label>}
    {kind === "preferences" && <>
      <label className="check"><input type="checkbox" {...register("sound")} /> Play mission feedback sounds</label>
      <label className="check"><input type="checkbox" {...register("reducedMotion")} /> Reduce interface movement</label>
    </>}
    {kind === "admin-settings" && <>
      <label>Homepage announcement<input maxLength={250} {...register("announcement")} /></label>
      <label>Brand subtitle<input maxLength={46} {...register("brandSubtitle")} /></label>
      <label>Verified public support email<input type="email" maxLength={254} {...register("supportEmail")} />
        <span className="muted small">Publish only an address monitored by the operator.</span></label>
    </>}
    {notice && <p className={`notice ${notice.error ? "error" : "success"}`} role={notice.error ? "alert" : "status"}>{notice.text}</p>}
    <Button type="submit" disabled={isSubmitting || ((kind === "verify-email" || kind === "reset-password") && !token)}>
      {isSubmitting ? "Please wait…" : titles[kind]}
    </Button>
  </form>;
}

export function ActionButton({ label, endpoint, payload, to, variant = "outline", confirm }: {
  label: string; endpoint: string; payload: object; to?: string; variant?: "default" | "outline" | "ghost"; confirm?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return <div className="stack"><Button variant={variant} disabled={busy} type="button" onClick={async () => {
    if (confirm && !window.confirm(confirm)) return;
    setBusy(true);
    setError("");
    try {
      await (endpoint.startsWith("/") ? post(endpoint, payload) : action(endpoint, payload));
      if (to) router.push(to);
      router.refresh();
    } catch (error) {
      setError(error instanceof Error ? error.message : "The request failed.");
    } finally {
      setBusy(false);
    }
  }}>{busy ? "Please wait…" : label}</Button>
  {error && <span className="field-error" role="alert">{error}</span>}</div>;
}

export function AccountEmailStatus({ verified, email }: { verified: boolean; email: string }) {
  if (verified) return <p className="notice success"><ShieldCheck size={17} className="inline mr-1" /> Email verified</p>;
  return <div className="notice stack">
    <p>Verify {email} before purchasing Points.</p>
    <AgentForm kind="resend-verification" initial={{ email }} />
  </div>;
}
