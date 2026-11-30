import { PremiumGuard } from "@/components/shared/premium-guard";
import { exploreQueries } from "@/features/explore/api/queries";
import type { SchoolSearchFilter } from "@/features/explore/components/schools/filters/types";
import { ExplorePage } from "@/features/explore/page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/(routes)/explore/")({
  validateSearch: (search: Record<string, unknown>) =>
    search as SchoolSearchFilter,
  loaderDeps: ({ search }) => ({ search }),
  beforeLoad: ({ context: { access } }) => {
    access.guard(access.is("core", "dancer"));
  },
  loader: ({ context: { queryClient }, deps: { search } }) => {
    queryClient.prefetchQuery(exploreQueries.schoolsFilters());
    queryClient.prefetchInfiniteQuery(exploreQueries.schools(search));
  },
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <PremiumGuard description="Explore is a premium feature. Subscribe to unlock this page and discover schools.">
      <ExplorePage />
    </PremiumGuard>
  );
}
