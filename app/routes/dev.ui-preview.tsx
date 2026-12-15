import { useState } from "react";
import { type MetaFunction } from "react-router";
import { toast } from "sonner";
import {
  IconAdjustmentsHorizontal,
  IconAlertTriangle,
  IconBell,
  IconChevronDown,
  IconLink,
  IconMapPin,
  IconMountain,
  IconPlus,
  IconSearch,
} from "@tabler/icons-react";
import { getClimbStyleKey, getGradeTier, type GradeTier } from "~/lib/grades";
import type { UiRouteHandle } from "~/lib/uiFlags";
import {
  CLIMB_STYLE_BADGE_STYLES,
  GRADE_TIER_STYLES,
  useTheme,
} from "~/ui/lib/theme";
import { Badge } from "~/ui/primitives/badge";
import { Button } from "~/ui/primitives/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/ui/primitives/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/ui/primitives/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/ui/primitives/dropdown-menu";
import { Input } from "~/ui/primitives/input";
import { Separator } from "~/ui/primitives/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "~/ui/primitives/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/ui/primitives/tooltip";
import { cn } from "~/ui/lib/cn";

export const handle: UiRouteHandle = {
  uiMode: "v2",
};

export const meta: MetaFunction = () => [
  { title: "UI Theme Preview | TABVAR" },
  { name: "robots", content: "noindex" },
];

const SAMPLE_ROUTES = [
  {
    name: "Kangaroo Corner",
    grade: "5.9",
    style: "Trad",
    bolts: null,
    length: "28m",
    pitches: 1,
    issue: null,
  },
  {
    name: "Bow Valley Classic",
    grade: "5.11b",
    style: "Sport",
    bolts: 11,
    length: "30m",
    pitches: 1,
    issue: "Loose hanger on bolt 4",
  },
  {
    name: "Limestone Horizon",
    grade: "5.12c",
    style: "Sport",
    bolts: 14,
    length: "35m",
    pitches: 1,
    issue: null,
  },
  {
    name: "Echo Ridge Project",
    grade: "5.13b",
    style: "Sport",
    bolts: 16,
    length: "32m",
    pitches: 1,
    issue: null,
  },
];

const SWATCHES = [
  { label: "Background", className: "bg-background text-foreground border" },
  { label: "Card", className: "bg-card text-card-foreground border" },
  { label: "Secondary / Muted", className: "bg-secondary text-secondary-foreground border" },
  { label: "Primary", className: "bg-primary text-primary-foreground" },
  { label: "Accent", className: "bg-accent text-accent-foreground border" },
  { label: "Destructive (Rust)", className: "bg-destructive text-destructive-foreground" },
];

const GRADE_TIERS: GradeTier[] = ["easy", "moderate", "hard", "elite", "unknown"];

