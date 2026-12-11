import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthCard, FieldError, FormNotice } from "@/components/auth/auth-card";
import { firebase } from "@/integrations/firebase/client";
import { useAuth } from "@/hooks/use-auth";
import { safeRedirect, validateEmail } from "@/lib/auth-rules";
import { pageHead } from "@/lib/public-pages";

export const Route = createFileRoute("/sign-in")({
  validateSearch: (s: Record<string, unknown>): { redirect?: string } => {
    const r = safeRedirect(s["redirect"]);
    return r ? { redirect: r } : {};
  },
  head: () => pageHead("sign-in"),
  component: SignInPage,
});

function SignInPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { session } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (session) void navigate({ to: search.redirect ?? "/dashboard", replace: true });
  }, [session, navigate, search.redirect]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const ve = validateEmail(email);
    setEmailError(ve);
    if (ve || !password) {
      if (!password) setError("Enter your password.");
      return;
    }
    setBusy(true);
    const { error: err } = await firebase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(false);
    if (err) {
      if (/not confirmed/i.test(err.message)) {
        setUnconfirmed(true);
        setError(
          "Please confirm your email address first. Check your inbox for the verification link.",
        );
      } else {
        setError("The email or password is incorrect.");
      }
    }
  }

  async function resend() {
    setBusy(true);
    const { error: err } = await firebase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/sign-in` },
    });
    setBusy(false);
    if (err)
      setError("We couldn't resend the email right now. Please wait a few minutes and try again.");
    else setNotice("A new verification email has been sent.");
  }

  return (
    <AuthCard
      eyebrow="YOUR OPPORVANTA WORKSPACE"
      title="Sign in"
      intro="Public pages stay open without an account."
    >
      {error && <FormNotice tone="error">{error}</FormNotice>}
      {notice && <FormNotice tone="success">{notice}</FormNotice>}
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!emailError}
            aria-describedby="email-error"
          />
          <FieldError id="email-error" message={emailError} />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link
              to="/forgot-password"
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
        {unconfirmed && (
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={resend}
            disabled={busy}
          >
            Resend verification email
          </Button>
        )}
      </form>
      <p className="mt-6 text-sm text-muted-foreground">
        New to OPPORVANTA?{" "}
        <Link
          to="/register"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </AuthCard>
  );
}
