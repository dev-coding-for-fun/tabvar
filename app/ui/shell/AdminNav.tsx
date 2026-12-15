import { Link } from "react-router";
import {
  IconChecklist,
  IconDatabase,
  IconTag,
  IconUsers,
} from "@tabler/icons-react";
import { useUser } from "~/lib/hooks/useUser";
import { Button } from "~/ui/primitives/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/ui/primitives/tooltip";

const ADMIN_ITEMS = [
  { to: "/admin/submissions", label: "Review submissions", Icon: IconChecklist },
  { to: "/users", label: "User Management", Icon: IconUsers },
  { to: "/admin/tags", label: "Tag Definitions", Icon: IconTag },
  { to: "/admin/query", label: "SQL Query Tool", Icon: IconDatabase },
];

/**
 * Desktop-only admin shortcut dock for app.tabvar.org (replaces legacy EditorMenu).
 */
export function AdminNav() {
  const user = useUser();

  if (!user || user.role !== "admin") {
    return null;
  }

  return (
    <aside
      aria-label="Admin tools"
      className="fixed top-1/2 left-0 z-30 hidden -translate-y-1/2 flex-col gap-1 rounded-r-lg border border-l-0 border-border bg-card/95 p-1.5 shadow-md backdrop-blur-xs md:flex"
    >
      {ADMIN_ITEMS.map(({ to, label, Icon }) => (
        <Tooltip key={to}>
          <TooltipTrigger asChild>
            <Button
              asChild
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground hover:text-foreground"
            >
              <Link to={to} aria-label={label}>
                <Icon className="size-4" />
              </Link>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">{label}</TooltipContent>
        </Tooltip>
      ))}
    </aside>
  );
}
