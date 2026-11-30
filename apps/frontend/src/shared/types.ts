import { type ApiSchemas } from "@/lib/api/client";

export type FavoritedDancer = ApiSchemas["SchoolsMeFollowingResponse"][number];
export type FollowedSchool = ApiSchemas["DancersMeFollowingResponse"][number];
export type School = ApiSchemas["SchoolsResponse"]["schools"][number];
export type Submission = ApiSchemas["DancersSubmissionsResponse"][number];
export type Dancer = ApiSchemas["DancersResponse"]["dancers"][number];

export type Partner = {
  id: string;
  name: string;
  description: string;
  longDescription?: string;
  logo: string;
  discount?: string;
  website?: string;
  loginUrl?: string;
};

