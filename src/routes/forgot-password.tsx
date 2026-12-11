import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthCard, FieldError, FormNotice } from "@/components/auth/auth-card";
import { supabase } from "@/integrations/supabase/client";
import { authPageHead, validateEmail } from "@/lib/auth-rules";

export const Route = createFileRoute("/forgot-password")({
  head: () =>
    authPageHead(
      "Reset your password",
      "Request a password reset link for your OPPORVANTA account.",
    ),
  component: ForgotPage,
});

function ForgotPage() {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const ve = validateEmail(email);
    setFieldError(ve);
    setError(null);
    if (ve) return;
    setBusy(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (err && /rate limit/i.test(err.message))
      return setError("Too many requests. Please wait a few minutes and try again.");
    if (err) return setError("We couldn’t send a reset link right now. Please try again later.");
    setSent(true);
  }

  return (
    <AuthCard
      eyebrow="ACCOUNT HELP"
      title="Reset your password"
      intro="We'll email you a link to choose a new password."
    >
      {error && <FormNotice tone="error">{error}</FormNotice>}
      {sent ? (
        <FormNotice tone="success">
          If an account exists for that email, a reset link is on its way. The link works once and
          expires after a short time.
        </FormNotice>
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={!!fieldError}
              aria-describedby="email-error"
            />
            <FieldError id="email-error" message={fieldError} />
          </div>
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Sending…" : "Send reset link"}
          </Button>
        </form>
      )}
      <p className="mt-6 text-sm">
        <Link to="/sign-in" className="font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      </p>
    </AuthCard>
  );
}
