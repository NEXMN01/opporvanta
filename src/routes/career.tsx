import { createFileRoute } from "@tanstack/react-router";
import { PublicPage } from "@/components/public/public-page";
import { pageHead } from "@/lib/public-pages";
export const Route = createFileRoute("/career")({
  head: () => pageHead("career"),
  component: Page,
});
function Page() {
  return <PublicPage pageKey="career" />;
}
