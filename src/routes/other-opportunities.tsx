import { createFileRoute } from "@tanstack/react-router";
import { PublicPage } from "@/components/public/public-page";
import { pageHead } from "@/lib/public-pages";
export const Route = createFileRoute("/other-opportunities")({
  head: () => pageHead("other-opportunities"),
  component: Page,
});
function Page() {
  return <PublicPage pageKey="other-opportunities" />;
}
