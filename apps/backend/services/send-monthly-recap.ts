import { db } from "#database/connection";
import { crvSubmissions } from "#database/schema/crv";
import {
  dancerProfiles,
  featuredPlacements,
  interests,
} from "#database/schema/dancers";
import { follows } from "#database/schema/profiles";
import { schoolProfiles } from "#database/schema/schools";
import { users } from "#database/schema/users";
import { sendThrottledEmails } from "#shared/org/throttled-email-sender";
import { MonthlyRecapMail } from "#shared/recap-emails/recap-email";
import { previousMonth } from "#shared/recap-emails/recap-month";
import env from "#start/env";
import mail from "@adonisjs/mail/services/main";
import type { RecapDancer } from "@stos/emails";
import {
  and,
  type Column,
  desc,
  eq,
  gte,
  inArray,
  isNull,
  lt,
} from "drizzle-orm";

/** How many dancers the spotlights section lists; the template also caps at 3. */
const MAX_SPOTLIGHTS_SHOWN = 3;

interface SchoolActivity {
  spotlightCount: number;
  spotlightDancers: RecapDancer[];
  interestedCount: number;
  newFollowersCount: number;
  submissionsAwaitingCount: number;
}

export interface MonthlyRecapResult {
  recipients: number;
  sent: number;
  failed: number;
  skipped: boolean;
  dryRun: boolean;
  /** The covered month, e.g. "December 2026". */
  month: string;
}

interface Options {
  /** Overrides CRON_EMAILS_ENABLED. Tests pass this explicitly. */
  enabled?: boolean;
}

/**
 * Sends each program its monthly recruiting recap: dancer spotlights received,
 * dancers who showed interest, new followers, and submissions still awaiting a
 * status. Runs on the 1st, recapping the month that just ended.
 *
 * Only programs with at least one of those four signals for the covered month
 * are emailed — a school with nothing to report is skipped rather than sent a
 * hollow all-zeros recap.
 */
export default class SendMonthlyRecapService {
  constructor(private options: Options = {}) {}

