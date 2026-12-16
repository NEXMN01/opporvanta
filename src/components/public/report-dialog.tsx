import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { submitOpportunityReport } from "@/lib/public-data";
import { Link } from "@tanstack/react-router";

export function ReportDialog({
  open,
  onOpenChange,
  opportunityId,
  opportunityTitle,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  opportunityId: string;
  opportunityTitle: string;
}) {
  const { session } = useAuth();
  const [reason, setReason] = useState("incorrect");
  const [details, setDetails] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!session?.user) {
      setError("Please sign in to report an issue.");
      return;
    }
    setSaving(true);
    try {
      await submitOpportunityReport({
        opportunityId,
        reason,
        details,
        reporterId: session.user.uid,
        email: session.user.email || undefined,
      });
      setDone(true);
      setDetails("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit report.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) {
          setDone(false);
          setError("");
        }
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Report an issue</DialogTitle>
          <DialogDescription>
            Report a problem with “{opportunityTitle}”. Reports are reviewed by admins. Do not
            include passwords or payment details.
          </DialogDescription>
        </DialogHeader>
        {!session?.user ? (
          <div className="space-y-3 text-sm">
            <p>You need an account to submit a report.</p>
            <Link to="/sign-in" className="text-primary hover:underline">
              Sign in
            </Link>
          </div>
        ) : done ? (
          <div className="rounded-md border border-primary/30 bg-accent p-3 text-sm">
            Report submitted. An admin will review it. This does not mean the report has already
            been resolved.
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
              >
                {error}
              </div>
            )}
            <div>
              <Label>Reason</Label>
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
              <Label htmlFor="report-details">Details</Label>
              <Textarea
                id="report-details"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Explain the issue (at least 10 characters)"
                required
              />
            </div>
            <Button type="submit" disabled={saving}>
              {saving ? "Submitting…" : "Submit report"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
