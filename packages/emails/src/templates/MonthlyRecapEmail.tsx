import { Column, Link, Row, Section, Text } from "@react-email/components";
import { Layout } from "../components/Layout.js";
import {
  colors,
  linkStyle,
  unsubscribeTextStyle,
} from "../components/styles.js";

export interface RecapDancer {
  id: string;
  name: string;
  /** Graduation year, e.g. "2027". Rendered as "Class of 2027" when set. */
  classYear: string | null;
  profileUrl: string;
}

export interface MonthlyRecapEmailProps {
  programName: string;
  /** Human-readable month this recap covers, e.g. "October 2026". */
  monthLabel: string;
  /** Short month name used in the greeting line, e.g. "October". */
  monthName: string;
  submissionsAwaitingCount: number;
  reviewUrl: string;
  spotlightDancers: RecapDancer[];
  spotlightCount: number;
  viewSpotlightsUrl: string;
  interestedCount: number;
  newFollowersCount: number;
  /** For You feed (home). Used by the interested-dancers and followers links. */
  homeUrl: string;
  loginUrl: string;
  unsubscribeUrl: string;
}

const HERO_BG = "https://studio2stadium.com/img/monthly-recap-2x.jpg";

const logoWordmark = {
  fontSize: "30px",
  fontWeight: 800,
  letterSpacing: "-0.5px",
  textAlign: "center" as const,
  margin: "0 0 6px",
  color: colors.text,
};

const logoTagline = {
  fontSize: "12px",
  letterSpacing: "3px",
  textAlign: "center" as const,
  margin: 0,
  fontWeight: 600,
  color: colors.primary,
};

const heroCard = {
  backgroundColor: "#141414",
  backgroundImage: `linear-gradient(90deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.6) 45%, rgba(0,0,0,0.15) 100%), url(${HERO_BG})`,
  backgroundSize: "cover",
  backgroundPosition: "center",
  borderRadius: "14px",
  overflow: "hidden" as const,
  margin: "8px 0 4px",
};

const heroTextCol = {
  width: "70%",
  verticalAlign: "middle" as const,
  padding: "36px 28px",
};

const heroSpacerCol = {
  width: "30%",
  padding: 0,
};

const heroLabel = {
  color: colors.primary,
  fontSize: "12px",
  fontWeight: 700,
  letterSpacing: "3px",
  margin: "0 0 10px",
};

const heroTitleWhite = {
  color: "#ffffff",
  fontSize: "30px",
  fontWeight: 700,
  lineHeight: "1.1",
  margin: 0,
};

const heroTitleGold = {
  color: colors.primary,
  fontSize: "30px",
  fontWeight: 700,
  lineHeight: "1.1",
  margin: "0 0 14px",
};

const heroDivider = {
  width: "44px",
  height: "2px",
  backgroundColor: "#6b6b6b",
  margin: 0,
};

const eyebrow = {
  fontSize: "13px",
  fontWeight: 700,
  color: colors.text,
  letterSpacing: "0.5px",
  margin: "20px 0 16px",
};

const introText = {
  fontSize: "16px",
  lineHeight: "1.6",
  color: colors.text,
  textAlign: "left" as const,
  margin: "0 0 4px",
};

const darkCard = {
  backgroundColor: "#141414",
  borderRadius: "14px",
  padding: "28px",
  margin: "24px 0",
};

const goldCard = {
  backgroundColor: "#F8F6F0",
  borderRadius: "14px",
  padding: "28px",
  margin: "24px 0",
};

const darkLabel = {
  color: colors.primary,
  fontSize: "12px",
  fontWeight: 700,
  letterSpacing: "3px",
  margin: "0 0 10px",
};

const darkHeading = {
  color: "#ffffff",
  fontSize: "24px",
  fontWeight: 700,
  lineHeight: "1.2",
  margin: "0 0 6px",
};

const darkLead = {
  color: "#e5e5e5",
  fontSize: "18px",
  lineHeight: "1.4",
  margin: "0 0 18px",
};

