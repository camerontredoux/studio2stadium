import { FilterItem } from "@/components/shared/filters/filter-item";
import type { FilterValue } from "@/components/shared/filters/types";
import { Accordion } from "@/components/ui/accordion";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback } from "react";
import { eventQueries } from "../../api/queries";
import type { EventFilter, EventFilterParam } from "./types";

function ConnectedFilterItem({ filter }: { filter: EventFilter }) {
  const value = useSearch({
    from: "/_app/(routes)/events/",
    select: (search) => search[filter.paramKey],
  });
  const navigate = useNavigate({ from: "/events/" });

  const onFilterChange = useCallback(
    (value: FilterValue, options?: { replace?: boolean }) => {
      navigate({
        replace: options?.replace,
        search: (prev) => ({ ...prev, [filter.paramKey]: value }),
      });
    },
    [navigate, filter.paramKey],
  );

  return (
    <FilterItem filter={filter} value={value} onFilterChange={onFilterChange} />
  );
}

export function FilterList({ params }: { params?: EventFilterParam[] }) {
  const { data } = useSuspenseQuery(eventQueries.filters());
  const filters = params
    ? data.filter((filter) => params.includes(filter.paramKey))
    : data;

  return (
    <Accordion defaultValue={filters[0] ? [filters[0].id] : []}>
      {filters.map((filter) => (
        <ConnectedFilterItem key={filter.id} filter={filter} />
      ))}
    </Accordion>
  );
}
