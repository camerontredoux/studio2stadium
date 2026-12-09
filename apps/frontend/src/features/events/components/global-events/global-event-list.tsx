import type { ApiSchemas } from "@/lib/api/client";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { useMemo, useRef } from "react";
import { useResizeObserver } from "usehooks-ts";
import { eventQueries } from "../../api/queries";
import { EventEmpty } from "../events/event-empty";
import { EventsFilterSheet } from "../filters/filter-sheet";
import { selectedTypes } from "../filters/selected-types";
import { GlobalEventCard } from "./global-event-card";
import type { EventFilterParam } from "../filters/types";

type Events = ApiSchemas["EventsGlobalResponse"];

// Global events have no school or state, so only the event type filter
// applies here. It shares the `types` search param with the Schools tab.
const globalFilterParams: EventFilterParam[] = ["types"];

function getColumns(width: number) {
  if (width < 560) return 1;
  if (width < 640) return 2;
  return 3;
}

export function GlobalEventList() {
  const { data } = useSuspenseQuery(eventQueries.globalEvents());
  const types = useSearch({
    from: "/_app/(routes)/events/",
    select: (search) => selectedTypes(search.types),
    structuralSharing: true,
  });
  const navigate = useNavigate({ from: "/events/" });
  const parentRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const { width: containerWidth = 0 } = useResizeObserver({
    ref: parentRef as React.RefObject<HTMLDivElement>,
  });

  const measured = containerWidth > 0;
  const columns = getColumns(measured ? containerWidth : 0);

  const virtualRows = useMemo(() => {
    // The endpoint returns every upcoming global event in one list, so the
    // type filter runs here instead of on the server.
    const events =
      types.length > 0
        ? data.filter((event) => types.includes(event.type))
        : data;
    const rows: Events[] = [];
    for (let i = 0; i < events.length; i += columns) {
      rows.push(events.slice(i, i + columns));
    }
    return rows;
  }, [data, columns, types]);

  // eslint-disable-next-line react-hooks/refs
  const rowVirtualizer = useWindowVirtualizer({
    count: virtualRows.length,
    estimateSize: () => 365,
    overscan: 3,
    gap: 8,
    // eslint-disable-next-line react-hooks/refs
    scrollMargin: listRef.current?.offsetTop ?? 0,
  });

  const virtualItems = rowVirtualizer.getVirtualItems();

  const clearTypes = () =>
    navigate({
      search: (prev) => {
        const next = { ...prev };
        delete next.types;
        return next;
      },
    });

  return (
    <div ref={parentRef}>
      <div className="top-header-2 sticky z-10 pb-3">
        <div className="flex items-center justify-end">
          <div className="bg-background rounded-lg">
            <EventsFilterSheet
              params={globalFilterParams}
              description="Filter global events by event type"
            />
          </div>
        </div>
      </div>

      {virtualRows.length === 0 ? (
        <EventEmpty onReset={types.length > 0 ? clearTypes : undefined} />
      ) : (
        <div
          ref={listRef}
          style={{
            height: measured ? rowVirtualizer.getTotalSize() : undefined,
            position: "relative",
            visibility: measured ? undefined : "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              transform: `translateY(${(virtualItems[0]?.start ?? 0) - rowVirtualizer.options.scrollMargin}px)`,
            }}
            className="flex flex-col gap-2"
          >
            {virtualItems.map((virtualItem) => {
              const row = virtualRows[virtualItem.index];

              return (
                <div
                  key={virtualItem.key}
                  data-index={virtualItem.index}
                  ref={rowVirtualizer.measureElement}
                  className="grid gap-2"
                  style={{
                    gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                  }}
                >
                  {row.map((event) => (
                    <GlobalEventCard key={event.id} event={event} />
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
