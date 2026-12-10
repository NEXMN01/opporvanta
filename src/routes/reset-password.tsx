import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthCard, FieldError, FormNotice } from "@/components/auth/auth-card";
import { firebase } from "@/integrations/firebase/client";
import { validatePassword } from "@/lib/auth-rules";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Choose a new password | OPPORVANTA" }, { name: "robots", content: "noindex" }] }),
  component: ResetPage,
});

function ResetPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [checked, setChecked] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const isRecovery = window.location.hash.includes("type=recovery");
    const { data } = firebase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    void firebase.auth.getSession().then(({ data: d }) => {
      if (d.session && isRecovery) setReady(true);
      setChecked(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const ve = validatePassword(password) ?? (password !== confirm ? "The passwords don't match." : null);
    setFieldError(ve);
    if (ve) return;
    setBusy(true);
    const { error: err } = await firebase.auth.updateUser({ password });
    setBusy(false);
    if (err) return setError(/same/i.test(err.message) ? "Choose a password different from your old one." : "We couldn't update your password. Request a new reset link and try again.");
    void navigate({ to: "/dashboard", replace: true });
  }

  return (
    <AuthCard eyebrow="ACCOUNT HELP" title="Choose a new password">
      {error && <FormNotice tone="error">{error}</FormNotice>}
      {!ready ? (
        checked && (
          <>
            <FormNotice tone="error">This reset link is invalid or has expired.</FormNotice>
            <Button asChild className="w-full"><Link to="/forgot-password">Request a new link</Link></Button>
          </>
        )
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <div>
            <Label htmlFor="password">New password</Label>
            <Input id="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="confirm">Confirm new password</Label>
            <Input id="confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-describedby="pw-error" />
            <FieldError id="pw-error" message={fieldError} />
          </div>
          <Button type="submit" className="w-full" disabled={busy}>{busy ? "Saving…" : "Save new password"}</Button>
        </form>
      )}
    </AuthCard>
  );
}
