import type { SchoolEvent } from "@/features/school/types";
import { formatDate } from "@/components/utils/format";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  formatDueDay,
  formatEventListDate,
  getPublishedCutoff,
  getUpcomingDeadlines,
  isDeadlineEvent,
  isUpcomingEvent,
} from "./deadlines";

function event(overrides: Partial<SchoolEvent>): SchoolEvent {
  return {
    id: crypto.randomUUID(),
    title: "Event",
    description: "",
    location: "Online",
    type: "deadline",
    startDatetime: "2027-01-03T00:00:00.000Z",
    endDatetime: "2027-01-03T23:59:00.000Z",
    ...overrides,
  } as SchoolEvent;
}

describe("getUpcomingDeadlines", () => {
  it("keeps only deadline events and leaves clinics and other events out", () => {
    const events = [
      event({ title: "Video due" }),
      event({ title: "Spring clinic", type: "clinic" }),
      event({ title: "Tryouts", type: "audition" }),
      event({ title: "Recruitment day", type: "recruitment" }),
    ];

    const result = getUpcomingDeadlines(events, new Date(2026, 11, 11));

    expect(result.map((e) => e.title)).toEqual(["Video due"]);
  });

  it("recognizes a legacy Recruitment-typed submission deadline by its title", () => {
    const legacy = event({
      title: "Recruitment Video Submission Deadline",
      type: "recruitment",
      description: "Submission information is sent via email.",
    });

    expect(isDeadlineEvent(legacy)).toBe(true);
    expect(
      getUpcomingDeadlines([legacy], new Date(2026, 11, 11)).map(
        (e) => e.title,
      ),
    ).toEqual(["Recruitment Video Submission Deadline"]);
  });

  it("does not promote ordinary recruitment events, clinics or registration cutoffs", () => {
    const notDeadlines = [
      event({ title: "Recruitment Day", type: "recruitment" }),
      event({
        title: "Recruitment Video Submissions Open",
        type: "recruitment",
      }),
      event({
        title: "Spring Recruitment Clinic",
        type: "recruitment",
        description: "Registration deadline is March 1. Bring a video.",
      }),
      event({
        title: "Summer Clinic",
        type: "clinic",
        description: "Video submission deadline: May 1.",
      }),
      event({ title: "Video Submission Deadline", type: "clinic" }),
      event({ title: "Clinic Registration Deadline", type: "other" }),
      event({ title: "Deadline Dance Showcase", type: "showcase" }),
    ];

    for (const e of notDeadlines) expect(isDeadlineEvent(e)).toBe(false);
    expect(getUpcomingDeadlines(notDeadlines, new Date(2026, 11, 11))).toEqual(
      [],
    );
  });

  it("sorts by due day, soonest first", () => {
    const events = [
      event({ title: "C", startDatetime: "2027-03-01T09:00:00.000Z" }),
      event({ title: "A", startDatetime: "2026-12-20T17:00:00.000Z" }),
      event({ title: "B", startDatetime: "2027-01-03T00:00:00.000Z" }),
    ];

    const result = getUpcomingDeadlines(events, new Date(2026, 11, 11));

    expect(result.map((e) => e.title)).toEqual(["A", "B", "C"]);
  });

  it("lists a deadline through its whole due day and drops it the day after", () => {
    const events = [event({ title: "Video due" })];

    expect(
      getUpcomingDeadlines(events, new Date(2027, 0, 3, 23, 30)),
    ).toHaveLength(1);
    expect(
      getUpcomingDeadlines(events, new Date(2027, 0, 4, 0, 1)),
    ).toHaveLength(0);
  });

  it("returns nothing when no deadline is upcoming", () => {
    expect(getUpcomingDeadlines([], new Date())).toEqual([]);
    expect(
      getUpcomingDeadlines(
        [event({ startDatetime: "2026-01-03T00:00:00.000Z" })],
        new Date(2026, 11, 11),
      ),
    ).toEqual([]);
  });
});

