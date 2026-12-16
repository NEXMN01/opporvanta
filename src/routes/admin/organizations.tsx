import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { CrudPage } from "@/components/admin/crud-page";
export const Route = createFileRoute("/admin/organizations")({ component: Page });
function Page() {
  const { roles } = useAuth();
  const role = roles[0] || "";
  return (
    <CrudPage
      role={role}
      config={{
        collection: "organizations",
        title: "Organizations",
        description: "Manage organizations. Records are archived instead of permanently deleted.",
        archiveInstead: true,
        listColumns: [
          { key: "name", label: "Name" },
          { key: "country", label: "Country" },
          { key: "verificationStatus", label: "Verification" },
          { key: "publicationStatus", label: "Status" },
        ],
        fields: [
          { key: "name", label: "Name", required: true },
          { key: "website", label: "Website" },
          { key: "country", label: "Country" },
          { key: "description", label: "Description", type: "textarea" },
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
          {
            key: "publicationStatus",
            label: "Publication status",
            type: "select",
            options: [
              { value: "draft", label: "Draft" },
              { value: "published", label: "Published" },
              { value: "suspended", label: "Suspended" },
              { value: "archived", label: "Archived" },
            ],
          },
        ],
      }}
    />
  );
}
