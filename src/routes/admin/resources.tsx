import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { CrudPage } from "@/components/admin/crud-page";
export const Route = createFileRoute("/admin/resources")({ component: Page });
function Page() {
  const { roles } = useAuth();
  const role = roles[0] || "";
  return (
    <CrudPage
      role={role}
      config={{
        collection: "resources",
        title: "Official resources",
        description: "Manage official resource directory entries.",
        listColumns: [
          { key: "name", label: "Name" },
          { key: "category", label: "Category" },
          { key: "publicationStatus", label: "Status" },
          { key: "verificationStatus", label: "Verification" },
        ],
        fields: [
          { key: "name", label: "Name", required: true },
          { key: "slug", label: "Slug" },
          { key: "category", label: "Category" },
          { key: "description", label: "Description", type: "textarea" },
          { key: "officialWebsite", label: "Official website", placeholder: "https://..." },
          { key: "careersUrl", label: "Careers URL" },
          { key: "scholarshipsUrl", label: "Scholarships URL" },
          {
            key: "publicationStatus",
            label: "Publication status",
            type: "select",
            options: [
              { value: "draft", label: "Draft" },
              { value: "pending_review", label: "Pending review" },
              { value: "published", label: "Published" },
              { value: "suspended", label: "Suspended" },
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
            key: "verificationStatus",
            label: "Verification status",
            type: "select",
            options: [
              { value: "unverified", label: "Unverified" },
              { value: "under_review", label: "Under review" },
              { value: "verified", label: "Verified" },
              { value: "reported", label: "Reported" },
            ],
          },
        ],
      }}
    />
  );
}
