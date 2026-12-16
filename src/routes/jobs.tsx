import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead, pageDefinitions } from "@/lib/public-pages";
import { OpportunitiesExplorer } from "@/components/public/opportunities-explorer";

export const Route = createFileRoute("/jobs")({
  validateSearch: (search: Record<string, unknown>): { q?: string } =>
    typeof search["q"] === "string" ? { q: search["q"] } : {},
  head: () => pageHead("jobs"),
  component: Page,
});
function Page() {
  const { q } = Route.useSearch();
  const page = pageDefinitions.jobs;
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
        <OpportunitiesExplorer fixedCategory="jobs" initialQuery={q ?? ""} />
      </section>
    </>
  );
}
