import { danceEventType } from "#database/schema/enums";
import { stateOptions } from "#shared/constants/states";

type EventFilterParam = "schoolName" | "types" | "location" | "date";

export type EventFilter = {
  label: string;
  id: string;
  type: "input" | "select" | "toggle" | "multi-select" | "range" | "date";
  paramKey: EventFilterParam;
  options?: { label: string; value: string }[];
};

/**
 * Every value of the dance_event_type enum that school and global events
 * share, labeled the way the event cards show it ("audition" → "Audition").
 */
export const eventTypeOptions = danceEventType.enumValues.map((value) => ({
  label: value.charAt(0).toUpperCase() + value.slice(1),
  value,
}));

export const eventFilters: EventFilter[] = [
  {
    label: "School Name",
    id: "school-name",
    type: "input",
    paramKey: "schoolName",
  },
  {
    label: "Event Type",
    id: "event-types",
    type: "multi-select",
    paramKey: "types",
    options: eventTypeOptions,
  },
  {
    label: "Location",
    id: "location",
    type: "select",
    paramKey: "location",
    options: stateOptions,
  },
  {
    label: "Date",
    id: "date",
    type: "date",
    paramKey: "date",
  },
];
