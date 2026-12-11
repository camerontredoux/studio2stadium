import type { SchoolEvent } from "@/features/school/types";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DeadlinesSection } from "./deadlines-section";

function event(overrides: Partial<SchoolEvent>): SchoolEvent {
  return {
    id: crypto.randomUUID(),
    title: "Event",
    description: "",
    location: "Online",
    type: "deadline",
    startDatetime: "2099-01-03T00:00:00.000Z",
    endDatetime: "2099-01-03T23:59:00.000Z",
    ...overrides,
  } as SchoolEvent;
}

const EMPTY = "No upcoming important deadlines.";

describe("DeadlinesSection empty state", () => {
  it("shows the heading and empty state when the school has no events", () => {
    const html = renderToString(<DeadlinesSection events={[]} />);

    expect(html).toContain("Important Deadlines");
    expect(html).toContain(EMPTY);
  });

  it("shows the empty state when the school has only past deadlines", () => {
    const html = renderToString(
      <DeadlinesSection
        events={[
          event({
            title: "Video Submission Deadline",
            startDatetime: "2020-01-03T00:00:00.000Z",
          }),
          event({
            title: "Recruitment Video Submission Deadline",
            type: "recruitment",
            startDatetime: "2021-09-01T00:00:00.000Z",
          }),
        ]}
      />,
    );

    expect(html).toContain("Important Deadlines");
    expect(html).toContain(EMPTY);
    expect(html).not.toContain("Video Submission Deadline");
  });

  it("shows the empty state when the school has only upcoming ordinary events", () => {
    const html = renderToString(
      <DeadlinesSection
        events={[
          event({ title: "Spring Recruitment Day", type: "recruitment" }),
          event({
            title: "Winter Dance Clinic",
            type: "clinic",
            description: "Registration deadline is January 20.",
          }),
        ]}
      />,
    );

    expect(html).toContain(EMPTY);
    expect(html).not.toContain("Spring Recruitment Day");
    expect(html).not.toContain("Winter Dance Clinic");
  });

  it("shows past deadlines and ordinary events together as empty", () => {
    const html = renderToString(
      <DeadlinesSection
        events={[
          event({ startDatetime: "2020-01-03T00:00:00.000Z" }),
          event({ title: "Showcase", type: "showcase" }),
        ]}
      />,
    );

    expect(html).toContain(EMPTY);
  });
});
