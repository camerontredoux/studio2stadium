import { db } from "#database/connection";
import { danceEvents } from "#database/schema/events";
import { follows } from "#database/schema/profiles";
import { DatabaseService } from "#database/service";
import { imageUrl } from "#utils/image-url";
import { inject } from "@adonisjs/core";
import { eq } from "drizzle-orm";
import { Validator } from "./validator.ts";

type SchoolProfileWhere = NonNullable<
  Parameters<typeof db.query.schoolProfiles.findMany>[0]
>["where"];

export const SCHOOLS_PAGE_SIZE = 20;

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

@inject()
export class Service {
  constructor(private db: DatabaseService) {}

  /**
   * Lists schools by name. With a page number it returns that page of
   * `SCHOOLS_PAGE_SIZE` schools and the next page number, or null on the
   * last page. Without one it returns every school.
   */
  async execute(
    filters: Validator,
    override: boolean,
    userId: string,
    page: number | null
  ) {
    const wheres = this.buildFilters(filters, userId);

    const rows = await this.db.use((db) =>
      db.query.schoolProfiles.findMany({
        where: {
          ...wheres,
          user: {
            role: override ? undefined : "user",
            verified: true,
          },
          NOT: {
            application: { status: { in: ["pending", "rejected"] } },
          },
        },
        columns: {
          id: true,
          name: true,
          location: true,
          division: true,
          gpa: true,
          size: true,
          createdAt: true,
        },
        with: {
          user: {
            columns: {
              avatar: true,
              username: true,
            },
          },
        },
        orderBy: {
          name: "asc",
          id: "asc",
        },
        ...(page === null
          ? {}
          : {
              limit: SCHOOLS_PAGE_SIZE + 1,
              offset: page * SCHOOLS_PAGE_SIZE,
            }),
        extras: {
          events: (table) =>
            db.$count(danceEvents, eq(danceEvents.schoolId, table.id)),
          followers: (table) =>
            db.$count(follows, eq(follows.schoolId, table.id)),
        },
      })
    );

    const hasNextPage = page !== null && rows.length > SCHOOLS_PAGE_SIZE;

    const schools = rows
      .slice(0, page === null ? undefined : SCHOOLS_PAGE_SIZE)
      .flatMap(({ user, ...schoolProfile }) => {
        if (!user) return [];
        return [
          {
            ...schoolProfile,
            username: user.username,
            avatar: imageUrl(user.avatar, "avatar"),
          },
        ];
      });

    return { schools, nextPage: hasNextPage ? page + 1 : null };
  }

  buildFilters(filters: Validator, userId: string) {
    const where: SchoolProfileWhere = {};

    if (filters.name) {
      where.name = { ilike: `%${escapeLike(filters.name)}%` };
    }
    if (filters.following) {
      where.followers = {
        userId,
      };
    }
    if (filters.upcomingEvents) {
      where.events = {
        startDatetime: {
          gte: new Date(),
        },
      };
    }
    if (filters.location) {
      where.location = filters.location;
    }
    if (filters.gpaRange) {
      where.gpa = {
        gte: filters.gpaRange.min,
        lte: filters.gpaRange.max,
      };
    }
    if (filters.division) {
      where.division = {
        in: filters.division,
      };
    }
    if (filters.sports) {
      where.sports = {
        slug: {
          in: filters.sports,
        },
      };
    }
    if (filters.styles) {
      where.styles = {
        slug: {
          in: filters.styles,
        },
      };
    }
    if (filters.competitiveCircuit) {
      where.competitiveCircuit = filters.competitiveCircuit;
    }
    if (filters.teamSelection) {
      where.teamSelection = filters.teamSelection;
    }

    return where;
  }
}