export default function DevUiPreview() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Dev Only · Phase 0 Theme &amp; Primitives Preview
          </p>
          <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
            TABVAR UI System
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Tailwind CSS v4 + shadcn/ui (Radix primitives) + Tabler Icons, aligned with{" "}
            <span className="font-mono text-foreground">tabvar.org</span>. Current mode:{" "}
            <span className="font-mono font-medium text-foreground">
              {theme} ({resolvedTheme})
            </span>
            .
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={theme === "light" ? "default" : "outline"}
            size="sm"
            onClick={() => setTheme("light")}
          >
            Light
          </Button>
          <Button
            variant={theme === "dark" ? "default" : "outline"}
            size="sm"
            onClick={() => setTheme("dark")}
          >
            Dark
          </Button>
          <Button
            variant={theme === "system" ? "default" : "outline"}
            size="sm"
            onClick={() => setTheme("system")}
          >
            System
          </Button>
        </div>
      </div>

      {/* Palette Swatches */}
      <section className="space-y-3">
        <h2 className="font-display text-2xl font-bold">Palette &amp; Surfaces</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {SWATCHES.map((swatch) => (
            <div
              key={swatch.label}
              className={cn(
                "flex h-20 flex-col justify-end rounded-lg p-3 text-xs font-medium",
                swatch.className
              )}
            >
              {swatch.label}
            </div>
          ))}
        </div>
      </section>

      {/* Typography & Controls */}
      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Typography Scale</CardTitle>
            <CardDescription>
              Barlow Condensed for display headings, DM Sans for UI copy, DM Mono for grades &amp; figures.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <span className="text-xs font-mono text-muted-foreground">font-display</span>
              <p className="font-display text-3xl font-bold leading-none">
                Grassi Lakes · Bow Valley
              </p>
            </div>
            <Separator />
            <div>
              <span className="text-xs font-mono text-muted-foreground">font-sans</span>
              <p className="text-sm text-foreground">
                Classic Bow Valley limestone with bolted sport routes and multi-pitch alpine walls.
              </p>
            </div>
            <Separator />
            <div>
              <span className="text-xs font-mono text-muted-foreground">font-mono</span>
              <p className="font-mono text-sm text-foreground">
                5.11b · 11 bolts · 30m · 51.0764, -115.4052
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Buttons, Inputs &amp; Overlays</CardTitle>
            <CardDescription>
              Core Radix primitives styled with TABVAR tokens and Tabler icons.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button>
                <IconPlus className="size-4" />
                Primary
              </Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">
                <IconAlertTriangle className="size-4" />
                Report Issue
              </Button>
            </div>

            <div className="relative">
              <IconSearch className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search crags, sectors, or routes..."
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    Open Dialog
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New Crag</DialogTitle>
                    <DialogDescription>
                      Portaled Radix dialogs inherit Light &amp; Dark theme tokens automatically.
                    </DialogDescription>
                  </DialogHeader>
                  <Input placeholder="Crag name (e.g. Heart Creek)" />
                  <DialogFooter>
                    <Button variant="outline" size="sm">
                      Cancel
                    </Button>
                    <Button size="sm">Create Crag</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline" size="sm">
                    <IconAdjustmentsHorizontal className="size-4" />
                    Open Sheet
                  </Button>
                </SheetTrigger>
                <SheetContent>
                  <SheetHeader>
                    <SheetTitle>Filter Routes</SheetTitle>
                    <SheetDescription>
                      Slide-over sheet for mobile navigation, filters, or route editing.
                    </SheetDescription>
                  </SheetHeader>
                  <div className="space-y-3 px-5 text-sm text-muted-foreground">
                    <p>Grade range, climb style, and open-issue filters can live here.</p>
                  </div>
                </SheetContent>
              </Sheet>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    Actions
                    <IconChevronDown className="size-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuLabel>Crag Actions</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>Add Sector</DropdownMenuItem>
                  <DropdownMenuItem>Reorder Sectors</DropdownMenuItem>
                  <DropdownMenuItem variant="destructive">Delete Crag</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      toast.success("Route saved", {
                        description: "Changes synced to D1 and audit log.",
                      })
                    }
                  >
                    <IconBell className="size-4" />
                    Test Toast
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Triggers a themed Sonner toast</TooltipContent>
              </Tooltip>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Climbing Domain Sample */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-bold">
            Domain Preview: Climbing Grades &amp; Route Rows
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {GRADE_TIERS.map((tier) => (
              <span
                key={tier}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-xs font-medium",
                  GRADE_TIER_STYLES[tier].pill
                )}
              >
                <span className={cn("size-2 rounded-full", GRADE_TIER_STYLES[tier].rail)} />
                {GRADE_TIER_STYLES[tier].label}
              </span>
            ))}
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <IconMountain className="size-5 text-primary" />
              <CardTitle className="font-display text-2xl font-bold">
                Sample Sector · Main Wall
              </CardTitle>
            </div>
            <CardDescription>
              Demonstrates grade rails, DM Mono metadata, climb style badges, and rust hardware issue callouts.
            </CardDescription>
            <CardAction>
              <Badge variant="outline" className="font-mono">
                <IconMapPin className="size-3" />4 routes
              </Badge>
            </CardAction>
          </CardHeader>
          <CardContent className="space-y-2">
            {SAMPLE_ROUTES.map((route) => {
              const tier = getGradeTier(route.grade);
              const styleKey = getClimbStyleKey(route.style);
              return (
                <div
                  key={route.name}
                  className="relative flex flex-wrap items-center justify-between gap-3 overflow-hidden rounded-md border border-border bg-background/60 py-2.5 pr-3 pl-4 transition-colors hover:bg-secondary/50"
                >
                  <span
                    className={cn(
                      "absolute inset-y-0 left-0 w-1.5",
                      GRADE_TIER_STYLES[tier].rail
                    )}
                    aria-hidden="true"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-foreground">{route.name}</span>
                    <span
                      className={cn(
                        "rounded-sm border px-1.5 py-0.5 font-mono text-xs font-semibold",
                        GRADE_TIER_STYLES[tier].pill
                      )}
                    >
                      {route.grade}
                    </span>
                    <span
                      className={cn(
                        "rounded-sm border px-1.5 py-0.5 text-xs font-medium",
                        CLIMB_STYLE_BADGE_STYLES[styleKey]
                      )}
                    >
                      {route.style}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {route.bolts ? `${route.bolts} bolts · ` : ""}
                      {route.length}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {route.issue && (
                      <Badge variant="destructive">
                        <IconAlertTriangle className="size-3" />
                        {route.issue}
                      </Badge>
                    )}
                    <Button variant="ghost" size="icon-sm" aria-label="Copy link">
                      <IconLink className="size-3.5 text-muted-foreground" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
          <CardFooter className="justify-between border-t border-border pt-4 text-xs text-muted-foreground">
            <span>Legacy Mantine routes remain completely untouched alongside this UI.</span>
            <span className="font-mono">app/ui/</span>
          </CardFooter>
        </Card>
      </section>
    </div>
  );
}
