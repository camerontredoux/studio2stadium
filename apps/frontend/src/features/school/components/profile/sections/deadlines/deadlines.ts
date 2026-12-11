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

const TIME_ZONES: [RegExp, string][] = [
  [/^(?:eastern|e[sd]?t)$/i, "ET"],
  [/^(?:central|c[sd]?t)$/i, "CT"],
  [/^(?:mountain|m[sd]?t)$/i, "MT"],
  [/^(?:pacific|p[sd]?t)$/i, "PT"],
  [/^(?:alaska|ak[sd]?t)$/i, "AKT"],
  [/^(?:hawaii|hst|hdt)$/i, "HT"],
];

// A clock time followed by a US time zone: "11:59 PM Eastern",
// "11:59pm EST", "5 PM (CT)", "11:59 PM Eastern Standard Time".
const CUTOFF_TIME =
  /\b(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*([ap])m\b[\s,(]*(eastern|central|mountain|pacific|alaska|hawaii|e[sd]?t|c[sd]?t|m[sd]?t|p[sd]?t|ak[sd]?t|hst|hdt)\b/gi;

// Words that make a clause about when something is due.
const CUTOFF_CONTEXT =
  /\b(deadlines?|due|cut-?off|by|before|close[sd]?|closing|no later than|until|submit(?:ted)?|submissions?|applications?|received|accepted|uploaded)\b/i;

// A clause that disowns its own times.
const NOT_PUBLISHED =
  /\b(placeholders?|tb[ad]|to be (?:determined|announced|confirmed)|not (?:an? |the )?(?:actual|real|exact|official))\b/i;

// The time ends a range such as "12:00am-12:00pm" or "9 AM to 5 PM".
const RANGE_END = /\d\s*(?:[ap]m)?\s*(?:[-–—]|to)\s*$/i;

/**
 * The cutoff an event publishes in its title or description, such as
 * "11:59 PM ET", or null when none is published. The stored start and end
 * times are never used: the event form requires them, so they are often
 * placeholders. A time counts only with a time zone, in a clause about when
 * something is due, and not in a clause that calls its times placeholders.
 * Two different cutoffs on one event give null rather than a guess.
 */
export function getPublishedCutoff(
  event: Pick<SchoolEvent, "title" | "description">,
): string | null {
  const text = `${event.title}\n${event.description ?? ""}`
    // "p.m." would otherwise end a sentence.
    .replace(/\b([ap])\.\s?m\.?/gi, "$1m");
  const clauses = text.split(/\n+|(?<=[.!?;])\s+/);

  const found = new Set<string>();
  for (const clause of clauses) {
    if (NOT_PUBLISHED.test(clause) || !CUTOFF_CONTEXT.test(clause)) continue;

    for (const match of clause.matchAll(CUTOFF_TIME)) {
      if (RANGE_END.test(clause.slice(0, match.index))) continue;

      const [, hour, minutes = "00", meridiem, zone] = match;
      const label = TIME_ZONES.find(([pattern]) => pattern.test(zone))?.[1];
      if (!label) continue;
      found.add(
        `${Number(hour)}:${minutes} ${meridiem.toUpperCase()}M ${label}`,
      );
    }
  }

  return found.size === 1 ? [...found][0] : null;
}
