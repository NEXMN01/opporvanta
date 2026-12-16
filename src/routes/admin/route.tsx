import {
  createFileRoute,
  Outlet,
  redirect,
  Link,
  useLocation,
  useNavigate,
} from "@tanstack/react-router";
import { useState } from "react";
import {
  LayoutDashboard,
  Briefcase,
  Building2,
  BookOpen,
  Users,
  ShieldCheck,
  ClipboardList,
  Settings,
  LogOut,
  Menu,
  X,
  FileText,
  GraduationCap,
  Map,
  FolderTree,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { isAdminRole, roleLabel } from "@/lib/admin/roles";
import { signOut } from "firebase/auth";
import { requireFirebase } from "@/lib/firebase-account";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/admin")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    // client guard for UX; real enforcement is server-side in API handlers and Firestore rules
    const { waitForAuthUser, getFirebaseRoles } = await import("@/lib/firebase-account");
    const user = await waitForAuthUser();
    if (!user) throw redirect({ to: "/sign-in", search: { redirect: location.href } });
    const roles = await getFirebaseRoles(user);
    const role = roles[0];
    if (!isAdminRole(role)) {
      return { adminRole: null as string | null, denied: true };
    }
    return { adminRole: role as string, denied: false };
  },
  component: AdminLayout,
});

const navItems = [
  {
    to: "/admin",
    label: "Overview",
    icon: LayoutDashboard,
    roles: ["super_admin", "administrator", "editor", "opportunity_reviewer"],
  },
  {
    to: "/admin/opportunities",
    label: "Opportunities",
    icon: Briefcase,
    roles: ["super_admin", "administrator", "editor", "opportunity_reviewer"],
  },
  {
    to: "/admin/review",
    label: "Review queue",
    icon: ShieldCheck,
    roles: ["super_admin", "administrator", "opportunity_reviewer"],
  },
  {
    to: "/admin/organizations",
    label: "Organizations",
    icon: Building2,
    roles: ["super_admin", "administrator"],
  },
  {
    to: "/admin/categories",
    label: "Categories",
    icon: FolderTree,
    roles: ["super_admin", "administrator", "editor"],
  },
  {
    to: "/admin/resources",
    label: "Resources",
    icon: BookOpen,
    roles: ["super_admin", "administrator", "editor"],
  },
  {
    to: "/admin/learning",
    label: "Learning",
    icon: GraduationCap,
    roles: ["super_admin", "administrator", "editor"],
  },
  {
    to: "/admin/career",
    label: "Career content",
    icon: FileText,
    roles: ["super_admin", "administrator", "editor"],
  },
  {
    to: "/admin/roadmaps",
    label: "Roadmaps",
    icon: Map,
    roles: ["super_admin", "administrator", "editor"],
  },
  { to: "/admin/users", label: "Users", icon: Users, roles: ["super_admin"] },
  { to: "/admin/audit-logs", label: "Audit logs", icon: ClipboardList, roles: ["super_admin"] },
  {
    to: "/admin/settings",
    label: "Site settings",
    icon: Settings,
    roles: ["super_admin", "administrator"],
  },
] as const;

function AdminLayout() {
  const { session } = useAuth();
  const { adminRole, denied } = Route.useRouteContext();
  const role = adminRole || "registered_user";
  const location = useLocation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const items = navItems.filter((i) => (i.roles as readonly string[]).includes(role));

  async function onSignOut() {
    await qc.cancelQueries();
    qc.clear();
    await signOut(requireFirebase().auth);
    await navigate({ to: "/sign-in", replace: true });
  }

  if (denied) {
    return (
      <section className="site-container py-16">
        <div className="mx-auto max-w-lg rounded-lg border border-border bg-card p-8 text-center">
          <h1 className="text-2xl font-bold">Access denied</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Your account does not have permission to access the admin area.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/dashboard"
              className="inline-flex items-center rounded-md border border-input px-4 py-2 text-sm font-medium"
            >
              Go to My account
            </Link>
            <Link
              to="/"
              className="inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
            >
              Home
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const crumbs = location.pathname.split("/").filter(Boolean);
  return (
    <div className="min-h-[70vh] border-b border-border">
      <div className="site-container py-4 flex items-center justify-between gap-4 border-b border-border">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Open menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X /> : <Menu />}
          </Button>
          <div>
            <p className="text-xs font-semibold tracking-wide text-primary">OPPORVANTA ADMIN</p>
            <p className="text-sm text-muted-foreground">
              {session?.user.email} · {roleLabel(role)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/dashboard" className="text-sm text-muted-foreground hover:text-foreground">
            My account
          </Link>
          <Button variant="outline" size="sm" onClick={onSignOut}>
            <LogOut className="size-4" /> Sign out
          </Button>
        </div>
      </div>
      <div className="site-container py-2 text-xs text-muted-foreground">
        {crumbs.map((c, i) => (
          <span key={i}>
            {i > 0 ? " / " : ""}
            {c.replace(/-/g, " ")}
          </span>
        ))}
      </div>
      <div className="site-container grid gap-6 pb-10 md:grid-cols-[240px_minmax(0,1fr)]">
        <aside
          className={
            (open ? "block" : "hidden") +
            " md:block rounded-lg border border-border bg-card p-3 h-fit"
          }
        >
          <nav className="grid gap-1" aria-label="Admin navigation">
            {items.map((item) => {
              const Icon = item.icon;
              const active =
                location.pathname === item.to ||
                (item.to !== "/admin" && location.pathname.startsWith(item.to));
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className={
                    "flex items-center gap-2 rounded-md px-3 py-2 text-sm " +
                    (active
                      ? "bg-accent text-foreground font-medium"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground")
                  }
                >
                  <Icon className="size-4" /> {item.label}
                </Link>
              );
            })}
          </nav>
          <p className="mt-4 px-3 text-xs text-muted-foreground">
            Menu shows allowed areas. Access is enforced by server checks and Firestore rules.
          </p>
        </aside>
        <main className="min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