const darkBody = {
  color: "#bdbdbd",
  fontSize: "15px",
  lineHeight: "1.6",
  margin: "0 0 14px",
};

const darkStatuses = {
  color: "#d6d6d6",
  fontSize: "15px",
  margin: "0 0 20px",
};

const darkButton = {
  display: "inline-block",
  backgroundColor: colors.primary,
  color: "#ffffff",
  textDecoration: "none",
  fontWeight: "bold" as const,
  fontSize: "15px",
  borderRadius: "8px",
  padding: "13px 28px",
};

const sectionHeading = {
  fontSize: "22px",
  fontWeight: 700,
  color: colors.text,
  margin: 0,
  lineHeight: "1.2",
};

const subSectionHeading = {
  ...sectionHeading,
  fontSize: "18px",
};

const sectionSub = {
  fontSize: "14px",
  color: colors.textMuted,
  margin: "2px 0 0",
};

const dancerName = {
  fontSize: "16px",
  color: colors.text,
  margin: 0,
};

const arrowLink = {
  color: colors.text,
  fontSize: "18px",
  textDecoration: "none",
  fontWeight: 700,
};

const viewAllLink = {
  display: "inline-block",
  color: colors.text,
  fontSize: "15px",
  fontWeight: 600,
  textDecoration: "none",
  border: `1px solid ${colors.border}`,
  borderRadius: "999px",
  padding: "10px 20px",
};

const closingLine = {
  fontSize: "16px",
  lineHeight: "1.6",
  color: colors.text,
  textAlign: "center" as const,
  margin: "28px 0 16px",
};

const closingText = {
  fontSize: "15px",
  lineHeight: "1.6",
  color: colors.text,
  textAlign: "left" as const,
  margin: "16px 0 0",
};

function DancerRow({ dancer, last }: { dancer: RecapDancer; last: boolean }) {
  return (
    <Row
      style={{
        borderBottom: last ? "none" : `1px solid ${colors.border}`,
      }}
    >
      <Column style={{ verticalAlign: "middle", padding: "14px 0" }}>
        <Text style={dancerName}>
          {dancer.name}
          {dancer.classYear && <> &ndash; Class of {dancer.classYear}</>}
        </Text>
      </Column>
      <Column
        style={{
          width: "32px",
          verticalAlign: "middle",
          textAlign: "right" as const,
        }}
      >
        <Link href={dancer.profileUrl} style={arrowLink}>
          &rarr;
        </Link>
      </Column>
    </Row>
  );
}

