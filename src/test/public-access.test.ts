import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { routeTree } from "@/routeTree.gen";

describe("Public browsing does not require registration", () => {
  const paths = [
    "/",
    "/opportunities",
    "/jobs",
    "/scholarships",
    "/internships",
    "/fellowships",
    "/grants",
    "/other-opportunities",
    "/resources",
    "/learning",
    "/career",
    "/about",
    "/contact",
    "/privacy",
    "/terms",
    "/disclaimer",
    "/help",
  ];
  it.each(paths)("allows signed-out visitors to load %s", async (path) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    await router.navigate({ href: path });
    await router.load();
    expect(router.state.location.pathname).toBe(path);
    expect(router.state.matches.at(-1)?.status).toBe("success");
    expect(router.state.matches.some((match) => match.routeId.includes("_authenticated"))).toBe(
      false,
    );
  });
});
