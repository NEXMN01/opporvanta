import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/public-pages";
import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { submitOpportunityReport } from "@/lib/public-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/report-an-issue")({
  head: () => pageHead("report-an-issue"),
  component: Page,
});

function Page() {
  const { session } = useAuth();
  const [opportunityId, setOpportunityId] = useState("");
  const [reason, setReason] = useState("incorrect");
  const [details, setDetails] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [okMsg, setOkMsg] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setOkMsg("");
    if (!session?.user) {
      setError("Please sign in to submit a report.");
      return;
    }
    setSaving(true);
    try {
      await submitOpportunityReport({
        opportunityId: opportunityId.trim(),
        reason,
        details,
        reporterId: session.user.uid,
        email: email || session.user.email || undefined,
      });
      setOkMsg(
        "Report submitted. An admin will review it. This does not mean the report has already been resolved.",
      );
      setDetails("");
      setOpportunityId("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit report.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <section className="page-intro">
        <div className="site-container">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Report an Issue</span>
          </div>
          <span className="eyebrow">TRUST COMES FIRST</span>
          <h1>Report an Issue</h1>
          <p>
            Report suspicious, incorrect, or broken opportunity listings. Reports are reviewed by
            admins.
          </p>
        </div>
      </section>
      <section className="site-container page-content">
        <div className="max-w-2xl space-y-4">
          {!session?.user && (
            <div className="rounded-md border border-border bg-muted/30 p-4 text-sm">
              You need to{" "}
              <Link to="/sign-in" className="text-primary hover:underline">
                sign in
              </Link>{" "}
              to submit a report. You can still browse opportunities without an account.
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
            >
              {error}
            </div>
          )}
          {okMsg && (
            <div className="rounded-md border border-primary/30 bg-accent p-3 text-sm">{okMsg}</div>
          )}
          <form onSubmit={submit} className="space-y-4 rounded-lg border border-border bg-card p-5">
            <div>
              <Label htmlFor="opp">Opportunity ID or URL slug *</Label>
              <Input
                id="opp"
                value={opportunityId}
                onChange={(e) => setOpportunityId(e.target.value)}
                placeholder="Paste the opportunity ID/slug from the listing"
                required
              />
            </div>
            <div>
              <Label>Reason *</Label>
              <Select value={reason} onValueChange={setReason}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fake">Fake opportunity</SelectItem>
                  <SelectItem value="payment">Suspicious payment request</SelectItem>
                  <SelectItem value="impersonation">Impersonation</SelectItem>
                  <SelectItem value="broken_link">Broken link</SelectItem>
                  <SelectItem value="expired">Expired</SelectItem>
                  <SelectItem value="incorrect">Incorrect details</SelectItem>
                  <SelectItem value="misleading">Misleading information</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="details">Details *</Label>
              <Textarea
                id="details"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Explain the issue (at least 10 characters)"
                required
              />
            </div>
            <div>
              <Label htmlFor="email">Contact email (optional)</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Do not include passwords or payment information. Reports are rate-limited.
            </p>
            <Button type="submit" disabled={saving || !session?.user}>
              {saving ? "Submitting…" : "Submit report"}
            </Button>
          </form>
        </div>
      </section>
    </>
  );
}