describe("formatDueDay", () => {
  it("shows the stored calendar day whatever the viewer's time zone", () => {
    // A midnight placeholder would read as Jan 2 if converted to US time.
    expect(
      formatDueDay("2027-01-03T00:00:00.000Z", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
    ).toBe("Sunday, January 3, 2027");
    expect(formatDueDay("2027-01-03T23:59:00.000Z", { day: "numeric" })).toBe(
      "3",
    );
  });
});

describe("in a negative-offset time zone (America/Los_Angeles)", () => {
  const originalTz = process.env.TZ;
  beforeAll(() => {
    process.env.TZ = "America/Los_Angeles";
  });
  afterAll(() => {
    process.env.TZ = originalTz;
  });

  // The real legacy shape: Recruitment-typed, admin placeholder window
  // starting at midnight, which the API returns as midnight UTC.
  const legacy = event({
    title: "Recruitment Video Submission Deadline",
    type: "recruitment",
    startDatetime: "2027-01-03T00:00:00.000Z",
    endDatetime: "2027-01-03T23:59:00.000Z",
  });

  it("is really running west of UTC", () => {
    expect(new Date(legacy.startDatetime).getDate()).toBe(2);
  });

  it("lists the deadline on its due day in Hosting Events, matching Important Deadlines", () => {
    expect(formatEventListDate(legacy)).toBe("January 3, 2027");
    expect(formatEventListDate(legacy)).toBe(
      formatDueDay(legacy.startDatetime, {
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
    );
  });

  it("keeps ordinary events on the existing formatting", () => {
    const recruitmentDay = event({
      title: "Spring Recruitment Day",
      type: "recruitment",
      startDatetime: "2027-02-13T00:00:00.000Z",
    });

    expect(formatEventListDate(recruitmentDay)).toBe(
      formatDate(recruitmentDay.startDatetime),
    );
    expect(formatEventListDate(recruitmentDay)).toBe("February 12, 2027");
  });

  it("keeps the deadline upcoming through its due day after its stored instant passes", () => {
    // 8pm Jan 3 in Los Angeles is already Jan 4 04:00 UTC.
    const evening = new Date("2027-01-04T04:00:00.000Z");
    expect(isUpcomingEvent(legacy, evening)).toBe(true);
    expect(isUpcomingEvent(legacy, new Date("2027-01-04T09:00:00.000Z"))).toBe(
      false,
    );

    const clinic = event({ type: "clinic", title: "Winter Dance Clinic" });
    expect(isUpcomingEvent(clinic, evening)).toBe(false);
  });
});

describe("getPublishedCutoff", () => {
  const cutoff = (title: string, description = "") =>
    getPublishedCutoff({ title, description });

  it("reads a cutoff published in the title and description", () => {
    expect(
      cutoff(
        "Recruitment Video Submission Deadline - 11:59 PM Eastern",
        "Videos are due by 11:59 PM Eastern on January 1.",
      ),
    ).toBe("11:59 PM ET");
  });

  it("reads a cutoff published only in the description, in other spellings", () => {
    expect(
      cutoff("Video Submission Deadline", "Submit by 11:59 p.m. EST."),
    ).toBe("11:59 PM ET");
    expect(
      cutoff("Application Deadline", "Applications close at 5 PM (Central)."),
    ).toBe("5:00 PM CT");
    expect(
      cutoff(
        "Video Submission Deadline",
        "Videos must be received no later than 11:59pm Pacific Standard Time.",
      ),
    ).toBe("11:59 PM PT");
  });

  it("ignores placeholder times the description marks as placeholders", () => {
    expect(
      cutoff(
        "Video Submission Deadline",
        "Due January 1. Start and end times (12:00am-12:00pm ET) are placeholders.",
      ),
    ).toBeNull();
    expect(
      cutoff(
        "Video Submission Deadline",
        "The noon-11:59 PM ET window is a placeholder, not the actual cutoff.",
      ),
    ).toBeNull();
  });

  it("keeps a real cutoff when a separate sentence calls the event times placeholders", () => {
    expect(
      cutoff(
        "Video Submission Deadline",
        "Videos are due by 11:59 PM Eastern. Event start and end times are placeholders.",
      ),
    ).toBe("11:59 PM ET");
  });

  it("does not read the end of a time range as a cutoff", () => {
    expect(
      cutoff(
        "Video Submission Deadline",
        "Submissions accepted 9 AM to 5 PM ET.",
      ),
    ).toBeNull();
    expect(
      cutoff("Video Submission Deadline", "Submit between 12:00am-12:00pm ET."),
    ).toBeNull();
  });

  it("needs a time zone and a clause about when something is due", () => {
    expect(cutoff("Video Submission Deadline", "Due by 11:59 PM.")).toBeNull();
    expect(
      cutoff("Video Submission Deadline", "Join our info session at 7 PM ET."),
    ).toBeNull();
  });

  it("gives no cutoff when the event publishes two different ones", () => {
    expect(
      cutoff(
        "Video Submission Deadline",
        "Due by 11:59 PM ET. Late videos accepted until 5 PM PT.",
      ),
    ).toBeNull();
  });

  it("gives no cutoff when none is published", () => {
    expect(
      cutoff(
        "Recruitment Video Submission Deadline",
        "Submission information is sent via email.",
      ),
    ).toBeNull();
  });
});
