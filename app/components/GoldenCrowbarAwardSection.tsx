import type { ReactNode } from "react";
import { Badge, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { IconMedal, IconTrophy } from "@tabler/icons-react";
import { CROWBAR_GOLD } from "~/components/GoldenCrowbarHero";
import type { GoldenCrowbarAward } from "~/lib/goldenCrowbar";

const TOPO_LINK_PATTERN = /(\[[^\]]+\]\(https:\/\/app\.tabvar\.org\/topos[^)]+\))/g;
const TOPO_LINK_MATCH = /^\[([^\]]+)\]\((https:\/\/app\.tabvar\.org\/topos[^)]+)\)$/;

function TopoRichText({ text }: { text: string }) {
  const parts = text.split(TOPO_LINK_PATTERN);
  return (
    <>
      {parts.map((part, index) => {
        const match = TOPO_LINK_MATCH.exec(part);
        return match ? (
          <a key={index} href={match[2]}>
            {match[1]}
          </a>
        ) : (
          part
        );
      })}
    </>
  );
}

function WorkList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <Text fw={700} size="sm" c="dimmed">
        {title}
      </Text>
      <ul>
        {items.map((item) => (
          <li key={item}>
            <TopoRichText text={item} />
          </li>
        ))}
      </ul>
    </div>
  );
}

interface GoldenCrowbarAwardSectionProps {
  award: GoldenCrowbarAward;
  /** Optional heading shown above the winner cards (omitted on single-year pages where the hero carries the year). */
  showHeading?: boolean;
  /** Optional decorative element shown beside the section heading. */
  headingAside?: ReactNode;
}

export function GoldenCrowbarAwardSection({
  award,
  showHeading = false,
  headingAside,
}: GoldenCrowbarAwardSectionProps) {
  const winnerHeadingOrder = showHeading ? 3 : 2;
  const nomineesHeadingOrder = showHeading ? 3 : 2;

  return (
    <section aria-labelledby={showHeading ? `crowbar-${award.year}` : undefined}>
      {showHeading && (
        <div id={`award-${award.year}`} className="crowbar-section-heading">
          <div>
            <Title order={2} id={`crowbar-${award.year}`}>
              Golden Crowbar {award.year}
            </Title>
            <Text c="dimmed" mt={4}>
              {award.subtitle}
            </Text>
          </div>
          {headingAside}
        </div>
      )}

      <Stack gap="md">
        {award.winners.map((winner) => {
          const won = winner.result === 1;
          return (
            <Paper
              key={winner.name}
              withBorder
              radius="md"
              p="xl"
              className={`crowbar-winner${won ? "" : " is-runner-up"}`}
            >
              <Badge
                size="lg"
                color={won ? CROWBAR_GOLD : "gray.3"}
                autoContrast
                leftSection={won ? <IconTrophy size={14} /> : <IconMedal size={14} />}
              >
                {won ? "Winner" : "Runner-up"}
              </Badge>
              <Title order={winnerHeadingOrder} fz={showHeading ? "h2" : undefined} mt="sm" mb="md">
                {winner.name}
              </Title>
              <Stack gap="md">
                {winner.description && (
                  <Text className="crowbar-winner-desc">
                    <TopoRichText text={winner.description} />
                  </Text>
                )}
                {winner.routes && winner.routes.length > 0 && (
                  <WorkList title="Routes established" items={winner.routes} />
                )}
                {winner.repairs && winner.repairs.length > 0 && (
                  <WorkList title="Retrofits & maintenance" items={winner.repairs} />
                )}
              </Stack>
            </Paper>
          );
        })}
      </Stack>

      <Title order={nomineesHeadingOrder} fz="xl" mt={32} mb="sm">
        {award.year} nominees
      </Title>
      <Group gap="xs">
        {award.nominees.map((name) => (
          <Badge key={name} variant="default" size="lg" tt="none" fw={600}>
            {name}
          </Badge>
        ))}
      </Group>
    </section>
  );
}
