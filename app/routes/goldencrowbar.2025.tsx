import { Anchor, Container, Text } from "@mantine/core";
import { Link, type MetaFunction } from "react-router";
import { GoldenCrowbarAwardSection } from "~/components/GoldenCrowbarAwardSection";
import { GoldenCrowbarHero } from "~/components/GoldenCrowbarHero";
import { AWARD_2025 } from "~/lib/goldenCrowbar";
import { publicPageMeta } from "~/lib/seo";

const GOLDCROW_DESC =
  "Announcing the winners of the 2025 Golden Crowbar Award, recognizing outstanding contributions to the Bow Valley's climbing community.";

export const meta: MetaFunction = () => {
  return publicPageMeta({
    titlePhrase: "Golden Crowbar 2025",
    description: GOLDCROW_DESC,
    pathname: "/goldencrowbar/2025",
  });
};

export default function ContestResults() {
  return (
    <main className="crowbar-page">
      <GoldenCrowbarHero
        year={2025}
        intro={GOLDCROW_DESC}
        before={
          <Anchor component={Link} to="/goldencrowbar" size="sm" className="crowbar-back">
            ← All Golden Crowbar winners
          </Anchor>
        }
      />

      <Container size="lg" py={48}>
        <GoldenCrowbarAwardSection award={AWARD_2025} />

        <Text c="dimmed" mt={48}>
          Thank you to everyone who participated and voted!
        </Text>
      </Container>
    </main>
  );
}
