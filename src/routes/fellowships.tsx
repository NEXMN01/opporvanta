import { createFileRoute } from "@tanstack/react-router";
import { PublicPage } from "@/components/public/public-page";
import { pageHead } from "@/lib/public-pages";
export const Route = createFileRoute("/fellowships")({
  head: () => pageHead("fellowships"),
  component: Page,
});
function Page() {
  return <PublicPage pageKey="fellowships" />;
}
