import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchPublishedOpportunities, type PublicOpportunity } from "@/lib/public-data";
import { SearchForm } from "./search-form";
import { OpportunityCard } from "./opportunity-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ShieldCheck } from "lucide-react";

export function OpportunitiesExplorer({
  fixedCategory,
  initialQuery = "",
}: {
  fixedCategory?: string;
  initialQuery?: string;
}) {
  const navigate = useNavigate();
  const [q, setQ] = useState(initialQuery);
  const [country, setCountry] = useState("");
  const [category, setCategory] = useState(fixedCategory || "");
  const [workArrangement, setWorkArrangement] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const query = useQuery({
    queryKey: ["public-opportunities"],
    queryFn: fetchPublishedOpportunities,
  });

  const filtered = useMemo(() => {
    let items = (query.data ?? []).slice();
    if (fixedCategory)
      items = items.filter((i) =>
        fixedCategory === "other"
          ? !["jobs", "scholarships", "internships", "fellowships", "grants"].includes(
              String(i.category || "").toLowerCase(),
            )
          : String(i.category || "").toLowerCase() === fixedCategory,
      );
    const ql = q.trim().toLowerCase();
    if (ql)
      items = items.filter((i) =>
        `${i.title || ""} ${i.organizationName || ""} ${i.shortDescription || ""} ${i.description || ""} ${i.country || ""}`
          .toLowerCase()
          .includes(ql),
      );
    if (category && !fixedCategory)
      items = items.filter((i) =>
        category === "other"
          ? !["jobs", "scholarships", "internships", "fellowships", "grants"].includes(
              String(i.category || "").toLowerCase(),
            )
          : String(i.category || "").toLowerCase() === category,
      );
    if (country.trim())
      items = items.filter((i) =>
        String(i.country || "")
          .toLowerCase()
          .includes(country.trim().toLowerCase()),
      );
    if (workArrangement)
      items = items.filter((i) => String(i.workArrangement || "") === workArrangement);
    if (sort === "deadline")
      items.sort((a, b) =>
        String(a.deadline || "9999").localeCompare(String(b.deadline || "9999")),
      );
    else
      items.sort((a, b) =>
        String(b.publishedAt || b.openingDate || "").localeCompare(
          String(a.publishedAt || a.openingDate || ""),
        ),
      );
    return items;
  }, [query.data, q, country, category, workArrangement, sort, fixedCategory]);

  const total = filtered.length;
  const items = filtered.slice((page - 1) * pageSize, page * pageSize);

  function applySearch(value: string) {
    setQ(value);
    setPage(1);
    void navigate({
      to: ".",
      search: (prev: Record<string, unknown>) => ({ ...prev, q: value || undefined }),
    });
  }
  function clear() {
    setQ("");
    setCountry("");
    setWorkArrangement("");
    setSort("newest");
    setPage(1);
    if (!fixedCategory) setCategory("");
    void navigate({ to: ".", search: {} });
  }

  return (
    <div className="space-y-5">
      <SearchForm initialQuery={q} onSearch={applySearch} />
      <div className="grid gap-3 rounded-lg border border-border bg-card p-4 md:grid-cols-4">
        {!fixedCategory && (
          <Select
            value={category || "all"}
            onValueChange={(v) => {
              setPage(1);
              setCategory(v === "all" ? "" : v);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              <SelectItem value="jobs">Jobs</SelectItem>
              <SelectItem value="scholarships">Scholarships</SelectItem>
              <SelectItem value="internships">Internships</SelectItem>
              <SelectItem value="fellowships">Fellowships</SelectItem>
              <SelectItem value="grants">Grants</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        )}
        <Input
          placeholder="Country"
          value={country}
          onChange={(e) => {
            setPage(1);
            setCountry(e.target.value);
          }}
        />
        <Select
          value={workArrangement || "all"}
          onValueChange={(v) => {
            setPage(1);
            setWorkArrangement(v === "all" ? "" : v);
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="Work arrangement" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any arrangement</SelectItem>
            <SelectItem value="remote">Remote</SelectItem>
            <SelectItem value="hybrid">Hybrid</SelectItem>
            <SelectItem value="on_site">On-site</SelectItem>
            <SelectItem value="not_specified">Not specified</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={sort}
          onValueChange={(v) => {
            setPage(1);
            setSort(v);
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="Sort" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest</SelectItem>
            <SelectItem value="deadline">Deadline soonest</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm text-muted-foreground">
          {total} published opportunit{total === 1 ? "y" : "ies"}
        </span>
        <Button variant="link" className="px-0" onClick={clear}>
          Clear filters
        </Button>
      </div>

      {query.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading opportunities…</p>
      ) : query.error ? (
        <p className="text-sm text-destructive" role="alert">
          {(query.error as Error).message}
        </p>
      ) : items.length === 0 ? (
        <div className="empty-opportunities">
          <div>
            <h3>{q ? `No published results for "${q}"` : "No published opportunities yet"}</h3>
            <p>
              Listings appear here only after source review and publication. Try clearing filters.
            </p>
          </div>
          <span className="status-label">NO PUBLISHED RESULTS</span>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <OpportunityCard key={item.id} item={item} />
          ))}
        </div>
      )}

      {total > pageSize && (
        <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
          <span>
            Page {page} of {Math.max(1, Math.ceil(total / pageSize))}
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page * pageSize >= total}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
      <p className="source-note">
        <ShieldCheck size={17} /> Always review the original source and apply through the official
        provider.
      </p>
    </div>
  );
}
