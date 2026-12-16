import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { CrudPage } from "@/components/admin/crud-page";
export const Route = createFileRoute("/admin/settings")({ component: Page });
function Page() {
  const { roles } = useAuth();
  const role = roles[0] || "";
  return (
    <CrudPage
      role={role}
      config={{
        collection: "siteSettings",
        title: "Site settings",
        description:
          "Manage public site settings. Only public-safe settings should be marked public-readable by rules.",
        listColumns: [
          { key: "id", label: "Key" },
          { key: "title", label: "Title" },
          { key: "updatedAt", label: "Updated" },
        ],
        allowCreate: true,
        fields: [
          { key: "title", label: "Title", required: true },
          { key: "value", label: "Value / content", type: "textarea" },
          { key: "notes", label: "Internal notes", type: "textarea" },
        ],
      }}
    />
  );
}
