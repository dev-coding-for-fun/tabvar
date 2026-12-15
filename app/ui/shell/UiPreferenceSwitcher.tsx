import { useFetcher } from "react-router";
import type { UiPreference } from "~/lib/uiFlags";
import { cn } from "~/ui/lib/cn";

const OPTIONS: { value: UiPreference; label: string }[] = [
  { value: "v2", label: "New UI" },
  { value: "legacy", label: "Classic" },
  { value: "auto", label: "Auto" },
];

export function UiPreferenceSwitcher({ preference }: { preference: UiPreference }) {
  const fetcher = useFetcher();
  const activePreference =
    (fetcher.formData?.get("preference")?.toString() as UiPreference | undefined) ??
    preference;

  return (
    <div
      className="inline-flex items-center rounded-md border border-border bg-secondary/70 p-0.5 text-xs"
      role="group"
      aria-label="UI version preference"
    >
      {OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => {
            const formData = new FormData();
            formData.append("preference", opt.value);
            fetcher.submit(formData, {
              method: "post",
              action: "/action/ui-preference",
            });
          }}
          className={cn(
            "rounded-sm px-2 py-0.5 font-medium transition-colors cursor-pointer",
            activePreference === opt.value
              ? "bg-card text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
