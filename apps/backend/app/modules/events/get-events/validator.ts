import { danceEventType } from "#database/schema/enums";
import { stateCodes } from "#shared/constants/states";
import vine from "@vinejs/vine";
import { type Infer } from "@vinejs/vine/types";

export type DanceEventType = (typeof danceEventType.enumValues)[number];

/**
 * Event types to match, as a comma-separated list ("audition,clinic") or as
 * repeated keys (`types=audition&types=clinic`, which the query parser turns
 * into an array). Rejects any value outside the dance_event_type enum. An
 * empty value means no filter.
 */
const eventTypesRule = vine.createRule((value, _, ctx) => {
  const raw = Array.isArray(value) ? value : [value];

  if (raw.some((part) => typeof part !== "string")) {
    ctx.report("Event types must be a list of event types", "types", ctx);
    return;
  }

  const parts = (raw as string[])
    .flatMap((part) => part.split(","))
    .map((part) => part.trim())
    .filter(Boolean);

  const invalid = parts.find(
    (part) => !danceEventType.enumValues.includes(part as DanceEventType)
  );

  if (invalid) {
    ctx.report(
      `Invalid event type: ${invalid}. Must be one of: ${danceEventType.enumValues.join(", ")}`,
      "types",
      ctx
    );
    return;
  }

  ctx.mutate(parts.length > 0 ? [...new Set(parts)] : undefined, ctx);
});

export const validator = vine.create(
  vine.object({
    schoolName: vine.string().optional(),
    types: vine
      .any()
      .use(eventTypesRule())
      .optional()
      .transform((value) => value as DanceEventType[] | undefined),
    location: vine.enum(stateCodes).optional(),
    date: vine
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    page: vine.number().withoutDecimals().min(0).optional(),
  })
);

export type Validator = Infer<typeof validator>;
