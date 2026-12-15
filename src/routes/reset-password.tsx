import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { confirmPasswordReset } from "firebase/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthCard, FieldError, FormNotice } from "@/components/auth/auth-card";
import { requireFirebase, firebaseErrorMessage } from "@/lib/firebase-account";
import { authPageHead, validatePassword } from "@/lib/auth-rules";

function resetCodeFromUrl(): string | null {
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const query = new URLSearchParams(window.location.search);
  const mode = hash.get("mode") ?? query.get("mode");
  if (mode && mode !== "resetPassword") return null;
  return hash.get("oobCode") ?? query.get("oobCode");
}

export const Route = createFileRoute("/reset-password")({
  head: () =>
    authPageHead("Choose a new password", "Securely reset your OPPORVANTA account password."),
  component: ResetPage,
});

function ResetPage() {
  const navigate = useNavigate();
  const [code] = useState(() => resetCodeFromUrl());
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!code) return setError("Request a new password reset link.");
    const ve =
      validatePassword(password) ?? (password !== confirm ? "The passwords don't match." : null);
    setFieldError(ve);
    if (ve) return;
    setBusy(true);
    try {
      await confirmPasswordReset(requireFirebase().auth, code, password);
      void navigate({ to: "/sign-in", replace: true });
    } catch (err) {
      setError(
        firebaseErrorMessage(
          err,
          "We couldn't update your password. Request a new reset link and try again.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard eyebrow="ACCOUNT HELP" title="Choose a new password">
      {error && <FormNotice tone="error">{error}</FormNotice>}
      {!code ? (
        <>
          <FormNotice tone="error">This reset link is invalid or has expired.</FormNotice>
          <Button asChild className="w-full">
            <Link to="/forgot-password">Request a new link</Link>
          </Button>
        </>
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <div>
            <Label htmlFor="password">New password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="confirm">Confirm new password</Label>
            <Input
              id="confirm"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              aria-describedby="pw-error"
            />
            <FieldError id="pw-error" message={fieldError} />
          </div>
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Saving…" : "Save new password"}
          </Button>
        </form>
      )}
    </AuthCard>
  );
}
