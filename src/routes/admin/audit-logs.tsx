import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { adminFetch } from "@/lib/admin/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/admin/audit-logs")({ component: Page });

function Page() {
  const [q, setQ] = useState("");
  const [action, setAction] = useState("");
  const [targetType, setTargetType] = useState("");
  const [page, setPage] = useState(1);
  const list = useQuery({
    queryKey: ["admin-audit", q, action, targetType, page],
    queryFn: () =>
      adminFetch<{
        items: Record<string, unknown>[];
        total: number;
        page: number;
        pageSize: number;
      }>("audit-logs", { q, action, targetType, page, pageSize: 20 }),
  });
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Audit logs</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Read-only record of sensitive actions. Logs cannot be edited or deleted from this
          interface.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Input
          className="max-w-xs"
          placeholder="Search logs"
          value={q}
          onChange={(e) => {
            setPage(1);
            setQ(e.target.value);
          }}
        />
        <Input
          className="max-w-[180px]"
          placeholder="Action"
          value={action}
          onChange={(e) => {
            setPage(1);
            setAction(e.target.value);
          }}
        />
        <Input
          className="max-w-[180px]"
          placeholder="Target type"
          value={targetType}
          onChange={(e) => {
            setPage(1);
            setTargetType(e.target.value);
          }}
        />
      </div>
      <div className="rounded-lg border border-border bg-card overflow-x-auto">
        {list.isLoading ? (
          <p className="p-4 text-sm text-muted-foreground">Loading…</p>
        ) : list.error ? (
          <p className="p-4 text-sm text-destructive">{(list.error as Error).message}</p>
        ) : !list.data?.items.length ? (
          <p className="p-4 text-sm text-muted-foreground">No audit records found.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="px-3 py-2">When</th>
                <th className="px-3 py-2">Actor</th>
                <th className="px-3 py-2">Role</th>
                <th className="px-3 py-2">Action</th>
                <th className="px-3 py-2">Target</th>
                <th className="px-3 py-2">Summary</th>
              </tr>
            </thead>
            <tbody>
              {list.data.items.map((r, i) => (
                <tr key={i} className="border-b last:border-0 align-top">
                  <td className="px-3 py-2 whitespace-nowrap">
                    {String(r["createdAt"] || "")
                      .replace("T", " ")
                      .slice(0, 19)}
                  </td>
                  <td className="px-3 py-2">{String(r["actorEmail"] || "")}</td>
                  <td className="px-3 py-2">{String(r["actorRole"] || "")}</td>
                  <td className="px-3 py-2">{String(r["action"] || "")}</td>
                  <td className="px-3 py-2">
                    {String(r["targetType"] || "")} {String(r["targetId"] || "")}
                  </td>
                  <td className="px-3 py-2">{String(r["summary"] || "")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {list.data && (
        <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
          <span>{list.data.total} record(s)</span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <span>Page {list.data.page}</span>
            <Button
              size="sm"
              variant="outline"
              disabled={page * list.data.pageSize >= list.data.total}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
