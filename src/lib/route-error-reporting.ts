import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";

export function useRouteErrorReporting(error: unknown) {
  const router = useRouter();
  useEffect(() => {
    console.error(error, {
      boundary: "tanstack_root_error_component",
      route: router.state.location.pathname,
    });
  }, [error, router]);
}
