// Keep in sync with apps/backend/app/shared/constants/team-levels.ts, which
// validates what a dancer may save.
export const TEAM_LEVELS = [
  "Recreational",
  "Competitive",
  "Freshman",
  "Junior Varsity",
  "Varsity",
  "Club",
  "All Star",
  "Drill Team",
  "Pre-Professional",
  "Semi-Professional",
  "Professional",
  "Other",
] as const;

export type TeamLevel = (typeof TEAM_LEVELS)[number];

export function isTeamLevel(value: string): value is TeamLevel {
  return (TEAM_LEVELS as readonly string[]).includes(value);
}
