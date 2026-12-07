import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
export function SearchForm({ initialQuery = "" }: { initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const navigate = useNavigate();
  return (
    <form
      className="opportunity-search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        void navigate({ to: "/opportunities", search: { q: query.trim() } });
      }}
    >
      <Search size={20} aria-hidden="true" />
      <label htmlFor="opportunity-query" className="sr-only">
        Search opportunities
      </label>
      <input
        id="opportunity-query"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Job title, scholarship, keyword…"
      />
      <Button type="submit">
        Search <ArrowRight />
      </Button>
    </form>
  );
}
