import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { AuthCard, FieldError, FormNotice } from "@/components/auth/auth-card";
import { firebase } from "@/integrations/firebase/client";
import { validateEmail, validateName, validatePassword } from "@/lib/auth-rules";
import { pageHead } from "@/lib/public-pages";

export const Route = createFileRoute("/register")({
  head: () => pageHead("register"),
  component: RegisterPage,
});

function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const next = {
      name: validateName(name),
      email: validateEmail(email),
      password: validatePassword(password),
      agree: agree ? null : "You must accept the Terms and Privacy Policy.",
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    setBusy(true);
    const { data, error: err } = await firebase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: name.trim() },
        emailRedirectTo: `${window.location.origin}/sign-in`,
      },
    });
    setBusy(false);
    if (err) {
      setError(
        /rate limit/i.test(err.message)
          ? "Too many attempts. Please wait a few minutes and try again."
          : /pwned|leaked|weak/i.test(err.message)
            ? "This password is too easy to guess. Choose a different one."
            : "We couldn't create your account. Please check your details and try again.",
      );
      return;
    }
    if (data.session) {
      setError(
        "Email verification is not required by the current sign-in settings. Contact the site owner before continuing.",
      );
      return;
    }
    // Same message whether or not the email already has an account, so accounts can't be discovered.
    setSentTo(email.trim());
  }

  if (sentTo) {
    return (
      <AuthCard eyebrow="ONE MORE STEP" title="Check your email">
        <p className="text-sm text-muted-foreground">
          If <strong className="text-foreground">{sentTo}</strong> can be registered, we've sent a
          verification link to it. Open the link to activate your account, then sign in.
        </p>
        <Button asChild className="mt-6 w-full">
          <Link to="/sign-in">Go to sign in</Link>
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      eyebrow="YOUR NEXT CHAPTER"
      title="Create your account"
      intro="Free. Public browsing never needs an account."
    >
      {error && <FormNotice tone="error">{error}</FormNotice>}
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <div>
          <Label htmlFor="name">Full name</Label>
          <Input
            id="name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={!!errors["name"]}
            aria-describedby="name-error"
          />
          <FieldError id="name-error" message={errors["name"]} />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!errors["email"]}
            aria-describedby="email-error"
          />
          <FieldError id="email-error" message={errors["email"]} />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={!!errors["password"]}
            aria-describedby="password-hint password-error"
          />
          <p id="password-hint" className="mt-1 text-xs text-muted-foreground">
            At least 8 characters, with a letter and a number.
          </p>
          <FieldError id="password-error" message={errors["password"]} />
        </div>
        <div className="flex items-start gap-2">
          <Checkbox
            id="agree"
            checked={agree}
            onCheckedChange={(v) => setAgree(v === true)}
            aria-describedby="agree-error"
          />
          <Label htmlFor="agree" className="text-sm font-normal leading-snug">
            I accept the{" "}
            <Link to="/terms" className="text-primary underline">
              Terms
            </Link>{" "}
            and{" "}
            <Link to="/privacy" className="text-primary underline">
              Privacy Policy
            </Link>
            .
          </Label>
        </div>
        <FieldError id="agree-error" message={errors["agree"]} />
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </Button>
      </form>
      <p className="mt-6 text-sm text-muted-foreground">
        Already registered?{" "}
        <Link to="/sign-in" className="font-medium text-primary underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
}
