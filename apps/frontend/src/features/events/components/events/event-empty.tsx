import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { CalendarIcon } from "lucide-react";

/**
 * Shown when no events match. Pass `onReset` while filters are on to offer a
 * one-click way back to the full list.
 */
export function EventEmpty({ onReset }: { onReset?: () => void }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <CalendarIcon />
        </EmptyMedia>
        <EmptyTitle>No events found</EmptyTitle>
        <EmptyDescription>
          {onReset
            ? "No events match your filters. Try a different event type or clear your filters."
            : "Try different search criteria."}
        </EmptyDescription>
      </EmptyHeader>
      {onReset ? (
        <EmptyContent>
          <Button size="sm" onClick={onReset}>
            Clear filters
          </Button>
        </EmptyContent>
      ) : null}
    </Empty>
  );
}
