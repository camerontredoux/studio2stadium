import { sql } from "drizzle-orm";
import * as pg from "drizzle-orm/pg-core";
import { biographyFormat } from "./enums.ts";
import { timestamps } from "./helpers/columns.ts";
import { schoolProfiles } from "./schools.ts";
import { users } from "./users.ts";

export const dancerProfiles = pg.pgTable(
  "dancer_profiles",
  {
    id: pg.uuid().primaryKey().defaultRandom(),
    userId: pg
      .uuid()
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: "cascade" }),
    birthday: pg.date({ mode: "string" }).notNull(),
    location: pg.text().notNull(),
    biography: pg.text(),
    // `plain` biographies were written before formatting existed and render as
    // they always have. Saving from the formatting editor switches to `rich`.
    biographyFormat: biographyFormat().notNull().default("plain"),
    awards: pg.text(),
    instagram: pg.text(),
    tiktok: pg.text(),
    youtube: pg.text(),
    // Values come from TEAM_LEVELS in #shared/constants/team-levels. A dancer
    // can hold several, e.g. a studio Competitive team and an All Star team.
    teamLevels: pg
      .text()
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    highSchool: pg.text(),
    studio: pg.text(),
    gpa: pg.doublePrecision(),
    gradYear: pg.integer(),
    trainingHours: pg.integer(),
    ...timestamps,
  },
  (table) => [
    pg.index().on(table.userId),
    pg.index().on(table.gpa),
    pg.index().on(table.location),
  ]
);

export const achievements = pg.pgTable(
  "dancer_achievements",
  {
    id: pg.uuid().primaryKey().defaultRandom(),
    profileId: pg
      .uuid()
      .notNull()
      .references(() => dancerProfiles.id, { onDelete: "cascade" }),
    title: pg.text().notNull(),
    description: pg.text().notNull(),
    // Display order the dancer chose. Null until they first reorder, so
    // existing rows keep their creation order.
    position: pg.integer(),
    ...timestamps,
  },
  (table) => [pg.index().on(table.profileId)]
);

export const references = pg.pgTable(
  "dancer_references",
  {
    id: pg.uuid().primaryKey().defaultRandom(),
    profileId: pg
      .uuid()
      .notNull()
      .references(() => dancerProfiles.id, { onDelete: "cascade" }),
    name: pg.text().notNull(),
    title: pg.text().notNull(),
    description: pg.text(),
    // Display order the dancer chose. Null until they first reorder, so
    // existing rows keep their creation order.
    position: pg.integer(),
    ...timestamps,
  },
  (table) => [pg.index().on(table.profileId)]
);

export const interests = pg.pgTable(
  "dancer_interests",
  {
    dancerId: pg
      .uuid()
      .notNull()
      .references(() => dancerProfiles.id, { onDelete: "cascade" }),
    schoolId: pg
      .uuid()
      .notNull()
      .references(() => schoolProfiles.id, { onDelete: "cascade" }),
    count: pg.integer().notNull().default(1),
    ...timestamps,
  },
  (table) => [
    pg.primaryKey({ columns: [table.dancerId, table.schoolId] }),
    pg.index().on(table.schoolId),
    pg.check("count <= 3", sql`${table.count} <= 3`),
  ]
);

export const featuredPlacements = pg.pgTable(
  "featured_placements",
  {
    id: pg.uuid().primaryKey().defaultRandom(),
    dancerId: pg
      .uuid()
      .notNull()
      .references(() => dancerProfiles.id, { onDelete: "cascade" }),
    schoolId: pg
      .uuid()
      .notNull()
      .references(() => schoolProfiles.id, { onDelete: "cascade" }),
    featuredUntil: pg.timestamp({ withTimezone: true }).notNull(),
    checkoutSessionId: pg.text().unique(),
    paymentIntentId: pg.text(),
    revokedAt: pg.timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    // The school-facing lookup filters by school and an active window.
    pg.index().on(table.schoolId, table.featuredUntil),
    // The dancer-facing lookup lists a dancer's sends newest-first and backs the
    // cooldown check (latest send per program).
    pg.index().on(table.dancerId, table.schoolId, table.createdAt),
  ]
);

export const spotlightRefunds = pg.pgTable("spotlight_refunds", {
  id: pg.uuid().primaryKey().defaultRandom(),
  dancerId: pg
    .uuid()
    .notNull()
    .references(() => dancerProfiles.id, { onDelete: "cascade" }),
  schoolId: pg
    .uuid()
    .notNull()
    .references(() => schoolProfiles.id, { onDelete: "cascade" }),
  checkoutSessionId: pg.text().notNull().unique(),
  paymentIntentId: pg.text().notNull(),
  stripeRefundId: pg.text().notNull(),
  reason: pg.text().notNull(),
  coveringPlacementId: pg
    .uuid()
    .notNull()
    .references(() => featuredPlacements.id, { onDelete: "cascade" }),
  createdAt: timestamps.createdAt,
});

/**
 * One row per Dancer who ever created a dancer profile, kept after the account
 * is deleted. `user_id` deliberately has no foreign key to `users`, so deleting
 * a user leaves its row in place. The public homepage dancer count reads this
 * table so the number never goes down.
 *
 * Written in the same transaction as the `dancer_profiles` insert in
 * `dancers/profile/create-dancer`, the only path that creates a dancer profile
 * (self-serve signups and Dancers registered from an Org roster both onboard
 * through it). Only `role = 'user'` accounts are recorded, matching the
 * previous live count.
 */
export const dancerSignupEvents = pg.pgTable("dancer_signup_events", {
  id: pg.uuid().primaryKey().defaultRandom(),
  userId: pg.uuid().notNull().unique(),
  createdAt: pg.timestamp({ withTimezone: true }).notNull().defaultNow(),
});
