import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminFetch } from "@/lib/admin/client";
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

export const Route = createFileRoute("/admin/review")({ component: Page });

type Queue = {
  pending: Record<string, unknown>[];
  openReports: Record<string, unknown>[];
  actorRole: string;
};

function Page() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["admin-review"],
    queryFn: () => adminFetch<Queue>("review-queue"),
  });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Review queue</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review pending opportunities and resolve user reports. Verification records are stored and
          audit-logged.
        </p>
      </div>
      {notice && (
        <div className="rounded-md border border-primary/30 bg-accent p-3 text-sm">{notice}</div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}
      {q.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : q.error ? (
        <p className="text-sm text-destructive">{(q.error as Error).message}</p>
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Pending review opportunities</h2>
            {!q.data?.pending.length ? (
              <p className="text-sm text-muted-foreground">
                No opportunities are waiting for review.
              </p>
            ) : (
              q.data.pending.map((item) => (
                <PendingItem
                  key={String(item["id"])}
                  item={item}
                  onDone={async (msg) => {
                    setNotice(msg);
                    setError("");
                    await qc.invalidateQueries({ queryKey: ["admin-review"] });
                    await qc.invalidateQueries({ queryKey: ["admin-overview"] });
                  }}
                  onError={setError}
                />
              ))
            )}
          </section>
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Open reports</h2>
            {!q.data?.openReports.length ? (
              <p className="text-sm text-muted-foreground">No open reports.</p>
            ) : (
              q.data.openReports.map((item) => (
                <ReportItem
                  key={String(item["id"])}
                  item={item}
                  onDone={async (msg) => {
                    setNotice(msg);
                    setError("");
                    await qc.invalidateQueries({ queryKey: ["admin-review"] });
                    await qc.invalidateQueries({ queryKey: ["admin-overview"] });
                  }}
                  onError={setError}
                />
              ))
            )}
          </section>
        </>
      )}
    </div>
  );
}

function PendingItem({
  item,
  onDone,
  onError,
}: {
  item: Record<string, unknown>;
  onDone: (m: string) => void;
  onError: (m: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    status: "verified",
    sourceOrganization: String(item["organizationName"] || ""),
    originalUrl: String(item["sourceUrl"] || ""),
    dateChecked: new Date().toISOString().slice(0, 10),
    notes: "",
  });
  const mut = useMutation({
    mutationFn: () =>
      adminFetch("verify-opportunity", {
        opportunityId: item["id"],
        ...form,
        dateChecked: new Date(form.dateChecked).toISOString(),
      }),
    onSuccess: () => {
      setOpen(false);
      onDone(
        "Verification recorded. You can now publish the opportunity by setting its status to Published and adding the verification ID.",
      );
    },
    onError: (e: Error) => onError(e.message),
  });
  return (
    <div className="rounded-lg border border-border bg-card p-4 space-y-2">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-medium">{String(item["title"] || "Untitled")}</p>
          <p className="text-sm text-muted-foreground">
            {String(item["organizationName"] || "Not specified")} ·{" "}
            {String(item["category"] || "Not specified")}
          </p>
          <p className="text-xs text-muted-foreground break-all">
            Source: {String(item["sourceUrl"] || "Not specified")}
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => setOpen((v) => !v)}>
          {open ? "Close" : "Record verification"}
        </Button>
      </div>
      {open && (
        <div className="grid gap-3 border-t border-border pt-3 sm:grid-cols-2">
          <div>
            <Label>Source organization</Label>
            <Input
              value={form.sourceOrganization}
              onChange={(e) => setForm({ ...form, sourceOrganization: e.target.value })}
            />
          </div>
          <div>
            <Label>Original announcement URL</Label>
            <Input
              value={form.originalUrl}
              onChange={(e) => setForm({ ...form, originalUrl: e.target.value })}
            />
          </div>
          <div>
            <Label>Date checked</Label>
            <Input
              type="date"
              value={form.dateChecked}
              onChange={(e) => setForm({ ...form, dateChecked: e.target.value })}
            />
          </div>
          <div>
            <Label>Verification status</Label>
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="verified">Verified</SelectItem>
                <SelectItem value="under_review">Under review</SelectItem>
                <SelectItem value="unverified">Unverified</SelectItem>
                <SelectItem value="reported">Reported</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="sm:col-span-2">
            <Label>Notes</Label>
            <Textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <Button onClick={() => mut.mutate()} disabled={mut.isPending}>
              {mut.isPending ? "Saving…" : "Save verification record"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function ReportItem({
  item,
  onDone,
  onError,
}: {
  item: Record<string, unknown>;
  onDone: (m: string) => void;
  onError: (m: string) => void;
}) {
  const [decision, setDecision] = useState("dismissed");
  const [note, setNote] = useState("");
  const mut = useMutation({
    mutationFn: () => adminFetch("resolve-report", { reportId: item["id"], decision, note }),
    onSuccess: () => onDone("Report resolved."),
    onError: (e: Error) => onError(e.message),
  });
  return (
    <div className="rounded-lg border border-border bg-card p-4 space-y-3">
      <div>
        <p className="font-medium">Reason: {String(item["reason"] || "Not specified")}</p>
        <p className="text-sm text-muted-foreground">
          Opportunity ID: {String(item["opportunityId"] || "Not specified")}
        </p>
        <p className="text-sm mt-1 whitespace-pre-wrap">
          {String(item["details"] || "No details")}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label>Decision</Label>
          <Select value={decision} onValueChange={setDecision}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="valid_action_taken">Valid - action taken</SelectItem>
              <SelectItem value="valid_listing_updated">Valid - listing updated</SelectItem>
              <SelectItem value="invalid">Invalid / no action</SelectItem>
              <SelectItem value="duplicate">Duplicate</SelectItem>
              <SelectItem value="dismissed">Dismissed</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Resolution note</Label>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Record the decision"
          />
        </div>
      </div>
      <Button size="sm" onClick={() => mut.mutate()} disabled={mut.isPending || !note.trim()}>
        {mut.isPending ? "Saving…" : "Resolve report"}
      </Button>
    </div>
  );
}
