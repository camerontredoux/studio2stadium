// Keep in sync with apps/frontend/src/utils/constants/team-levels.ts.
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
