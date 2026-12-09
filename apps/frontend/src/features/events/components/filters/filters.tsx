import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Skeleton } from "@/components/ui/skeleton";
import { Suspense } from "react";
import { FilterList } from "./filter-list";
import type { EventFilterParam } from "./types";

/**
 * The event filters from the server. Pass `params` to show only those
 * filters, as the Global tab does with the event type filter.
 */
export function Filters({ params }: { params?: EventFilterParam[] }) {
  return (
    <Suspense
      fallback={
        <Accordion multiple defaultValue={["event-name"]}>
          {Array.from({ length: params?.length ?? 10 }).map((_, index) => (
            <AccordionItem key={index} className="px-5">
              <AccordionTrigger>
                <Skeleton className="h-4 w-full" />
              </AccordionTrigger>
            </AccordionItem>
          ))}
        </Accordion>
      }
    >
      <FilterList params={params} />
    </Suspense>
  );
}
