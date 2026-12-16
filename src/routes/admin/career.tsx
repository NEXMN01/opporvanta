import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { CrudPage } from "@/components/admin/crud-page";
export const Route = createFileRoute("/admin/career")({ component: Page });
function Page() {
  const { roles } = useAuth();
  const role = roles[0] || "";
  return (
    <div className="space-y-10">
      <CrudPage
        role={role}
        config={{
          collection: "careerGuides",
          title: "Career guides",
          description: "Manage career guidance content.",
          listColumns: [
            { key: "title", label: "Title" },
            { key: "publicationStatus", label: "Status" },
          ],
          fields: [
            { key: "title", label: "Title", required: true },
            { key: "slug", label: "Slug" },
            { key: "summary", label: "Summary", type: "textarea" },
            { key: "content", label: "Content", type: "textarea" },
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
          collection: "careerTemplates",
          title: "Career templates",
          description: "Manage career templates (metadata/links only).",
          listColumns: [
            { key: "title", label: "Title" },
            { key: "publicationStatus", label: "Status" },
          ],
          fields: [
            { key: "title", label: "Title", required: true },
            { key: "description", label: "Description", type: "textarea" },
            { key: "url", label: "Template URL / reference" },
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
          collection: "careerArticles",
          title: "Articles",
          description: "Manage career/articles content.",
          listColumns: [
            { key: "title", label: "Title" },
            { key: "publicationStatus", label: "Status" },
          ],
          fields: [
            { key: "title", label: "Title", required: true },
            { key: "slug", label: "Slug" },
            { key: "summary", label: "Summary", type: "textarea" },
            { key: "content", label: "Content", type: "textarea" },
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
    </div>
  );
}
