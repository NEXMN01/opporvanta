import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchPublishedOpportunityBySlugOrId } from "@/lib/public-data";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Building2, ExternalLink, ShieldCheck, Flag } from "lucide-react";
import { useState } from "react";
import { ReportDialog } from "@/components/public/report-dialog";
import { SaveOpportunityButton } from "@/components/public/save-opportunity-button";

export const Route = createFileRoute("/opportunities/$id")({ component: Page });

function Row({ label, value }: { label: string; value: unknown }) {
  const text = Array.isArray(value)
    ? value.length
      ? value.join(", ")
      : ""
    : value == null
      ? ""
      : String(value);
  return (
    <div className="grid gap-1 border-b border-border py-3 sm:grid-cols-[180px_1fr]">
      <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
      <dd className="text-sm whitespace-pre-wrap break-words">
        {text.trim() ? text : "Not specified"}
      </dd>
    </div>
  );
}

function Page() {
  const { id } = Route.useParams();
  const q = useQuery({
    queryKey: ["public-opportunity", id],
    queryFn: () => fetchPublishedOpportunityBySlugOrId(id),
  });
  const item = q.data;
  const [reportOpen, setReportOpen] = useState(false);

  if (q.isLoading)
    return (
      <section className="site-container py-10">
        <p className="text-sm text-muted-foreground">Loading opportunity…</p>
      </section>
    );
  if (q.error || !item)
    return (
      <section className="site-container py-10">
        <h1 className="text-2xl font-bold">Opportunity not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This opportunity is not available or is not published.
        </p>
        <Link to="/opportunities" className="mt-4 inline-block text-primary hover:underline">
          Browse opportunities
        </Link>
      </section>
    );

  const verified = Boolean(item.latestVerificationId) && item.verificationStatus === "verified";
  const label = verified
    ? "Verified Source"
    : item.verificationStatus === "reported"
      ? "Reported"
      : item.verificationStatus === "under_review"
        ? "Under Review"
        : item.verificationStatus === "unverified" || !item.latestVerificationId
          ? "Unverified"
          : "Under Review";
  return (
    <>
      <section className="page-intro">
        <div className="site-container">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span>/</span>
            <Link to="/opportunities">Opportunities</Link>
            <span>/</span>
            <span>{item.title || "Opportunity"}</span>
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            <Badge variant="secondary" className="capitalize">
              {item.category || "Opportunity"}
            </Badge>
            {item.displayStatus && <Badge variant="outline">{item.displayStatus}</Badge>}
            <Badge variant={verified ? "default" : "outline"}>{label}</Badge>
          </div>
          <h1 className="mt-3">{item.title || "Untitled opportunity"}</h1>
          <p className="flex items-center gap-2 mt-2">
            <Building2 className="size-4" /> {item.organizationName || "Not specified"}
          </p>
        </div>
      </section>
      <section className="site-container page-content">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div>
            <p className="text-base leading-7 text-foreground">
              {item.shortDescription || "Not specified"}
            </p>
            <h2 className="mt-6 text-xl font-semibold">Description</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
              {item.description || "Not specified"}
            </p>
            <dl className="mt-6">
              <Row label="Eligibility" value={item.eligibility} />
              <Row label="Requirements" value={item.requirements} />
              <Row label="Education requirements" value={item.educationRequirements} />
              <Row label="Experience" value={item.experienceRequirements} />
              <Row label="Required documents" value={item.requiredDocuments} />
              <Row label="Benefits" value={item.benefits} />
              <Row label="Compensation / funding" value={item.compensation} />
              <Row label="Location / coverage" value={item.country || item.geographicCoverage} />
              <Row
                label="Work arrangement"
                value={(item.workArrangement || "").replace(/_/g, " ")}
              />
              <Row
                label="Opening date"
                value={item.openingDate ? new Date(item.openingDate).toLocaleDateString() : ""}
              />
              <Row
                label="Deadline"
                value={item.deadline ? new Date(item.deadline).toLocaleDateString() : ""}
              />
            </dl>
          </div>
          <aside className="space-y-4">
            <div className="rounded-lg border border-border bg-card p-4 space-y-3">
              <h2 className="font-semibold">Apply</h2>
              <p className="text-sm text-muted-foreground">
                Applications are made on the original provider's official platform. OPPORVANTA does
                not guarantee jobs, admission, or funding.
              </p>
              {item.officialApplicationUrl ? (
                <a
                  href={item.officialApplicationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                  Official application link <ExternalLink className="size-4" />
                </a>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Official application link: Not specified
                </p>
              )}
              {item.sourceUrl && (
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-input px-4 py-2 text-sm font-medium hover:bg-accent"
                >
                  Original source <ExternalLink className="size-4" />
                </a>
              )}
              <SaveOpportunityButton opportunityId={item.id} />
              <Button variant="outline" className="w-full" onClick={() => setReportOpen(true)}>
                <Flag className="size-4" /> Report issue
              </Button>
            </div>
            <div className="rounded-lg border border-border bg-card p-4 space-y-2">
              <h2 className="font-semibold flex items-center gap-2">
                <ShieldCheck className="size-4 text-primary" /> Verification
              </h2>
              <p className="text-sm">
                <span className="font-medium">Label:</span> {label}
              </p>
              {verified ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    Date checked:{" "}
                    {item.lastVerifiedAt
                      ? new Date(item.lastVerifiedAt).toLocaleDateString()
                      : "Not specified"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Source: {item.organizationName || "Not specified"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    A verified source means the original source was reviewed. It does not guarantee
                    every offer. Always confirm details on the official provider website.
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No recorded verification review is available for this listing. Check the official
                  source before applying.
                </p>
              )}
            </div>
          </aside>
        </div>
        <ReportDialog
          open={reportOpen}
          onOpenChange={setReportOpen}
          opportunityId={item.id}
          opportunityTitle={item.title || "Opportunity"}
        />
      </section>
    </>
  );
}
