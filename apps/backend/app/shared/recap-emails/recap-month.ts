import { nearestMidnight } from "#shared/cron/claim-run";

const CRON_TZ = "America/Denver";

export interface RecapMonth {
  /** Inclusive start instant of the covered month. */
  start: Date;
  /** Exclusive end instant — the first instant of the following month. */
  end: Date;
  /** Human-readable label, e.g. "December 2026". */
  label: string;
  /** Short month name for the greeting line, e.g. "December". */
  name: string;
}

/**
 * The calendar month that just ended, relative to `now`, in Denver time.
 *
 * The recap sends on the 1st, so a January 1 run covers December — the window
 * is the previous Denver-local month, converted to instants the way the rest of
 * the cron stack reasons about dates. Locale is pinned so month names stay
 * English regardless of the server's locale.
 */
export function previousMonth(now: Date, zone: string = CRON_TZ): RecapMonth {
  const prev = nearestMidnight(now, zone)
    .minus({ months: 1 })
    .setLocale("en-US");
  const start = prev.startOf("month");

  return {
    start: start.toJSDate(),
    end: start.plus({ months: 1 }).toJSDate(),
    label: prev.toFormat("LLLL yyyy"),
    name: prev.toFormat("LLLL"),
  };
}
