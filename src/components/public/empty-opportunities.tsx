import { BriefcaseBusiness } from "lucide-react";
export function EmptyOpportunities({
  featured = false,
  query = "",
}: {
  featured?: boolean;
  query?: string;
}) {
  return (
    <div className="empty-opportunities">
      <span className="empty-icon">
        <BriefcaseBusiness size={25} />
      </span>
      <div>
        <h3>
          {query
            ? `No published results for “${query}”`
            : featured
              ? "Featured opportunities will appear here"
              : "Your next opportunity is on its way"}
        </h3>
        <p>
          {featured
            ? "Only administrator-selected listings will be featured."
            : "No opportunities have been published yet. Listings will appear after source review and publication."}
        </p>
      </div>
      <span className="status-label">NOT YET PUBLISHED</span>
    </div>
  );
}
