import { createFileRoute } from "@tanstack/react-router";
import { PublicPage } from "@/components/public/public-page";
import { pageHead } from "@/lib/public-pages";
export const Route = createFileRoute("/sign-in")({
  head: () => pageHead("sign-in"),
  component: Page,
});
function Page() {
  return <PublicPage pageKey="sign-in" />;
}
