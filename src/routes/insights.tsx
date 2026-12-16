import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { publicFetch } from "@/lib/public-api";
import { pageHead } from "@/lib/public-pages";

type Insights = {
  openCount: number;
  closingSoonCount: number;
  byCategory: Record<string, number>;
  verifiedCount: number;
  publishedCount: number;
  verificationRate: number;
  reportsReceived: number;
  reportsResolved: number;
  lastUpdate: string | null;
};

export const Route = createFileRoute("/insights")({
  head: () => pageHead("insights"),
  component: Page,
});

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </div>
  );
}

function Page() {
  const q = useQuery({
    queryKey: ["public-insights"],
    queryFn: () => publicFetch<Insights>("public-insights"),
  });
  const d = q.data;
  const cats = d ? Object.entries(d.byCategory).sort((a, b) => b[1] - a[1]) : [];
  const max = cats.length ? Math.max(...cats.map((c) => c[1]), 1) : 1;
  return (
    <>
      <section className="page-intro">
        <div className="site-container">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Opportunity Insights</span>
          </div>
          <span className="eyebrow">PUBLIC DASHBOARD</span>
          <h1>Opportunity Insights</h1>
          <p>
            Real aggregate numbers from published opportunity records. No personal user data is
            shown.
          </p>
        </div>
      </section>
      <section className="site-container page-content">
        {q.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading insights…</p>
        ) : q.error || !d ? (
          <p role="alert" className="text-sm text-destructive">
            {(q.error as Error)?.message || "Could not load insights."}
          </p>
        ) : (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Stat label="Open published opportunities" value={d.openCount} />
              <Stat label="Closing in next 7 days" value={d.closingSoonCount} />
              <Stat
                label="Listings with recorded verification review"
                value={`${d.verifiedCount} of ${d.publishedCount} (${d.verificationRate}%)`}
              />
              <Stat
                label="Reports received / resolved"
                value={`${d.reportsReceived} / ${d.reportsResolved}`}
              />
            </div>
            <div className="rounded-lg border border-border bg-card p-4">
              <h2 className="text-lg font-semibold">Open opportunities by category</h2>
              {cats.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  No published open opportunities yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {cats.map(([name, count]) => (
                    <div key={name}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="capitalize">{name}</span>
                        <span>{count}</span>
                      </div>
                      <div
                        className="h-3 rounded bg-muted overflow-hidden"
                        role="img"
                        aria-label={`${name}: ${count}`}
                      >
                        <div
                          className="h-full bg-primary"
                          style={{ width: `${(count / max) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                  <p className="text-xs text-muted-foreground">
                    Chart shows real counts by category (text alternative:{" "}
                    {cats.map(([n, c]) => `${n} ${c}`).join(", ")}).
                  </p>
                </div>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              Last update:{" "}
              {d.lastUpdate ? new Date(d.lastUpdate).toLocaleString() : "No updates yet"}
            </p>
            <p className="text-xs text-muted-foreground">
              Only aggregate counts are shown. No private user data, emails, drafts, or report
              contents are exposed.
            </p>
          </div>
        )}
      </section>
    </>
  );
}
