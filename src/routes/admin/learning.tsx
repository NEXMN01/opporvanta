import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";
import { CrudPage } from "@/components/admin/crud-page";
export const Route = createFileRoute("/admin/learning")({ component: Page });
function Page() {
  const { roles } = useAuth();
  const role = roles[0] || "";
  return (
    <div className="space-y-10">
      <CrudPage
        role={role}
        config={{
          collection: "learningPlatforms",
          title: "Learning platforms",
          description: "Manage learning platforms.",
          listColumns: [
            { key: "name", label: "Name" },
            { key: "url", label: "URL" },
            { key: "publicationStatus", label: "Status" },
          ],
          fields: [
            { key: "name", label: "Name", required: true },
            { key: "url", label: "Website URL" },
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
          collection: "courses",
          title: "Courses",
          description: "Manage courses and learning resources.",
          listColumns: [
            { key: "title", label: "Title" },
            { key: "provider", label: "Provider" },
            { key: "publicationStatus", label: "Status" },
          ],
          fields: [
            { key: "title", label: "Title", required: true },
            { key: "provider", label: "Provider" },
            { key: "url", label: "Course URL" },
            { key: "level", label: "Level" },
            { key: "duration", label: "Duration" },
            { key: "cost", label: "Cost" },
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
          collection: "educationalVideos",
          title: "Educational videos",
          description: "Manage educational video references (external links only).",
          listColumns: [
            { key: "title", label: "Title" },
            { key: "provider", label: "Provider" },
            { key: "publicationStatus", label: "Status" },
          ],
          fields: [
            { key: "title", label: "Title", required: true },
            { key: "provider", label: "Provider/platform" },
            { key: "url", label: "Video URL" },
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
    </div>
  );
}
