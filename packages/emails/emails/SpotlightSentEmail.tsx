import React from "react";
import { SpotlightSentEmail } from "../src/templates/SpotlightSentEmail.js";

export default function Preview() {
  return (
    <SpotlightSentEmail
      dancerName="Emma Rivera"
      schoolName="University of Dance"
      dancerProfileUrl="https://studio2stadium.com/emmarivera"
      featuredUntil="Dec 7"
    />
  );
}
