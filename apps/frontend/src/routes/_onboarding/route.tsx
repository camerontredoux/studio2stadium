import { AuthLayout } from "@/components/layouts/auth-layout";
import { organizerRedirect } from "@/features/org/lib/org-destination";
import { Spinner } from "@/components/ui/spinner";
import {
  consumeLostSessionReason,
  queries,
  SessionNetworkError,
} from "@/lib/session";
import {
  createFileRoute,
  Outlet,
  redirect,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import posthog from "posthog-js";

export const Route = createFileRoute("/_onboarding")({
  beforeLoad: async ({ context, location }) => {
    try {
      const session = await context.queryClient.ensureQueryData(
        queries.session(),
      );

      if (!session) {
        throw redirect({
          to: "/login",
          search: { redirect: location.href, reason: consumeLostSessionReason() },
        });
      }

      // Onboarding builds a dancer or school profile, which an Organizer
      // account never has: it goes to its Org instead.
      const organizer = organizerRedirect(session, location.pathname);
      if (organizer) throw redirect({ ...organizer, replace: true });

      if (session.verified && session.profileId) {
        throw redirect({
          to: session.type === "dancer" ? "/checkout" : "/feed",
          replace: true,
        });
      }

      const { id, firstName, lastName, displayEmail } = session
      posthog.identify(
        id, { email: displayEmail, name: `${firstName} ${lastName}`},
      )

      // Schools with an application should go to settings/application
      if (session.type === "school") {
        const application = await context.queryClient.ensureQueryData(
          queries.application(true),
        );

        if (application?.id) {
          throw redirect({
            to: "/settings/application",
            replace: true,
          });
        }
      }

      return { session };
    } catch (error) {
      if (error instanceof SessionNetworkError) {
        throw redirect({
          to: "/login",
          search: { redirect: location.href, reason: "network_error" },
        });
      }
      throw error;
    }
  },
  pendingComponent: PendingComponent,
  errorComponent: ErrorComponent,
  component: RouteComponent,
});

function PendingComponent() {
  return (
    <div className="mx-auto flex h-screen max-w-7xl items-center justify-center">
      <Spinner />
    </div>
  );
}

function ErrorComponent({ error }: ErrorComponentProps) {
  return (
    <div className="mx-auto flex h-screen max-w-7xl items-center justify-center">
      <div>Error: {error.message}</div>
    </div>
  );
}

function RouteComponent() {
  return (
    <AuthLayout>
      <Outlet />
    </AuthLayout>
  );
}
