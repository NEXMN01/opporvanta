import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { waitForAuthUser } from "@/lib/firebase-account";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const user = await waitForAuthUser();
    if (!user) throw redirect({ to: "/sign-in", search: { redirect: location.href } });
  },
  component: () => <Outlet />,
});
