import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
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
import { roleLabel } from "@/lib/admin/roles";

type UserRow = {
  uid: string;
  email: string;
  displayName: string;
  role: string;
  disabled: boolean;
  createdAt?: string;
  lastSignIn?: string | null;
};

export const Route = createFileRoute("/admin/users")({ component: Page });

function Page() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const list = useQuery({
    queryKey: ["admin-users", q, roleFilter, page],
    queryFn: () =>
      adminFetch<{
        items: UserRow[];
        total: number;
        page: number;
        pageSize: number;
        actorRole: string;
      }>("users", { q, role: roleFilter, page, pageSize: 20 }),
  });
  const setRole = useMutation({
    mutationFn: (payload: { uid: string; role: string }) => adminFetch("set-role", payload),
    onSuccess: async () => {
      setNotice("Role updated.");
      setError("");
      await qc.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (e: Error) => setError(e.message),
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">User management</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          View users and manage roles. Role changes are server-validated and audit-logged. Passwords
          and secrets are never shown.
        </p>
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
          placeholder="Search name/email/uid"
          value={q}
          onChange={(e) => {
            setPage(1);
            setQ(e.target.value);
          }}
        />
        <Select
          value={roleFilter}
          onValueChange={(v) => {
            setPage(1);
            setRoleFilter(v === "all" ? "" : v);
          }}
        >
          <SelectTrigger className="w-[220px]">
            <SelectValue placeholder="All roles" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All roles</SelectItem>
            {[
              "registered_user",
              "organization",
              "opportunity_reviewer",
              "editor",
              "administrator",
              "super_admin",
            ].map((r) => (
              <SelectItem key={r} value={r}>
                {roleLabel(r)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="rounded-lg border border-border bg-card overflow-x-auto">
        {list.isLoading ? (
          <p className="p-4 text-sm text-muted-foreground">Loading…</p>
        ) : list.error ? (
          <p className="p-4 text-sm text-destructive">{(list.error as Error).message}</p>
        ) : !list.data?.items.length ? (
          <p className="p-4 text-sm text-muted-foreground">No users found.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Email</th>
                <th className="px-3 py-2">Role</th>
                <th className="px-3 py-2">Created</th>
                <th className="px-3 py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {list.data.items.map((u) => (
                <UserRowItem
                  key={u.uid}
                  user={u}
                  actorRole={list.data!.actorRole}
                  onSave={(role) => setRole.mutate({ uid: u.uid, role })}
                  saving={setRole.isPending}
                />
              ))}
            </tbody>
          </table>
        )}
      </div>
      {list.data && (
        <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
          <span>{list.data.total} user(s)</span>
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

function UserRowItem({
  user,
  actorRole,
  onSave,
  saving,
}: {
  user: UserRow;
  actorRole: string;
  onSave: (role: string) => void;
  saving: boolean;
}) {
  const [role, setRole] = useState(user.role);
  const canAssignAdmin = actorRole === "super_admin";
  const options = [
    "registered_user",
    "organization",
    "opportunity_reviewer",
    "editor",
    ...(canAssignAdmin ? ["administrator", "super_admin"] : []),
  ];
  return (
    <tr className="border-b last:border-0 align-top">
      <td className="px-3 py-2">
        <div className="font-medium">{user.displayName || "Not specified"}</div>
        <div className="text-xs text-muted-foreground break-all">{user.uid}</div>
      </td>
      <td className="px-3 py-2 break-all">{user.email || "Not specified"}</td>
      <td className="px-3 py-2">
        <Select value={role} onValueChange={setRole}>
          <SelectTrigger className="w-[190px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map((r) => (
              <SelectItem key={r} value={r}>
                {roleLabel(r)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </td>
      <td className="px-3 py-2 whitespace-nowrap">
        {user.createdAt ? String(user.createdAt).slice(0, 10) : "Not specified"}
      </td>
      <td className="px-3 py-2">
        <Button
          size="sm"
          variant="outline"
          disabled={saving || role === user.role}
          onClick={() => onSave(role)}
        >
          Save role
        </Button>
      </td>
    </tr>
  );
}
