import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead, pageDefinitions } from "@/lib/public-pages";
import { OpportunitiesExplorer } from "@/components/public/opportunities-explorer";
export const Route = createFileRoute("/other-opportunities")({
  validateSearch: (s: Record<string, unknown>): { q?: string } =>
    typeof s["q"] === "string" ? { q: s["q"] } : {},
  head: () => pageHead("other-opportunities"),
  component: Page,
});
function Page() {
  const { q } = Route.useSearch();
  const page = pageDefinitions["other-opportunities"];
  return (
    <>
      <section className="page-intro">
        <div className="site-container">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>{page.title}</span>
          </div>
          <span className="eyebrow">{page.eyebrow}</span>
          <h1>{page.title}</h1>
          <p>{page.description}</p>
        </div>
      </section>
      <section className="site-container page-content">
        <OpportunitiesExplorer fixedCategory="other" initialQuery={q ?? ""} />
      </section>
    </>
  );
}
