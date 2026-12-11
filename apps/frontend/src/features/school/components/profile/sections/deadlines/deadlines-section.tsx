import { Button } from "@/components/ui/button";
import {
  Frame,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/ui/frame";
import type { SchoolProfile } from "@/features/school/types";
import { Link } from "@tanstack/react-router";
import { ExternalLinkIcon, TimerIcon } from "lucide-react";
import {
  formatDueDay,
  getPublishedCutoff,
  getUpcomingDeadlines,
} from "./deadlines";

interface DeadlinesSectionProps {
  events: SchoolProfile["events"];
}

export function DeadlinesSection({ events }: DeadlinesSectionProps) {
  const deadlines = getUpcomingDeadlines(events);

  return (
    <Frame className="h-fit w-full" aria-labelledby="important-deadlines">
      <FrameHeader>
        <FrameTitle
          id="important-deadlines"
          className="flex items-center gap-2"
        >
          <TimerIcon className="text-brand size-4 shrink-0" />
          Important Deadlines
        </FrameTitle>
      </FrameHeader>
      <FramePanel className="p-0!">
        {deadlines.length === 0 ? (
          <div className="text-muted-foreground p-4 text-sm">
            No upcoming important deadlines.
          </div>
        ) : (
          <ul className="flex flex-col divide-y">
            {deadlines.map((deadline) => (
              <li key={deadline.id} className="flex gap-3 px-4 py-3">
                <div
                  aria-hidden
                  className="border-brand text-brand flex size-12 shrink-0 flex-col items-center justify-center rounded-md border"
                >
                  <span className="text-[0.625rem] leading-none font-semibold uppercase">
                    {formatDueDay(deadline.startDatetime, { month: "short" })}
                  </span>
                  <span className="text-lg leading-tight font-semibold">
                    {formatDueDay(deadline.startDatetime, { day: "numeric" })}
                  </span>
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="text-sm font-medium">{deadline.title}</span>
                  <span className="text-xs">
                    Due{" "}
                    <span className="font-medium">
                      {formatDueDay(deadline.startDatetime, {
                        weekday: "long",
                        month: "long",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                    <CutoffLabel cutoff={getPublishedCutoff(deadline)} />
                  </span>
                  {deadline.description ? (
                    <p className="text-muted-foreground line-clamp-3 text-xs leading-relaxed whitespace-pre-wrap">
                      {deadline.description}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-1 pt-1">
                    <Button
                      variant="outline"
                      size="xs"
                      render={
                        <Link
                          to="/events/$eventId"
                          params={{ eventId: deadline.id }}
                        />
                      }
                    >
                      Details
                    </Button>
                    {deadline.website ? (
                      <Button
                        variant="outline"
                        size="xs"
                        render={
                          <a
                            href={deadline.website}
                            target="_blank"
                            rel="noopener noreferrer"
                          />
                        }
                      >
                        Website
                        <ExternalLinkIcon />
                      </Button>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </FramePanel>
    </Frame>
  );
}

function CutoffLabel({ cutoff }: { cutoff: string | null }) {
  if (!cutoff) {
    return (
      <span className="text-muted-foreground">
        {" "}
        &middot; Cutoff time not listed
      </span>
    );
  }
  return (
    <span>
      {" "}
      &middot; Cutoff <span className="font-medium">{cutoff}</span>
    </span>
  );
}
