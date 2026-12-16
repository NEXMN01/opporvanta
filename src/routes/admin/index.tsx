import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { adminFetch } from "@/lib/admin/client";
import { roleLabel } from "@/lib/admin/roles";

type Overview = {
  totalOpportunities: number;
  byStatus: Record<string, number>;
  pendingReviews: number;
  openReports: number;
  expiredPublished: number;
  recentAudit: Array<Record<string, unknown>>;
  actorRole: string;
};

export const Route = createFileRoute("/admin/")({ component: OverviewPage });

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-bold text-foreground">{value}</p>
    </div>
  );
}

function OverviewPage() {
  const q = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => adminFetch<Overview>("overview"),
  });
  if (q.isLoading) return <p className="text-sm text-muted-foreground">Loading overview…</p>;
  if (q.error || !q.data)
    return (
      <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
        {(q.error as Error)?.message || "Could not load overview."}
      </div>
    );
  const d = q.data;
  const statuses = ["published", "pending_review", "draft", "suspended", "expired", "archived"];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Overview</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Real numbers from the database. Zeros mean no records exist yet.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total opportunities" value={d.totalOpportunities} />
        <Stat label="Pending reviews" value={d.pendingReviews} />
        <Stat label="Open reports" value={d.openReports} />
        <Stat label="Published but past deadline" value={d.expiredPublished} />
      </div>
      <div className="rounded-lg border border-border bg-card p-4">
        <h2 className="font-semibold">Opportunities by status</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {statuses.map((s) => (
            <div
              key={s}
              className="flex items-center justify-between rounded-md bg-muted/40 px-3 py-2 text-sm"
            >
              <span className="capitalize">{s.replace(/_/g, " ")}</span>
              <span className="font-medium">{d.byStatus[s] || 0}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold">Recent audit activity</h2>
          {d.actorRole === "super_admin" && (
            <Link to="/admin/audit-logs" className="text-sm text-primary hover:underline">
              View all
            </Link>
          )}
        </div>
        {d.recentAudit.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No audit activity recorded yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-3">When</th>
                  <th className="py-2 pr-3">Actor</th>
                  <th className="py-2 pr-3">Action</th>
                  <th className="py-2">Summary</th>
                </tr>
              </thead>
              <tbody>
                {d.recentAudit.map((a, i) => (
                  <tr key={i} className="border-b last:border-0">
                    <td className="py-2 pr-3 whitespace-nowrap">
                      {String(a["createdAt"] || "")
                        .replace("T", " ")
                        .slice(0, 19)}
                    </td>
                    <td className="py-2 pr-3">{String(a["actorEmail"] || "")}</td>
                    <td className="py-2 pr-3">{String(a["action"] || "")}</td>
                    <td className="py-2">{String(a["summary"] || "")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        Signed in as {roleLabel(d.actorRole)}. Actions are limited by role and recorded in the audit
        log.
      </p>
    </div>
  );
}
