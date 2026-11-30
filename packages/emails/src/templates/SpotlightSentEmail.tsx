import { Text } from "@react-email/components";
import { Layout } from "../components/Layout.js";
import { Button } from "../components/Button.js";
import { paragraphStyle } from "../components/styles.js";

export interface SpotlightSentEmailProps {
  schoolName: string;
  dancerName: string;
  dancerProfileUrl: string;
  featuredUntil: string;
}

export function SpotlightSentEmail({
  schoolName,
  dancerName,
  dancerProfileUrl,
  featuredUntil,
}: SpotlightSentEmailProps) {
  return (
    <Layout preview={`${dancerName} sent ${schoolName} a Priority Spotlight`}>
      <Text style={paragraphStyle}>Great news!</Text>
      <Text style={paragraphStyle}>
        <strong>{dancerName}</strong> sent <strong>{schoolName}</strong> a
        Priority Spotlight.
      </Text>
      <Text style={paragraphStyle}>
        They're featured in your Priority Spotlights through {featuredUntil}.
      </Text>
      <Button href={dancerProfileUrl}>View Their Profile</Button>
    </Layout>
  );
}

export default SpotlightSentEmail;
