import { orgLogoUrl } from "#shared/org/logo-url";
import { DatabaseService } from "#database/service";
import { orgEvents } from "#database/schema/org-events";
import { organizations } from "#database/schema/organizations";
import {
  orgDefaultTimezone,
  resolveEventZone,
  todayInZone,
} from "#utils/event-time";
import { inject } from "@adonisjs/core";
import { asc } from "drizzle-orm";

export interface PublicOrgEntry {
  id: string;
  slug: string;
  name: string;
  logoUrl: string | null;
  primaryColor: string | null;
}

/**
 * Public directory for the org sign-in picker. An Org has no access window of
 * its own, so it leaves the picker once its last Org Event has ended: on the
 * day after that event's `endDate` in the event's zone. An Org with no events
 * stays listed.
 */
@inject()
export class ListOrgsService {
  constructor(private db: DatabaseService) {}

  async execute(): Promise<PublicOrgEntry[]> {
    const { orgs, events } = await this.db.use(async (db) => ({
      orgs: await db
        .select({
          id: organizations.id,
          slug: organizations.slug,
          name: organizations.name,
          logoUrl: organizations.logoUrl,
          primaryColor: organizations.primaryColor,
          settings: organizations.settings,
        })
        .from(organizations)
        .orderBy(asc(organizations.name)),
      events: await db
        .select({
          orgId: orgEvents.orgId,
          endDate: orgEvents.endDate,
          timezone: orgEvents.timezone,
        })
        .from(orgEvents),
    }));

    const eventsByOrg = Map.groupBy(events, (event) => event.orgId);
    return orgs
      .filter((org) => {
        const ownEvents = eventsByOrg.get(org.id);
        if (!ownEvents) return true;
        const orgZone = orgDefaultTimezone(org.settings);
        return ownEvents.some(
          (event) =>
            event.endDate >=
            todayInZone(resolveEventZone(event.timezone, orgZone))
        );
      })
      .map(({ id, slug, name, logoUrl, primaryColor }) => ({
        id,
        slug,
        name,
        logoUrl: orgLogoUrl(logoUrl),
        primaryColor,
      }));
  }
}
