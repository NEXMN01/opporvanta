import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { CrudPage } from "@/components/admin/crud-page";
export const Route = createFileRoute("/admin/categories")({ component: Page });
function Page() {
  const { roles } = useAuth();
  const role = roles[0] || "";
  return (
    <div className="space-y-10">
      <CrudPage
        role={role}
        config={{
          collection: "opportunityCategories",
          title: "Opportunity categories",
          description: "Manage opportunity categories used on public pages.",
          listColumns: [
            { key: "name", label: "Name" },
            { key: "slug", label: "Slug" },
            { key: "publicationStatus", label: "Status" },
          ],
          fields: [
            { key: "name", label: "Name", required: true },
            { key: "slug", label: "Slug" },
            { key: "description", label: "Description", type: "textarea" },
            {
              key: "publicationStatus",
              label: "Status",
              type: "select",
              options: [
                { value: "draft", label: "Draft" },
                { value: "published", label: "Published" },
              ],
            },
          ],
        }}
      />
      <CrudPage
        role={role}
        config={{
          collection: "resourceCategories",
          title: "Resource categories",
          description: "Manage official resource categories.",
          listColumns: [
            { key: "name", label: "Name" },
            { key: "slug", label: "Slug" },
            { key: "publicationStatus", label: "Status" },
          ],
          fields: [
            { key: "name", label: "Name", required: true },
            { key: "slug", label: "Slug" },
            { key: "description", label: "Description", type: "textarea" },
            {
              key: "publicationStatus",
              label: "Status",
              type: "select",
              options: [
                { value: "draft", label: "Draft" },
                { value: "published", label: "Published" },
              ],
            },
          ],
        }}
      />
    </div>
  );
}
