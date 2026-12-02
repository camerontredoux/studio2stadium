import { DatabaseService } from "#database/service";
import { GetSubscriptionService } from "#modules/subscriptions/get-status/service";
import { imageUrl } from "#utils/image-url";
import { videoThumbnailUrl, videoUrl } from "#utils/video-url";
import { inject } from "@adonisjs/core";

@inject()
export class Service {
  constructor(
    private db: DatabaseService,
    private subscriptions: GetSubscriptionService
  ) {}

  async execute(username: string) {
    const dancer = await this.getDancer(username);

    if (!dancer) return null;

    const { dancerProfile, ...user } = dancer;

    const {
      subscription,
      images,
      avatar,
      videos,
      id,
      orgAccountTier,
      orgAccountTierExpiresAt,
      ...rest
    } = user;

    if (!dancerProfile) return null;

    const tierExpired =
      orgAccountTierExpiresAt && orgAccountTierExpiresAt < new Date();
    const effectiveTier = tierExpired ? null : orgAccountTier;

    const profileImages = images.map((image) => ({
      ...image,
      mediaUrl: imageUrl(image.mediaUrl, "feed"),
      thumbnail: imageUrl(image.mediaUrl, "thumbnail"),
    }));

    const profilePicture = imageUrl(user.avatar, "avatar");

    const profileVideos = videos.map((video) => ({
      ...video,
      mediaUrl: videoUrl(video.mediaId, video.type),
      thumbnail: videoThumbnailUrl(video.mediaId, video.type),
    }));

    // Org access is communicated via orgAccountTier. Subscribed covers Stripe
    // AND premium grants (used for dev/admin overrides — org flows no longer
    // create grants).
    const status = await this.subscriptions.execute(id);

    return {
      ...rest,
      ...dancerProfile,
      avatar: profilePicture,
      images: profileImages,
      videos: profileVideos,
      subscribed: status.subscribed,
      // Full Premium. A Week Pass is `subscribed` but includes no Common
      // Recruit, so coaches don't see its CRV.
      premium: status.access === "premium",
      orgAccountTier: effectiveTier,
      // The tier itself is nulled once the window closes, which leaves the
      // client unable to tell a lapsed org dancer from someone who was never in
      // an org. The upsell is aimed squarely at the former, so say so explicitly.
      orgAccessExpired: Boolean(tierExpired),
    };
  }

  // A school sees only what the profile page shows for the dancer's tier, so
  // hidden media and the CRV video must not reach it in the response either.
  async executeForSchool(username: string) {
    const dancer = await this.execute(username);

    if (!dancer) return null;

    const tier = dancer.subscribed
      ? "premium"
      : (dancer.orgAccountTier ?? "free");

    return {
      ...dancer,
      images: tier === "limited" ? [] : dancer.images,
      videos: tier === "limited" ? [] : dancer.videos,
      submission: dancer.premium ? dancer.submission : null,
    };
  }

  async getDancer(username: string) {
    return await this.db.use((db) =>
      db.query.users.findFirst({
        where: {
          username,
          platforms: {
            platformName: "core",
          },
        },
        columns: {
          id: true,
          displayEmail: true,
          username: true,
          avatar: true,
          phone: true,
          firstName: true,
          lastName: true,
          orgAccountTier: true,
          orgAccountTierExpiresAt: true,
        },
        with: {
          // The gallery merges and orders these client-side.
          images: true,
          videos: true,
          events: {
            orderBy: {
              startDatetime: "asc",
            },
            where: {
              startDatetime: {
                gte: new Date(),
              },
            },
            columns: {
              id: true,
              title: true,
              startDatetime: true,
              endDatetime: true,
              location: true,
              type: true,
            },
            with: {
              organizer: {
                columns: {
                  name: true,
                },
              },
            },
          },
          globalEvents: {
            orderBy: {
              startDatetime: "asc",
            },
            where: {
              startDatetime: {
                gte: new Date(),
              },
            },
            columns: {
              id: true,
              title: true,
              startDatetime: true,
              endDatetime: true,
              location: true,
              type: true,
            },
          },
          subscription: {
            where: {
              status: "active",
            },
          },
          dancerProfile: {
            columns: {
              id: true,
              biography: true,
              biographyFormat: true,
              birthday: true,
              location: true,
              teamLevels: true,
              highSchool: true,
              studio: true,
              gpa: true,
              gradYear: true,
              trainingHours: true,
              tiktok: true,
              instagram: true,
              youtube: true,
            },
            with: {
              skills: true,
              styles: true,
              sports: true,
              // Postgres sorts nulls last ascending, so items the dancer has
              // never reordered follow ordered ones, oldest first.
              references: {
                orderBy: { position: "asc", createdAt: "asc", id: "asc" },
              },
              achievements: {
                orderBy: { position: "asc", createdAt: "asc", id: "asc" },
              },
              submission: true,
            },
          },
        },
      })
    );
  }
}
