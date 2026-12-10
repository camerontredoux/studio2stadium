import { test } from "@japa/runner";
import mail from "@adonisjs/mail/services/main";
import { DateTime } from "luxon";
import { db } from "#database/connection";
import { dancerProfiles, featuredPlacements } from "#database/schema/dancers";
import { schoolProfiles } from "#database/schema/schools";
import { users } from "#database/schema/users";
import SendMonthlyRecapService from "./send-monthly-recap.ts";

let seq = 0;

function denver(iso: string) {
  return DateTime.fromISO(iso, { zone: "America/Denver" }).toJSDate();
}

async function makeUser(type: "dancer" | "school", notifications = true) {
  seq += 1;
  const handle = `recap-${type}-${Date.now()}-${seq}`;
  const [user] = await db
    .insert(users)
    .values({
      username: handle,
      email: `${handle}@example.com`,
      role: "user",
      type,
      displayEmail: `${handle}@example.com`,
      firstName: "Ava",
      lastName: "Blank",
      password: "x",
      notifications,
    })
    .returning();
  return user!;
}

async function makeSchool(notifications = true) {
  const user = await makeUser("school", notifications);
  const [school] = await db
    .insert(schoolProfiles)
    .values({
      userId: user.id,
      name: `School ${user.username}`,
      location: "CO",
    })
    .returning();
  return { user, school: school! };
}

async function makeDancer() {
  const user = await makeUser("dancer");
  const [dancer] = await db
    .insert(dancerProfiles)
    .values({ userId: user.id, birthday: "2008-01-01", location: "CO" })
    .returning();
  return dancer!;
}

async function spotlight(
  schoolId: string,
  dancerId: string,
  revokedAt: Date | null = null
) {
  await db.insert(featuredPlacements).values({
    dancerId,
    schoolId,
    createdAt: denver("2026-12-10T12:00:00"),
    featuredUntil: denver("2026-12-17T12:00:00"),
    revokedAt,
  });
}

async function sendJanuaryRecap() {
  const mailer = mail.fake();
  await new SendMonthlyRecapService({ enabled: true }).run({
    now: denver("2027-01-01T00:00:00"),
  });
  return mailer;
}

test.group("SendMonthlyRecapService", (group) => {
  group.each.setup(async () => {
    await db.delete(featuredPlacements).execute();
    await db.delete(dancerProfiles).execute();
    await db.delete(schoolProfiles).execute();
    await db.delete(users).execute();
  });

  group.each.teardown(() => {
    mail.restore();
  });

  test("counts live Spotlights and leaves out revoked ones", async () => {
    const { user, school } = await makeSchool();
    const live = await makeDancer();
    const revoked = await makeDancer();
    await spotlight(school.id, live.id);
    await spotlight(school.id, revoked.id, new Date());

    const mailer = await sendJanuaryRecap();

    const [sent] = mailer.mails.sent((m) => m.message.hasTo(user.email));
    sent!.message.assertHtmlIncludes(
      />1(<!-- -->| )+spotlight(<!-- -->| )+this month/
    );
  });

  test("links to unsubscribe and omits a class year the dancer never set", async ({
    assert,
  }) => {
    const { user, school } = await makeSchool();
    const dancer = await makeDancer();
    await spotlight(school.id, dancer.id);

    const mailer = await sendJanuaryRecap();

    const [sent] = mailer.mails.sent((m) => m.message.hasTo(user.email));
    sent!.message.assertHtmlIncludes(/href="[^"]*\/unsubscribe\?token=/);
    assert.notInclude(String(sent!.message.toJSON().message.html), "Class of");
  });

  test("does not email a coach who unsubscribed", async () => {
    const { school } = await makeSchool(false);
    const dancer = await makeDancer();
    await spotlight(school.id, dancer.id);

    const mailer = await sendJanuaryRecap();

    mailer.mails.assertNoneSent();
  });
});
