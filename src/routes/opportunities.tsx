import { createFileRoute } from "@tanstack/react-router";
import { PublicPage } from "@/components/public/public-page";
import { pageHead } from "@/lib/public-pages";
export const Route = createFileRoute("/opportunities")({
  validateSearch: (search: Record<string, unknown>): { q?: string } =>
    typeof search["q"] === "string" ? { q: search["q"] } : {},
  head: () => pageHead("opportunities"),
  component: Page,
});
function Page() {
  const { q } = Route.useSearch();
  return <PublicPage pageKey="opportunities" query={q ?? ""} />;
}
