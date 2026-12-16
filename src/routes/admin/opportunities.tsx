import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { CrudPage } from "@/components/admin/crud-page";
export const Route = createFileRoute("/admin/opportunities")({ component: Page });
function Page() {
  const { roles } = useAuth();
  const role = roles[0] || "";
  return (
    <CrudPage
      role={role}
      config={{
        collection: "opportunities",
        title: "Opportunities",
        description:
          "Create, review, publish, or archive opportunities. Publishing requires a recorded verification review and source URLs.",
        archiveInstead: true,
        listColumns: [
          { key: "title", label: "Title" },
          { key: "organizationName", label: "Organization" },
          { key: "category", label: "Category" },
          { key: "publicationStatus", label: "Status" },
          { key: "verificationStatus", label: "Verification" },
        ],
        fields: [
          { key: "title", label: "Title", required: true },
          { key: "slug", label: "Slug", placeholder: "auto from title if blank" },
          { key: "organizationName", label: "Organization name", required: true },
          {
            key: "category",
            label: "Category",
            type: "select",
            required: true,
            options: [
              { value: "jobs", label: "Jobs" },
              { value: "scholarships", label: "Scholarships" },
              { value: "internships", label: "Internships" },
              { value: "fellowships", label: "Fellowships" },
              { value: "grants", label: "Grants" },
              { value: "other", label: "Other" },
            ],
          },
          { key: "country", label: "Country / location" },
          {
            key: "workArrangement",
            label: "Work arrangement",
            type: "select",
            options: [
              { value: "not_specified", label: "Not specified" },
              { value: "remote", label: "Remote" },
              { value: "hybrid", label: "Hybrid" },
              { value: "on_site", label: "On-site" },
            ],
          },
          { key: "shortDescription", label: "Short description", type: "textarea", required: true },
          { key: "description", label: "Full description", type: "textarea", required: true },
          {
            key: "eligibility",
            label: "Eligibility (one item per line or text)",
            type: "textarea",
          },
          { key: "benefits", label: "Benefits", type: "textarea" },
          { key: "deadline", label: "Deadline", type: "date" },
          { key: "openingDate", label: "Opening date", type: "date" },
          {
            key: "officialApplicationUrl",
            label: "Official application URL",
            required: true,
            placeholder: "https://...",
          },
          {
            key: "sourceUrl",
            label: "Original source/announcement URL",
            required: true,
            placeholder: "https://...",
          },
          {
            key: "publicationStatus",
            label: "Publication status",
            type: "select",
            required: true,
            options: [
              { value: "draft", label: "Draft" },
              { value: "pending_review", label: "Pending review" },
              { value: "published", label: "Published" },
              { value: "suspended", label: "Suspended" },
              { value: "expired", label: "Expired" },
            ],
          },
          {
            key: "visibility",
            label: "Visibility",
            type: "select",
            options: [
              { value: "public", label: "Public" },
              { value: "private", label: "Private" },
            ],
          },
          {
            key: "featured",
            label: "Featured",
            type: "boolean",
            help: "Show in featured section (only when published)",
          },
          {
            key: "latestVerificationId",
            label: "Verification record ID (required to publish)",
            placeholder: "Paste verification record ID after review",
            help: "Create/record verification in the Review queue first.",
          },
        ],
      }}
    />
  );
}
