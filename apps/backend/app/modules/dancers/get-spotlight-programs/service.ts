import { orgMemberships } from "#database/schema/organizations";
import { schoolApplications, schoolProfiles } from "#database/schema/schools";
import { users } from "#database/schema/users";
import { DatabaseService } from "#database/service";
import { imageUrl } from "#utils/image-url";
import { inject } from "@adonisjs/core";
import {
  and,
  asc,
  eq,
  notExists,
  notInArray,
  or,
  isNull,
  sql,
} from "drizzle-orm";

const INTERNAL_PROGRAM_USERNAMES = ["summittesting", "s_gunnarnugent_mpbjdpru"];

@inject()
export class Service {
  constructor(private db: DatabaseService) {}

  async execute() {
    const programs = await this.db.use((db) =>
      db
        .select({
          id: schoolProfiles.id,
          name: schoolProfiles.name,
          username: users.username,
          avatar: users.avatar,
        })
        .from(schoolProfiles)
        .innerJoin(users, eq(users.id, schoolProfiles.userId))
        .leftJoin(
          schoolApplications,
          eq(schoolApplications.schoolId, schoolProfiles.id)
        )
        .where(
          and(
            eq(users.role, "user"),
            eq(users.verified, true),
            notInArray(
              sql`lower(${users.username})`,
              INTERNAL_PROGRAM_USERNAMES
            ),
            or(
              isNull(schoolApplications.status),
              notInArray(schoolApplications.status, ["pending", "rejected"])
            ),
            notExists(
              db
                .select({ id: orgMemberships.id })
                .from(orgMemberships)
                .where(
                  and(
                    eq(orgMemberships.userId, users.id),
                    eq(orgMemberships.role, "admin")
                  )
                )
            )
          )
        )
        .orderBy(asc(schoolProfiles.name))
    );

    return programs.map((program) => ({
      ...program,
      avatar: imageUrl(program.avatar, "avatar"),
    }));
  }
}
