import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { CrudPage } from "@/components/admin/crud-page";
export const Route = createFileRoute("/admin/roadmaps")({ component: Page });
function Page() {
  const { roles } = useAuth();
  const role = roles[0] || "";
  return (
    <div className="space-y-10">
      <CrudPage
        role={role}
        config={{
          collection: "roadmaps",
          title: "Roadmaps",
          description: "Manage learning roadmaps.",
          listColumns: [
            { key: "title", label: "Title" },
            { key: "publicationStatus", label: "Status" },
          ],
          fields: [
            { key: "title", label: "Title", required: true },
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
            {
              key: "visibility",
              label: "Visibility",
              type: "select",
              options: [
                { value: "public", label: "Public" },
                { value: "private", label: "Private" },
              ],
            },
          ],
        }}
      />
      <CrudPage
        role={role}
        config={{
          collection: "roadmapStages",
          title: "Roadmap stages",
          description: "Manage stages belonging to roadmaps (set roadmap ID).",
          listColumns: [
            { key: "title", label: "Title" },
            { key: "roadmapId", label: "Roadmap ID" },
            { key: "order", label: "Order" },
          ],
          fields: [
            { key: "title", label: "Title", required: true },
            { key: "roadmapId", label: "Roadmap ID", required: true },
            { key: "order", label: "Order", type: "number" },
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