  async run(
    opts: { dryRun?: boolean; now?: Date } = {}
  ): Promise<MonthlyRecapResult> {
    const dryRun = opts.dryRun ?? false;
    const now = opts.now ?? new Date();
    const enabled =
      this.options.enabled ?? env.get("CRON_EMAILS_ENABLED") === true;

    const month = previousMonth(now);
    const siteUrl = env.get("SITE_URL").replace(/\/$/, "");

    const inMonth = (column: Column) =>
      and(gte(column, month.start), lt(column, month.end));

    // Spotlights received this month, newest first, with the dancer identity the
    // email lists. One row per placement, so the row count is the true total.
    const spotlightRows = await db
      .select({
        schoolId: featuredPlacements.schoolId,
        dancerId: dancerProfiles.id,
        firstName: users.firstName,
        lastName: users.lastName,
        username: users.username,
        gradYear: dancerProfiles.gradYear,
      })
      .from(featuredPlacements)
      .innerJoin(
        dancerProfiles,
        eq(dancerProfiles.id, featuredPlacements.dancerId)
      )
      .innerJoin(users, eq(users.id, dancerProfiles.userId))
      .where(
        and(
          inMonth(featuredPlacements.createdAt),
          isNull(featuredPlacements.revokedAt)
        )
      )
      .orderBy(desc(featuredPlacements.createdAt));

    // Counts only — interested dancers and followers are shown as totals, not
    // listed by name — so we pull just the school id and tally in memory.
    const interestRows = await db
      .select({ schoolId: interests.schoolId })
      .from(interests)
      .where(inMonth(interests.createdAt));

    const followRows = await db
      .select({ schoolId: follows.schoolId })
      .from(follows)
      .where(inMonth(follows.createdAt));

    // Submissions awaiting a status reflect the current backlog, not the month.
    const pendingRows = await db
      .select({ schoolId: crvSubmissions.schoolId })
      .from(crvSubmissions)
      .where(inArray(crvSubmissions.status, ["pending", "in_review"]));

    const activity = new Map<string, SchoolActivity>();
    const ensure = (schoolId: string): SchoolActivity => {
      let entry = activity.get(schoolId);
      if (!entry) {
        entry = {
          spotlightCount: 0,
          spotlightDancers: [],
          interestedCount: 0,
          newFollowersCount: 0,
          submissionsAwaitingCount: 0,
        };
        activity.set(schoolId, entry);
      }
      return entry;
    };

    for (const row of spotlightRows) {
      const entry = ensure(row.schoolId);
      entry.spotlightCount += 1;
      if (entry.spotlightDancers.length < MAX_SPOTLIGHTS_SHOWN) {
        entry.spotlightDancers.push({
          id: row.dancerId,
          name: `${row.firstName} ${row.lastName}`.trim(),
          classYear: row.gradYear ? String(row.gradYear) : null,
          profileUrl: `${siteUrl}/${row.username}`,
        });
      }
    }
    for (const row of interestRows) ensure(row.schoolId).interestedCount += 1;
    for (const row of followRows) ensure(row.schoolId).newFollowersCount += 1;
    for (const row of pendingRows) {
      ensure(row.schoolId).submissionsAwaitingCount += 1;
    }

    const schoolIds = [...activity.keys()];
    if (schoolIds.length === 0) {
      return {
        recipients: 0,
        sent: 0,
        failed: 0,
        skipped: !dryRun && !enabled,
        dryRun,
        month: month.label,
      };
    }

    // Resolve each active school's owner, dropping anyone who opted out of
    // notifications. `activity` only holds schools with something to report, so
    // every recipient here is a non-empty recap.
    const recipients = await db
      .select({
        schoolId: schoolProfiles.id,
        schoolName: schoolProfiles.name,
        userId: users.id,
        email: users.email,
      })
      .from(schoolProfiles)
      .innerJoin(users, eq(users.id, schoolProfiles.userId))
      .where(
        and(
          inArray(schoolProfiles.id, schoolIds),
          eq(users.notifications, true)
        )
      );

    if (!dryRun && !enabled) {
      console.log(
        `[MonthlyRecap]: CRON_EMAILS_ENABLED is off; skipping ${recipients.length} recipient(s)`
      );
      return {
        recipients: recipients.length,
        sent: 0,
        failed: 0,
        skipped: true,
        dryRun,
        month: month.label,
      };
    }

    if (dryRun) {
      console.log(`[MonthlyRecap][dry-run]: covering ${month.label}`);
      for (const r of recipients) {
        const a = activity.get(r.schoolId)!;
        console.log(
          `[MonthlyRecap][dry-run]: would email ${r.email} (${r.schoolName}) — ${a.spotlightCount} spotlights, ${a.interestedCount} interested, ${a.newFollowersCount} followers, ${a.submissionsAwaitingCount} awaiting`
        );
      }
      return {
        recipients: recipients.length,
        sent: 0,
        failed: 0,
        skipped: false,
        dryRun,
        month: month.label,
      };
    }

    const { sent, failed } = await sendThrottledEmails(
      recipients.map((recipient) => {
        const a = activity.get(recipient.schoolId)!;
        return {
          recipient: recipient.email,
          send: async () => {
            await mail.send(
              new MonthlyRecapMail({
                email: recipient.email,
                userId: recipient.userId,
                programName: recipient.schoolName,
                monthLabel: month.label,
                monthName: month.name,
                submissionsAwaitingCount: a.submissionsAwaitingCount,
                spotlightDancers: a.spotlightDancers,
                spotlightCount: a.spotlightCount,
                interestedCount: a.interestedCount,
                newFollowersCount: a.newFollowersCount,
              })
            );
          },
        };
      }),
      {
        onTerminalFailure: (task, error) => {
          console.error(
            `[MonthlyRecap]: failed to email ${task.recipient}:`,
            error
          );
        },
      }
    );

    console.log(
      `[MonthlyRecap]: ${month.label}, sent ${sent}/${recipients.length}, ${failed} failed`
    );

    return {
      recipients: recipients.length,
      sent,
      failed,
      skipped: false,
      dryRun,
      month: month.label,
    };
  }
}
