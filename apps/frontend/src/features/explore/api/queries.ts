import type { FilterValue } from "@/components/shared/filters/types";
import { $api, client } from "@/lib/api/client";
import { infiniteQueryOptions, keepPreviousData } from "@tanstack/react-query";

export const exploreQueries = {
  schoolsFilters: () =>
    $api.queryOptions(
      "get",
      "/schools/filters",
      {},
      { staleTime: Infinity, gcTime: Infinity },
    ),
  dancersFilters: () =>
    $api.queryOptions(
      "get",
      "/dancers/filters",
      {},
      { staleTime: Infinity, gcTime: Infinity },
    ),
  schools: (search?: Record<string, FilterValue>) => {
    const query = { ...search };
    return infiniteQueryOptions({
      queryKey: ["get", "/schools", "pages", query] as const,
      queryFn: async ({ pageParam }) => {
        const { data, error } = await client.GET("/schools", {
          params: { query: { ...query, page: pageParam } },
        });
        if (error) throw error;
        return data;
      },
      initialPageParam: 0,
      getNextPageParam: (lastPage) => lastPage.nextPage ?? undefined,
      staleTime: Infinity,
      gcTime: Infinity,
      placeholderData: keepPreviousData,
    });
  },
  dancers: (search?: Record<string, FilterValue>) => {
    return $api.queryOptions(
      "get",
      "/dancers",
      {
        params: {
          query: {
            ...search,
          },
        },
      },
      {
        staleTime: Infinity,
        gcTime: Infinity,
        placeholderData: keepPreviousData,
      },
    );
  },
};
