import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/(routes)/resources/")({
  beforeLoad: ({ context: { session } }) => {
    if (session.type === "dancer") {
      throw redirect({ to: "/resources/blog" });
    }
    throw redirect({ to: "/resources/favorites" });
  },
});
