import { useFetcher } from "react-router";
import { IconArrowLeft, IconMountain } from "@tabler/icons-react";
import { Button } from "~/ui/primitives/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/ui/primitives/card";

interface ToposPlaceholderProps {
  title: string;
  phaseLabel: string;
  summary: string;
}

export function ToposPlaceholder({
  title,
  phaseLabel,
  summary,
}: ToposPlaceholderProps) {
  const fetcher = useFetcher();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2 text-primary">
            <IconMountain className="size-5" />
            <span className="font-mono text-xs font-semibold uppercase tracking-wider">
              {phaseLabel}
            </span>
          </div>
          <CardTitle className="font-display text-3xl font-bold">{title}</CardTitle>
          <CardDescription>{summary}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const formData = new FormData();
              formData.append("preference", "legacy");
              fetcher.submit(formData, {
                method: "post",
                action: "/action/ui-preference",
              });
            }}
          >
            <IconArrowLeft className="size-4" />
            Switch back to Classic UI
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
