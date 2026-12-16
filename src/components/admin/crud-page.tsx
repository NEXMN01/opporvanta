import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminFetch } from "@/lib/admin/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export type Field = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "select" | "date" | "boolean" | "number";
  options?: { value: string; label: string }[];
  required?: boolean;
  placeholder?: string;
  help?: string;
};
export type CrudConfig = {
  collection: string;
  title: string;
  description: string;
  fields: Field[];
  listColumns: {
    key: string;
    label: string;
    render?: (v: unknown, row: Record<string, unknown>) => string;
  }[];
  canDelete?: boolean;
  archiveInstead?: boolean;
  allowCreate?: boolean;
};

export function CrudPage({ config, role }: { config: CrudConfig; role: string }) {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [viewing, setViewing] = useState<Record<string, unknown> | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Record<string, unknown> | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const list = useQuery({
    queryKey: ["admin-list", config.collection, q, status, page],
    queryFn: () =>
      adminFetch<{
        items: Record<string, unknown>[];
        total: number;
        page: number;
        pageSize: number;
      }>("list", { collection: config.collection, q, status, page, pageSize: 20 }),
  });
  const save = useMutation({
    mutationFn: (values: Record<string, unknown>) =>
      adminFetch<{ id: string }>("save", {
        collection: config.collection,
        id: (editing?.["id"] as string) || undefined,
        values,
      }),
    onSuccess: async () => {
      setNotice("Saved.");
      setError("");
      setEditing(null);
      await qc.invalidateQueries({ queryKey: ["admin-list", config.collection] });
    },
    onError: (e: Error) => setError(e.message),
  });
  const del = useMutation({
    mutationFn: (id: string) => adminFetch("delete", { collection: config.collection, id }),
    onSuccess: async () => {
      setNotice(config.archiveInstead ? "Archived." : "Deleted.");
      setError("");
      setConfirmDelete(null);
      await qc.invalidateQueries({ queryKey: ["admin-list", config.collection] });
    },
    onError: (e: Error) => setError(e.message),
  });

  const canDelete =
    config.canDelete !== false &&
    (config.archiveInstead
      ? ["super_admin", "administrator", "editor"].includes(role)
      : ["super_admin", "administrator"].includes(role));
  const canCreate = config.allowCreate !== false;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{config.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{config.description}</p>
        </div>
        {canCreate && (
          <Button
            onClick={() => {
              setNotice("");
              setError("");
              setEditing({});
            }}
          >
            Create
          </Button>
        )}
      </div>
      {notice && (
        <div className="rounded-md border border-primary/30 bg-accent p-3 text-sm">{notice}</div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Input
          className="max-w-xs"
          placeholder="Search..."
          value={q}
          onChange={(e) => {
            setPage(1);
            setQ(e.target.value);
          }}
        />
        <Input
          className="max-w-[180px]"
          placeholder="Status filter"
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
        />
      </div>
      <div className="rounded-lg border border-border bg-card overflow-x-auto">
        {list.isLoading ? (
          <p className="p-4 text-sm text-muted-foreground">Loading…</p>
        ) : list.error ? (
          <p className="p-4 text-sm text-destructive">{(list.error as Error).message}</p>
        ) : !list.data?.items.length ? (
          <p className="p-4 text-sm text-muted-foreground">No records found.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                {config.listColumns.map((c) => (
                  <th key={c.key} className="px-3 py-2 font-medium">
                    {c.label}
                  </th>
                ))}
                <th className="px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.data.items.map((row) => (
                <tr key={String(row["id"])} className="border-b last:border-0 align-top">
                  {config.listColumns.map((c) => (
                    <td key={c.key} className="px-3 py-2">
                      {c.render ? c.render(row[c.key], row) : displayValue(row[c.key])}
                    </td>
                  ))}
                  <td className="px-3 py-2 whitespace-nowrap flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setViewing(row)}>
                      View
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setNotice("");
                        setError("");
                        setEditing(row);
                      }}
                    >
                      Edit
                    </Button>
                    {canDelete && (
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => {
                          setError("");
                          setConfirmDelete(row);
                        }}
                      >
                        {config.archiveInstead ? "Archive" : "Delete"}
                      </Button>
                    )}
                  </td>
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

      <Dialog
        open={!!viewing}
        onOpenChange={(o) => {
          if (!o) setViewing(null);
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Details</DialogTitle>
          </DialogHeader>
          {viewing && (
            <div className="space-y-2 text-sm">
              {config.fields.map((f) => (
                <div
                  key={f.key}
                  className="grid grid-cols-[160px_1fr] gap-2 border-b border-border py-2 last:border-0"
                >
                  <span className="font-medium text-muted-foreground">{f.label}</span>
                  <span className="break-words whitespace-pre-wrap">
                    {displayValue(viewing[f.key])}
                  </span>
                </div>
              ))}
              <div className="grid grid-cols-[160px_1fr] gap-2 py-2">
                <span className="font-medium text-muted-foreground">ID</span>
                <span className="break-all">{String(viewing["id"] || "")}</span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!editing}
        onOpenChange={(o) => {
          if (!o) setEditing(null);
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing?.["id"] ? "Edit" : "Create"} {config.title.replace(/s$/, "")}
            </DialogTitle>
          </DialogHeader>
          {editing && (
            <CrudForm
              key={String(editing["id"] || "new")}
              fields={config.fields}
              initial={editing}
              saving={save.isPending}
              onSave={(v) => save.mutate(v)}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!confirmDelete}
        onOpenChange={(o) => {
          if (!o) setConfirmDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {config.archiveInstead ? "Archive this item?" : "Delete this item?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {config.archiveInstead ? "This will archive" : "This will permanently delete"} "
              {String(
                confirmDelete?.["title"] ||
                  confirmDelete?.["name"] ||
                  confirmDelete?.["id"] ||
                  "this item",
              )}
              ".{" "}
              {config.archiveInstead
                ? "You can restore it later by changing its status."
                : "This cannot be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => confirmDelete && del.mutate(String(confirmDelete["id"]))}
            >
              {config.archiveInstead ? "Archive" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function displayValue(v: unknown): string {
  if (v === null || v === undefined || v === "") return "Not specified";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (Array.isArray(v)) return v.length ? v.join(", ") : "Not specified";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

function CrudForm({
  fields,
  initial,
  saving,
  onSave,
}: {
  fields: Field[];
  initial: Record<string, unknown>;
  saving: boolean;
  onSave: (v: Record<string, unknown>) => void;
}) {
  const [values, setValues] = useState<Record<string, unknown>>(() => {
    const v: Record<string, unknown> = {};
    for (const f of fields) {
      const raw = initial[f.key];
      if (f.type === "date" && typeof raw === "string") v[f.key] = raw.slice(0, 10);
      else v[f.key] = raw ?? (f.type === "boolean" ? false : "");
    }
    return v;
  });
  const [err, setErr] = useState("");
  function set(key: string, val: unknown) {
    setValues((p) => ({ ...p, [key]: val }));
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    for (const f of fields) {
      if (f.required && !String(values[f.key] ?? "").trim()) {
        setErr(`${f.label} is required.`);
        return;
      }
    }
    const out: Record<string, unknown> = { ...values };
    for (const f of fields) {
      if (f.type === "date" && out[f.key]) out[f.key] = new Date(String(out[f.key])).toISOString();
      if (f.type === "number" && out[f.key] !== "") out[f.key] = Number(out[f.key]);
    }
    onSave(out);
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      {err && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {err}
        </div>
      )}
      {fields.map((f) => (
        <div key={f.key}>
          <Label htmlFor={f.key}>
            {f.label}
            {f.required ? " *" : ""}
          </Label>
          {f.type === "textarea" ? (
            <Textarea
              id={f.key}
              value={String(values[f.key] ?? "")}
              onChange={(e) => set(f.key, e.target.value)}
              placeholder={f.placeholder}
            />
          ) : f.type === "select" ? (
            <Select value={String(values[f.key] ?? "")} onValueChange={(v) => set(f.key, v)}>
              <SelectTrigger id={f.key}>
                <SelectValue placeholder={f.placeholder || "Select..."} />
              </SelectTrigger>
              <SelectContent>
                {(f.options || []).map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : f.type === "boolean" ? (
            <div className="flex items-center gap-2 mt-1">
              <input
                id={f.key}
                type="checkbox"
                checked={Boolean(values[f.key])}
                onChange={(e) => set(f.key, e.target.checked)}
              />
              <span className="text-sm text-muted-foreground">{f.help || "Yes"}</span>
            </div>
          ) : (
            <Input
              id={f.key}
              type={f.type === "date" ? "date" : f.type === "number" ? "number" : "text"}
              value={String(values[f.key] ?? "")}
              onChange={(e) => set(f.key, e.target.value)}
              placeholder={f.placeholder}
            />
          )}
          {f.help && f.type !== "boolean" && (
            <p className="mt-1 text-xs text-muted-foreground">{f.help}</p>
          )}
        </div>
      ))}
      <div className="flex gap-2 justify-end">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </Button>
      </div>
    </form>
  );
}
