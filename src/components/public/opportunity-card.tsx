import { Link } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { Calendar, MapPin, Building2, BadgeCheck } from "lucide-react";

export type PublicOpportunity = {
  id: string;
  title?: string;
  slug?: string;
  organizationName?: string;
  category?: string;
  country?: string;
  shortDescription?: string;
  deadline?: string;
  workArrangement?: string;
  displayStatus?: string;
  verificationStatus?: string;
  latestVerificationId?: string;
  featured?: boolean;
};

export function OpportunityCard({ item }: { item: PublicOpportunity }) {
  const verified = Boolean(item.latestVerificationId) && item.verificationStatus === "verified";
  return (
    <article className="rounded-lg border border-border bg-card p-5 shadow-sm flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary" className="capitalize">
          {item.category || "Opportunity"}
        </Badge>
        {item.displayStatus && (
          <Badge variant={item.displayStatus === "Closing Soon" ? "default" : "outline"}>
            {item.displayStatus}
          </Badge>
        )}
        {item.featured && <Badge variant="outline">Featured</Badge>}
      </div>
      <div>
        <h3 className="text-lg font-semibold leading-snug">
          <Link
            to="/opportunities/$id"
            params={{ id: item.slug || item.id }}
            className="hover:text-primary"
          >
            {item.title || "Untitled opportunity"}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-muted-foreground flex items-center gap-1">
          <Building2 className="size-4" /> {item.organizationName || "Not specified"}
        </p>
      </div>
      <p className="text-sm text-muted-foreground line-clamp-3">
        {item.shortDescription || "No summary provided."}
      </p>
      <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <MapPin className="size-3.5" />
          {item.country || "Not specified"}
        </span>
        <span className="inline-flex items-center gap-1">
          <Calendar className="size-3.5" />
          Deadline: {item.deadline ? new Date(item.deadline).toLocaleDateString() : "Not specified"}
        </span>
        {verified && (
          <span className="inline-flex items-center gap-1 text-primary">
            <BadgeCheck className="size-3.5" />
            Verified source
          </span>
        )}
      </div>
    </article>
  );
}
