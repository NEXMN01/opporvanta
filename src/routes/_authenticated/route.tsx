import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { firebase } from "@/integrations/firebase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data } = await firebase.auth.getUser();
    if (!data.user) throw redirect({ to: "/sign-in", search: { redirect: location.href } });
  },
  component: () => <Outlet />,
});
