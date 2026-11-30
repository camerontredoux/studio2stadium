import type { FilterValue } from "@/components/shared/filters/types";
import { $api, client } from "@/lib/api/client";
import { infiniteQueryOptions, keepPreviousData } from "@tanstack/react-query";

export const eventQueries = {
  filters: () =>
    $api.queryOptions(
      "get",
      "/events/filters",
      {},
      { staleTime: Infinity, gcTime: Infinity },
    ),
  events: (search?: Record<string, FilterValue>) => {
    const query = { ...search };
    return infiniteQueryOptions({
      queryKey: ["get", "/events", "pages", query] as const,
      queryFn: async ({ pageParam }) => {
        const { data, error } = await client.GET("/events", {
          params: { query: { ...query, page: pageParam } },
        });
        if (error) throw error;
        return data;
      },
      initialPageParam: 0,
      getNextPageParam: (lastPage) => lastPage.nextPage ?? undefined,
      placeholderData: keepPreviousData,
    });
  },
  upcoming: () => $api.queryOptions("get", "/events/upcoming"),
  globalEvents: () => $api.queryOptions("get", "/events/global"),
  upcomingGlobalEvents: () =>
    $api.queryOptions("get", "/events/global/upcoming"),
  event: (id: string) =>
    $api.queryOptions("get", "/events/{id}", {
      params: { path: { id } },
    }),
};
