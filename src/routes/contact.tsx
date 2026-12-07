import { createFileRoute } from "@tanstack/react-router";
import { PublicPage } from "@/components/public/public-page";
import { pageHead } from "@/lib/public-pages";
export const Route = createFileRoute("/contact")({
  head: () => pageHead("contact"),
  component: Page,
});
function Page() {
  return <PublicPage pageKey="contact" />;
}
