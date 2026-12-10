import React from "react";
import { MonthlyRecapEmail } from "../src/templates/MonthlyRecapEmail.js";

export default function Preview() {
  return (
    <MonthlyRecapEmail
      programName="Program Name"
      monthLabel="October 2026"
      monthName="October"
      submissionsAwaitingCount={6}
      reviewUrl="https://app.studio2stadium.com/recruiting/submissions"
      spotlightDancers={[
        {
          id: "1",
          name: "Emma Wilson",
          classYear: "2027",
          profileUrl: "https://app.studio2stadium.com/explore/emma-wilson",
        },
        {
          id: "2",
          name: "Maya Davis",
          classYear: "2027",
          profileUrl: "https://app.studio2stadium.com/explore/maya-davis",
        },
        {
          id: "3",
          name: "Ava Thompson",
          classYear: "2028",
          profileUrl: "https://app.studio2stadium.com/explore/ava-thompson",
        },
      ]}
      spotlightCount={5}
      viewSpotlightsUrl="https://app.studio2stadium.com/recruiting/spotlights"
      interestedCount={3}
      newFollowersCount={8}
      homeUrl="https://app.studio2stadium.com/feed"
      loginUrl="https://app.studio2stadium.com/login"
      unsubscribeUrl="https://api.studio2stadium.com/unsubscribe?token=preview"
    />
  );
}