export function MonthlyRecapEmail({
  programName,
  monthLabel,
  monthName,
  submissionsAwaitingCount,
  reviewUrl,
  spotlightDancers,
  spotlightCount,
  viewSpotlightsUrl,
  interestedCount,
  newFollowersCount,
  homeUrl,
  loginUrl,
  unsubscribeUrl,
}: MonthlyRecapEmailProps) {
  return (
    <Layout
      preview={`Your ${monthName} recruiting recap for ${programName}`}
    >
      <Section style={{ textAlign: "center" as const, padding: "8px 0 20px" }}>
        <Text style={logoWordmark}>
          studio<span style={{ color: colors.primary }}>2</span>stadium
        </Text>
        <Text style={logoTagline}>STAND IN YOUR SPOTLIGHT</Text>
      </Section>

      <Section className="email-recap-hero-mobile" style={heroCard}>
        <Row>
          <Column
            className="email-dancer-hero-cta-col-mobile"
            style={heroTextCol}
          >
            <Text style={heroLabel}>COACH RECAP</Text>
            <Text style={heroTitleWhite}>Your program.</Text>
            <Text style={heroTitleGold}>Your monthly recap.</Text>
            <div style={heroDivider} />
          </Column>
          <Column
            className="email-dancer-hero-logo-mobile"
            style={heroSpacerCol}
          />
        </Row>
      </Section>

      <Text style={eyebrow}>
        {programName} &nbsp;&bull;&nbsp; {monthLabel}
      </Text>
      <Text style={introText}>Hi Coach,</Text>
      <Text style={introText}>
        Here&rsquo;s your program&rsquo;s recruiting activity for {monthName}.
      </Text>

      {/* Submissions awaiting an update */}
      <Section style={darkCard}>
        <Text style={darkLabel}>COMMON RECRUIT</Text>
        <Text style={darkHeading}>Submissions awaiting your update</Text>
        <Text style={darkLead}>
          {submissionsAwaitingCount}{" "}
          {submissionsAwaitingCount === 1 ? "submission" : "submissions"} still
          need a status.
        </Text>
        <Text style={darkBody}>
          Review their videos and let dancers know where they stand with a
          simple status update.
        </Text>
        <Text style={darkStatuses}>
          In Review &nbsp;&bull;&nbsp; Released &nbsp;&bull;&nbsp; Accepted
        </Text>
        <Link href={reviewUrl} style={darkButton}>
          Review submissions
        </Link>
      </Section>

      {/* Dancer spotlights */}
      <Section style={goldCard}>
        <Row>
          <Column style={{ verticalAlign: "middle" }}>
            <Text style={sectionHeading}>Dancer Spotlights</Text>
            <Text style={sectionSub}>
              {spotlightCount}{" "}
              {spotlightCount === 1 ? "spotlight" : "spotlights"} this month
            </Text>
          </Column>
        </Row>

        {spotlightDancers.slice(0, 3).map((dancer, i, shown) => (
          <DancerRow
            key={dancer.id}
            dancer={dancer}
            last={i === shown.length - 1}
          />
        ))}

        <Row style={{ marginTop: "12px" }}>
          <Column>
            <Link href={viewSpotlightsUrl} style={darkButton}>
              View all Dancer Spotlights
            </Link>
          </Column>
        </Row>
      </Section>

      {/* Dancers who showed interest */}
      <Section style={{ margin: "24px 0 0" }}>
        <Row>
          <Column style={{ verticalAlign: "middle" }}>
            <Text style={subSectionHeading}>Dancers who showed interest</Text>
            <Text style={sectionSub}>
              {interestedCount}{" "}
              {interestedCount === 1 ? "dancer" : "dancers"} this month
            </Text>
          </Column>
        </Row>
      </Section>

      <Section style={{ margin: "12px 0 0" }}>
        <Link href={homeUrl} style={viewAllLink}>
          View all interested dancers &rarr;
        </Link>
      </Section>

      {/* New program followers */}
      <Section style={{ margin: "24px 0 0" }}>
        <Row>
          <Column style={{ verticalAlign: "middle" }}>
            <Text style={subSectionHeading}>New program followers</Text>
            <Text style={sectionSub}>
              {newFollowersCount}{" "}
              {newFollowersCount === 1 ? "dancer" : "dancers"} this month
            </Text>
          </Column>
        </Row>
      </Section>

      <Section style={{ margin: "12px 0 0" }}>
        <Link href={homeUrl} style={viewAllLink}>
          View followers &rarr;
        </Link>
      </Section>

      {/* Log in prompt */}
      <Text style={closingLine}>
        See the latest videos, photos, and achievements from dancers you follow.
      </Text>
      <Section style={{ textAlign: "center" as const, margin: "0 0 8px" }}>
        <Link href={loginUrl} style={darkButton}>
          Log in to see updates
        </Link>
      </Section>

      <div
        style={{
          height: "1px",
          backgroundColor: colors.border,
          margin: "28px 0 0",
        }}
      />

      <Text style={closingText}>
        Thank you for the time, care, and commitment you give to your program
        and the dancers navigating this process. We appreciate everything you do
        and are here to support you with tools that make recruiting more
        manageable, communication clearer, and the experience more transparent
        for everyone.
      </Text>
      <Text style={{ ...closingText, fontWeight: "bold" }}>
        The Studio 2 Stadium Team
      </Text>
      <Text style={unsubscribeTextStyle}>
        Don&rsquo;t want these emails?{" "}
        <Link href={unsubscribeUrl} style={linkStyle}>
          Unsubscribe
        </Link>
      </Text>
    </Layout>
  );
}

export default MonthlyRecapEmail;
