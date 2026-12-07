import { createFileRoute } from "@tanstack/react-router";
import { PublicPage } from "@/components/public/public-page";
import { pageHead } from "@/lib/public-pages";
export const Route = createFileRoute("/report-an-issue")({
  head: () => pageHead("report-an-issue"),
  component: Page,
});
function Page() {
  return <PublicPage pageKey="report-an-issue" />;
}
