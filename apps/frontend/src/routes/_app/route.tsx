import { AppLayout } from "@/components/layouts/app-layout/app-layout";
import { ErrorComponent } from "@/components/layouts/app-layout/error-layout";
import { PendingComponent } from "@/components/layouts/app-layout/pending-layout";
import { ToastProvider } from "@/components/ui/toast";
import { notificationQueries } from "@/features/notifications/api/queries";
import { organizerRedirect } from "@/features/org/lib/org-destination";
import { createAccess } from "@/lib/access/access";
import {
  consumeLostSessionReason,
  queries,
  SessionNetworkError,
} from "@/lib/session";
import {
  useWatchVideoUploads,
  VideoProcessingProvider,
} from "@/lib/video-processing";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import posthog from "posthog-js";

export const Route = createFileRoute("/_app")({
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

      // An Organizer account has no profile for this product to be built on:
      // it belongs in its Org's admin area, never in dancer onboarding.
      const organizer = organizerRedirect(session, location.pathname);
      if (organizer) throw redirect({ ...organizer, replace: true });

      if (!session.verified && session.type !== "organizer") {
        if (session.type === "school") {
          const application = await context.queryClient.ensureQueryData(
            queries.application(true),
          );

          // Schools without an application must go to onboarding first
          if (!application?.id) {
            throw redirect({
              to: "/onboarding",
              replace: true,
            });
          }

          // Schools with an application can access settings, their profile, and logout
          const allowedPaths = [
            "/settings",
            `/explore/${session.username}`,
            "/logout",
          ];
          const isAllowed = allowedPaths.some((path) =>
            location.pathname.startsWith(path),
          );

          if (!isAllowed) {
            throw redirect({
              to: "/settings/application",
              replace: true,
            });
          }
        } else {
          // Dancers must complete onboarding
          throw redirect({
            to: "/onboarding",
            replace: true,
          });
        }
      }

      context.queryClient.prefetchQuery(notificationQueries.count());

      // Premium screens treat a dancer as unsubscribed until this loads, so
      // load it before rendering rather than flash "Subscribe" at subscribers.
      if (session.type === "dancer") {
        await context.queryClient
          .ensureQueryData(queries.subscribed())
          .catch(() => undefined);
      }

      const { id, firstName, lastName, displayEmail } = session
      posthog.identify(
        id, { email: displayEmail, name: `${firstName} ${lastName}`},
      )

      return {
        session,
        access: createAccess(session),
      };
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

function RouteComponent() {
  return (
    <VideoProcessingProvider>
      <ToastProvider position="top-center">
        <RealtimeWrapper />
      </ToastProvider>
    </VideoProcessingProvider>
  );
}

function RealtimeWrapper() {
  useWatchVideoUploads();

  return (
    <AppLayout>
      <Outlet />
    </AppLayout>
  );
}
