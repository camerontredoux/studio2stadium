import { db } from "#database/connection";
import { notifications } from "#database/schema/notifications";
import { imageUrl } from "#utils/image-url";
import { inject } from "@adonisjs/core";
import { and, desc, eq, gte, lt } from "drizzle-orm";

// Content types stored by the Go event processor
type NotificationContent =
  | { type: "school.interest"; dancerId: string }
  | { type: "school.spotlight"; dancerId: string }
  | { type: "dancer.favorite"; schoolId: string; platform: string }
  | { type: "school.followed"; dancerId: string }
  | { type: "crv.submission"; dancerId: string; videoId: string }
  | { type: "dancer.profile-viewed"; schoolId: string }
  | { type: "dancer.prospect-status"; schoolId: string; status: string }
  | {
      type:
        | "dancer.image-uploaded"
        | "dancer.video-uploaded"
        | "dancer.reference-added"
        | "dancer.achievement-added";
      dancerId: string;
      updateType: string;
    }
  | { type: "school.event-created"; schoolId: string; eventId: string }
  | {
      type: "school.image-uploaded" | "school.video-uploaded";
      schoolId: string;
      updateType: string;
    }
  | { type: "event.attended"; userId: string; eventId: string }
  | { type: "video.ready"; videoId: string }
  | { type: "video.failed"; errorMessage: string }
  | { type: "school.approved"; schoolId: string }
  | { type: "blog.post-created"; postId: string }
  | { type: "library.video-added"; videoId: string };

type EnrichedNotification = {
  id: string;
  type: string;
  createdAt: Date;
  read: boolean;
  actor: {
    name: string;
    username: string;
    avatar: string | null;
    profileUrl: string;
  } | null;
  message: string;
  link: string | null;
  metadata?: Record<string, unknown>;
};

type PaginatedResponse = {
  data: EnrichedNotification[];
  nextCursor: string | null;
};

type NotificationRow = typeof notifications.$inferSelect;

type Actor = NonNullable<EnrichedNotification["actor"]>;

type Lookups = {
  dancers: Map<string, Actor>;
  schools: Map<string, Actor>;
  users: Map<string, Actor>;
  events: Map<string, { id: string; title: string }>;
  posts: Map<string, { id: string; title: string; slug: string }>;
  libraryVideos: Map<string, { id: string; title: string; category: string }>;
};

const PAGE_SIZE = 20;

function personActor(user: {
  firstName: string;
  lastName: string;
  username: string;
  avatar: string | null;
}): Actor {
  return {
    name: `${user.firstName} ${user.lastName}`,
    username: user.username,
    avatar: imageUrl(user.avatar, "avatar"),
    profileUrl: `/${user.username}`,
  };
}

function schoolActor(school: {
  name: string;
  user: { username: string; avatar: string | null };
}): Actor {
  return {
    name: school.name,
    username: school.user.username,
    avatar: imageUrl(school.user.avatar, "avatar"),
    profileUrl: `/explore/${school.user.username}`,
  };
}

@inject()
export class Service {
  async execute(userId: string, cursor?: string): Promise<PaginatedResponse> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const cursorDate = cursor ? new Date(cursor) : null;

    const conditions = [
      eq(notifications.userId, userId),
      gte(notifications.createdAt, thirtyDaysAgo),
    ];

    if (cursorDate) {
      conditions.push(lt(notifications.createdAt, cursorDate));
    }

    const userNotifs = await db
      .select()
      .from(notifications)
      .where(and(...conditions))
      .orderBy(desc(notifications.createdAt))
      .limit(PAGE_SIZE + 1);

    const hasMore = userNotifs.length > PAGE_SIZE;
    const notificationsToProcess = hasMore
      ? userNotifs.slice(0, PAGE_SIZE)
      : userNotifs;

    const lookups = await this.loadLookups(notificationsToProcess);

    const enriched = notificationsToProcess.flatMap((notif) => {
      const result = this.enrichNotification(notif, lookups);
      return result ? [result] : [];
    });

    const lastNotification = enriched[enriched.length - 1];
    const nextCursor =
      hasMore && lastNotification
        ? lastNotification.createdAt.toISOString()
        : null;

