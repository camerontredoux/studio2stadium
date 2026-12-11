import { formatDate } from "@/components/utils/format";
import type { SchoolEvent } from "@/features/school/types";

/**
 * Event times are entered as wall-clock values with no zone ("2027-01-03T00:00")
 * and come back from the API as the same digits with a `Z` suffix. The date
 * part of that string is the calendar day the school meant, so read it
 * directly instead of converting through the viewer's time zone, which would
 * move a midnight deadline to the previous day anywhere west of UTC.
 */
export function dueDayKey(datetime: string): string {
  return datetime.slice(0, 10);
}

function localDayKey(now: Date): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Types a school may have used for a deadline before choosing Deadline was
 * common. Clinics, workshops, camps and the like are never read as deadlines,
 * whatever their title says.
 */
const LEGACY_DEADLINE_TYPES = new Set<SchoolEvent["type"]>([
  "recruitment",
  "audition",
  "other",
]);

/**
 * A title that names a submission or application deadline and nothing else,
 * such as "Recruitment Video Submission Deadline" or "Application Deadline".
 * Registration cutoffs are left out: they belong to the event they register
 * for, not to the program's recruiting calendar.
 */
const LEGACY_DEADLINE_TITLE = /\b(submission|application)s?\s+deadline$/i;

export function isDeadlineEvent(event: SchoolEvent): boolean {
  if (event.type === "deadline") return true;

  const title = event.title.trim();
  return (
    LEGACY_DEADLINE_TYPES.has(event.type) &&
    LEGACY_DEADLINE_TITLE.test(title) &&
    !/\bregistration\b/i.test(title)
  );
}

/**
 * Whether an event still belongs in an upcoming list. A deadline is upcoming
 * through its whole due day in the viewer's calendar; any other event until
 * its start time, as before.
 */
export function isUpcomingEvent(
  event: SchoolEvent,
  now: Date = new Date(),
): boolean {
  if (isDeadlineEvent(event)) {
    return dueDayKey(event.startDatetime) >= localDayKey(now);
  }
  return new Date(event.startDatetime) >= now;
}

/**
 * The date an event list shows. A deadline shows its stored calendar due day,
 * the same day Important Deadlines shows; any other event keeps the existing
 * formatting.
 */
export function formatEventListDate(event: SchoolEvent): string {
  if (isDeadlineEvent(event)) {
    return formatDueDay(event.startDatetime, {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }
  return formatDate(event.startDatetime);
}

/**
 * Upcoming deadline events, soonest first. Explicit Deadline events count, and
 * so do older events saved under another type whose title is unambiguously a
 * deadline (see `isDeadlineEvent`). A deadline stays listed
 * through its whole due day in the viewer's own calendar. Its stored time is
 * not used: the event form requires a time, so it is often a placeholder.
 */
export function getUpcomingDeadlines(
  events: SchoolEvent[],
  now: Date = new Date(),
): SchoolEvent[] {
  return events
    .filter(isDeadlineEvent)
    .filter((e) => isUpcomingEvent(e, now))
    .sort(
      (a, b) =>
        dueDayKey(a.startDatetime).localeCompare(dueDayKey(b.startDatetime)) ||
        a.title.localeCompare(b.title),
    );
}

export function formatDueDay(
  datetime: string,
  opts: Intl.DateTimeFormatOptions,
): string {
  const [year, month, day] = dueDayKey(datetime).split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { ...opts, timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month - 1, day)),
  );
}
