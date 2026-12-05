import { Container, Divider, Text } from "@mantine/core";
import type { MetaFunction } from "react-router";
import { CrowbarDancer } from "~/components/CrowbarDancer";
import { GoldenCrowbarAwardSection } from "~/components/GoldenCrowbarAwardSection";
import { GoldenCrowbarHero } from "~/components/GoldenCrowbarHero";
import { AWARD_2025, AWARD_2026 } from "~/lib/goldenCrowbar";
import { publicPageMeta } from "~/lib/seo";

const PAGE_DESCRIPTION =
  "Celebrating the 2026 and 2025 Golden Crowbar Award winners — recognizing the routebuilders who create and care for climbing in the Bow Valley.";

export const meta: MetaFunction = () =>
  publicPageMeta({
    titlePhrase: "Golden Crowbar Winners",
    description: PAGE_DESCRIPTION,
    pathname: "/goldencrowbar",
  });

export default function GoldenCrowbarWinners() {
  return (
    <main className="crowbar-page">
      <GoldenCrowbarHero year="Winners" intro={PAGE_DESCRIPTION} />

      <Container size="lg" py={48}>
        <GoldenCrowbarAwardSection
          award={AWARD_2026}
          showHeading
          headingAside={<CrowbarDancer className="crowbar-dancer" />}
        />

        <Divider my={48} />

        <GoldenCrowbarAwardSection award={AWARD_2025} showHeading />

        <Text c="dimmed" mt={48}>
          Thank you to everyone who built routes, maintained hardware, nominated routebuilders, and voted!
        </Text>
      </Container>
    </main>
  );
}
