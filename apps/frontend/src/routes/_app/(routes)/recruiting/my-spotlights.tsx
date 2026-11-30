import { MySpotlightsPage } from "@/features/recruiting/components/my-spotlights/page";
import { recruitingQueries } from "@/features/recruiting/api/queries";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/_app/(routes)/recruiting/my-spotlights")(
  {
    validateSearch: z.object({
      session_id: z.string().optional(),
    }),
    beforeLoad: ({ context: { access } }) => {
      access.guard(access.is("core", "dancer"));
    },
    loader: ({ context: { queryClient } }) => {
      queryClient.prefetchQuery(recruitingQueries.mySpotlights());
    },
    component: MySpotlightsPage,
  },
);
