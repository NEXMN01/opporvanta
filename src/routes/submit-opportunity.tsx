import { createFileRoute } from "@tanstack/react-router";
import { PublicPage } from "@/components/public/public-page";
import { pageHead } from "@/lib/public-pages";
export const Route = createFileRoute("/submit-opportunity")({
  head: () => pageHead("submit-opportunity"),
  component: Page,
});
function Page() {
  return <PublicPage pageKey="submit-opportunity" />;
}
