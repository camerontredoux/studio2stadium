import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/components/ui/number-field";
import { cn } from "@/components/utils/cn";
import {
  isTeamLevel,
  TEAM_LEVELS,
  type TeamLevel,
} from "@/utils/constants/team-levels";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Controller, FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import { dancerQueries } from "../../../api/queries";
import { schemas } from "../../../api/schemas";
import { SportsList } from "../sports-list";

type ExtraFormValues = z.infer<typeof schemas.updateExtra>;

export type ExtraFormData = Omit<ExtraFormValues, "teamLevels"> & {
  teamLevels?: TeamLevel[];
};

interface ExtraFormProps {
  username: string;
  onSubmit: (data: ExtraFormData) => void;
}

export function ExtraForm({ username, onSubmit }: ExtraFormProps) {
  const { data } = useSuspenseQuery(dancerQueries.profile(username));

  const form = useForm({
    resolver: zodResolver(schemas.updateExtra),
    defaultValues: {
      trainingHours: data.trainingHours ?? undefined,
      highSchool: data.highSchool ?? "",
      studio: data.studio ?? "",
      teamLevels: data.teamLevels,
    },
  });

  // Team levels are only sent when the dancer changed them, so a level saved
  // before the current list never blocks saving the other fields. This
  // compares with the saved levels rather than formState.dirtyFields: that
  // snapshot only refreshes when the render subscribes to it, so here it
  // stayed empty and Save silently dropped the change.
  const handleSubmit = ({ teamLevels, ...rest }: ExtraFormValues) => {
    if (!teamLevels || sameLevels(teamLevels, data.teamLevels)) {
      onSubmit(rest);
      return;
    }

    const retired = teamLevels.filter((level) => !isTeamLevel(level));
    if (retired.length > 0) {
      form.setError("teamLevels", {
        message: `Deselect ${retired.join(", ")} to save; it is no longer an option.`,
      });
      return;
    }

    onSubmit({ ...rest, teamLevels: teamLevels.filter(isTeamLevel) });
  };

  // Legacy values outside TEAM_LEVELS stay visible so they can be deselected.
  const teamLevelOptions = [
    ...TEAM_LEVELS,
    ...data.teamLevels.filter((level) => !isTeamLevel(level)),
  ];

  return (
    <FormProvider {...form}>
      <form
        id="edit-extra-form"
        className="flex w-full flex-col gap-3"
        onSubmit={(e) => form.handleSubmit(handleSubmit)(e)}
      >
        <div className="flex items-center gap-2">
          <Controller
            control={form.control}
            name="trainingHours"
            render={({ field: { value, onChange, ...field }, fieldState }) => (
              <Field name={field.name} invalid={fieldState.invalid}>
                <FieldLabel>Training Hours (per week)</FieldLabel>
                <NumberField
                  value={value as number | undefined}
                  onValueChange={(val) => onChange(val)}
                  min={0}
                  max={168}
                >
                  <NumberFieldGroup>
                    <NumberFieldDecrement />
                    <NumberFieldInput />
                    <NumberFieldIncrement />
                  </NumberFieldGroup>
                </NumberField>
                <FieldError error={fieldState.error} />
              </Field>
            )}
          />
          <Field name="sports">
            <FieldLabel>Sports</FieldLabel>
            <SportsList
              username={username}
              render={
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start"
                >
                  Select your sports
                </Button>
              }
            />
          </Field>
        </div>
        <Controller
          control={form.control}
          name="highSchool"
          render={({ field: { value, ...field }, fieldState }) => (
            <Field name={field.name} invalid={fieldState.invalid}>
              <FieldLabel>High School</FieldLabel>
              <Input type="text" value={value as string} {...field} />
              <FieldError error={fieldState.error} />
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="studio"
          render={({ field: { value, ...field }, fieldState }) => (
            <Field name={field.name} invalid={fieldState.invalid}>
              <FieldLabel>Studio</FieldLabel>
              <Input type="text" value={value as string} {...field} />
              <FieldError error={fieldState.error} />
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="teamLevels"
          render={({ field: { value, onChange }, fieldState }) => {
            const selected = new Set(value ?? []);
            const toggle = (level: string) =>
              onChange(
                selected.has(level)
                  ? (value ?? []).filter((v) => v !== level)
                  : [...(value ?? []), level],
              );

            return (
              <Field name="teamLevels" invalid={fieldState.invalid}>
                <FieldLabel>Team Levels</FieldLabel>
                <div
                  role="group"
                  aria-label="Team levels"
                  className="flex flex-wrap gap-2"
                >
                  {teamLevelOptions.map((level) => {
                    const isSelected = selected.has(level);
                    return (
                      <Button
                        key={level}
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-pressed={isSelected}
                        onClick={() => toggle(level)}
                        className={cn(
                          "rounded-full before:rounded-full",
                          isSelected ? "border-brand bg-brand! text-white" : "",
                        )}
                      >
                        {level}
                      </Button>
                    );
                  })}
                </div>
                <FieldError error={fieldState.error} />
              </Field>
            );
          }}
        />
      </form>
    </FormProvider>
  );
}

function sameLevels(a: string[], b: string[]) {
  return a.length === b.length && a.every((level) => b.includes(level));
}