    return { data: enriched, nextCursor };
  }

  /**
   * Loads every dancer, school, user, event, post and library video the page
   * refers to, one query per kind, so the page costs a fixed number of
   * queries however many rows it holds.
   */
  private async loadLookups(rows: NotificationRow[]): Promise<Lookups> {
    const ids = {
      dancers: new Set<string>(),
      schools: new Set<string>(),
      users: new Set<string>(),
      events: new Set<string>(),
      posts: new Set<string>(),
      libraryVideos: new Set<string>(),
    };

    for (const row of rows) {
      const content = row.content as NotificationContent;
      switch (content.type) {
        case "school.interest":
        case "school.spotlight":
        case "school.followed":
        case "crv.submission":
        case "dancer.image-uploaded":
        case "dancer.video-uploaded":
        case "dancer.reference-added":
        case "dancer.achievement-added":
          ids.dancers.add(content.dancerId);
          break;
        case "dancer.favorite":
        case "dancer.profile-viewed":
        case "dancer.prospect-status":
        case "school.image-uploaded":
        case "school.video-uploaded":
        case "school.approved":
          ids.schools.add(content.schoolId);
          break;
        case "school.event-created":
          ids.schools.add(content.schoolId);
          ids.events.add(content.eventId);
          break;
        case "event.attended":
          ids.users.add(content.userId);
          ids.events.add(content.eventId);
          break;
        case "blog.post-created":
          ids.posts.add(content.postId);
          break;
        case "library.video-added":
          ids.libraryVideos.add(content.videoId);
          break;
      }
    }

    const [dancers, schools, users, events, posts, libraryVideos] =
      await Promise.all([
        ids.dancers.size
          ? db.query.dancerProfiles.findMany({
              where: { id: { in: [...ids.dancers] } },
              columns: { id: true },
              with: {
                user: {
                  columns: {
                    firstName: true,
                    lastName: true,
                    username: true,
                    avatar: true,
                  },
                },
              },
            })
          : [],
        ids.schools.size
          ? db.query.schoolProfiles.findMany({
              where: { id: { in: [...ids.schools] } },
              columns: { id: true, name: true },
              with: { user: { columns: { username: true, avatar: true } } },
            })
          : [],
        ids.users.size
          ? db.query.users.findMany({
              where: { id: { in: [...ids.users] } },
              columns: {
                id: true,
                firstName: true,
                lastName: true,
                username: true,
                avatar: true,
              },
            })
          : [],
        ids.events.size
          ? db.query.danceEvents.findMany({
              where: { id: { in: [...ids.events] } },
              columns: { id: true, title: true },
            })
          : [],
        ids.posts.size
          ? db.query.posts.findMany({
              where: { id: { in: [...ids.posts] } },
              columns: { id: true, title: true, slug: true },
            })
          : [],
        ids.libraryVideos.size
          ? db.query.library.findMany({
              where: { id: { in: [...ids.libraryVideos] } },
              columns: { id: true, title: true, category: true },
            })
          : [],
      ]);

    return {
      dancers: new Map(
        dancers.flatMap((d) => (d.user ? [[d.id, personActor(d.user)]] : []))
      ),
      schools: new Map(
        schools.flatMap((s) =>
          s.user ? [[s.id, schoolActor({ name: s.name, user: s.user })]] : []
        )
      ),
      users: new Map(users.map((u) => [u.id, personActor(u)])),
      events: new Map(events.map((e) => [e.id, e])),
      posts: new Map(posts.map((p) => [p.id, p])),
      libraryVideos: new Map(libraryVideos.map((v) => [v.id, v])),
    };
  }

  private enrichNotification(
    notif: NotificationRow,
    lookups: Lookups
  ): EnrichedNotification | null {
    const content = notif.content as NotificationContent;
    const base = {
      id: notif.id,
      type: content.type,
      createdAt: notif.createdAt,
      read: notif.seenAt !== null,
    };

    const fromDancer = (
      dancerId: string,
      options: {
        message: string;
        link?: string;
        metadata?: Record<string, unknown>;
      }
    ): EnrichedNotification | null => {
      const actor = lookups.dancers.get(dancerId);
      if (!actor) return null;
      return {
        ...base,
        actor,
        message: options.message,
        link: options.link ?? actor.profileUrl,
        metadata: options.metadata,
      };
    };

    const fromSchool = (
      schoolId: string,
      options: { message: string; metadata?: Record<string, unknown> }
    ): EnrichedNotification | null => {
      const actor = lookups.schools.get(schoolId);
      if (!actor) return null;
      return {
        ...base,
        actor,
        message: options.message,
        link: actor.profileUrl,
        metadata: options.metadata,
      };
    };

    const eventMetadata = (eventId: string) => {
      const event = lookups.events.get(eventId);
      return {
        event,
        metadata: {
          eventId,
          eventTitle: event?.title,
          eventLink: event ? `/events/${event.id}` : null,
        },
      };
    };

    switch (content.type) {
      case "school.interest":
        return fromDancer(content.dancerId, {
          message: "showed interest in your school",
        });

      case "school.spotlight":
        return fromDancer(content.dancerId, {
          message: "sent your program a Priority Spotlight",
          link: `/recruiting/priority-spotlights`,
        });

      case "dancer.favorite":
        return fromSchool(content.schoolId, {
          message: "added you to their favorites",
          metadata: { platform: content.platform },
        });

      case "school.followed":
        return fromDancer(content.dancerId, {
          message: "followed your school",
        });

      case "crv.submission":
        return fromDancer(content.dancerId, {
          message: "submitted a recruiting video",
          link: `/recruiting/submissions`,
          metadata: { videoId: content.videoId },
        });

      case "dancer.profile-viewed":
        return fromSchool(content.schoolId, {
          message: "viewed your profile",
        });

      case "dancer.prospect-status":
        return fromSchool(content.schoolId, {
          message: `updated your status to ${content.status}`,
          metadata: { status: content.status },
        });

      case "dancer.image-uploaded":
      case "dancer.video-uploaded":
      case "dancer.reference-added":
      case "dancer.achievement-added":
        return fromDancer(content.dancerId, {
          message: this.getProfileUpdateMessage(content.updateType),
        });

      case "school.event-created": {
        const actor = lookups.schools.get(content.schoolId);
        if (!actor) return null;
        const { event, metadata } = eventMetadata(content.eventId);
        return {
          ...base,
          actor,
          message: "created a new event",
          link: event ? `/events/${event.id}` : actor.profileUrl,
          metadata,
        };
      }

      case "school.image-uploaded":
      case "school.video-uploaded":
        return fromSchool(content.schoolId, {
          message: `uploaded a new ${content.updateType}`,
        });

      case "event.attended": {
        const actor = lookups.users.get(content.userId);
        if (!actor) return null;
        return {
          ...base,
          actor,
          message: "is attending your event",
          link: actor.profileUrl,
          metadata: eventMetadata(content.eventId).metadata,
        };
      }

      case "video.ready":
        return {
          ...base,
          actor: null,
          message: "Your video has finished processing and is now live",
          link: null,
          metadata: { videoId: content.videoId },
        };

      case "video.failed":
        return {
          ...base,
          actor: null,
          message: `Your video failed to process: ${content.errorMessage}`,
          link: null,
          metadata: { errorMessage: content.errorMessage },
        };

      case "school.approved": {
        const actor = lookups.schools.get(content.schoolId);
        if (!actor) return null;
        return {
          ...base,
          actor,
          message: "just joined the platform",
          link: actor.profileUrl,
        };
      }

      case "blog.post-created": {
        const post = lookups.posts.get(content.postId);
        if (!post) return null;
        return {
          ...base,
          actor: null,
          message: `New blog post: ${post.title}`,
          link: `/blog/${post.slug}`,
          metadata: { postId: content.postId, slug: post.slug },
        };
      }

      case "library.video-added": {
        const video = lookups.libraryVideos.get(content.videoId);
        if (!video) return null;
        return {
          ...base,
          actor: null,
          message: `New training video: ${video.title}`,
          link: `/library/${video.category}`,
          metadata: { videoId: content.videoId, category: video.category },
        };
      }

      default:
        return null;
    }
  }

  private getProfileUpdateMessage(updateType: string): string {
    switch (updateType) {
      case "image":
        return "uploaded a new profile image";
      case "video":
        return "uploaded a new video";
      case "reference":
        return "added a new reference";
      case "achievement":
        return "added a new achievement";
      default:
        return "updated their profile";
    }
  }
}
