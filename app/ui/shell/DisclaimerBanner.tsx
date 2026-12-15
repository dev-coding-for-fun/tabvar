import { useId, useState } from "react";
import { IconAlertTriangle } from "@tabler/icons-react";
import {
  DISCLAIMER_ACKNOWLEDGEMENT_LABEL,
  DISCLAIMER_MESSAGE,
  DISCLAIMER_TITLE,
  useDisclaimerAcknowledgement,
} from "~/contexts/DisclaimerContext";
import { Button } from "~/ui/primitives/button";

interface DisclaimerAcknowledgementControlsProps {
  buttonLabel?: string;
  onAcknowledged?: () => void;
}

export function DisclaimerAcknowledgementControls({
  buttonLabel = "Acknowledge & Hide",
  onAcknowledged,
}: DisclaimerAcknowledgementControlsProps) {
  const { acknowledge, error, isAcknowledging } = useDisclaimerAcknowledgement();
  const [hasReadDisclaimer, setHasReadDisclaimer] = useState(false);
  const checkboxId = useId();

  const handleAcknowledge = async () => {
    if (!hasReadDisclaimer) return;
    const didAcknowledge = await acknowledge();
    if (didAcknowledge) {
      onAcknowledged?.();
    }
  };

  return (
    <div className="mt-3 space-y-3">
      <label
        htmlFor={checkboxId}
        className="flex cursor-pointer items-start gap-2.5 text-sm text-foreground select-none"
      >
        <input
          id={checkboxId}
          type="checkbox"
          checked={hasReadDisclaimer}
          onChange={(event) => setHasReadDisclaimer(event.currentTarget.checked)}
          className="mt-0.5 size-4 rounded-xs border border-input accent-destructive cursor-pointer"
        />
        <span>{DISCLAIMER_ACKNOWLEDGEMENT_LABEL}</span>
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="destructive"
          size="sm"
          disabled={!hasReadDisclaimer || isAcknowledging}
          onClick={handleAcknowledge}
        >
          {isAcknowledging ? "Saving…" : buttonLabel}
        </Button>

        {error && (
          <p className="text-xs font-medium text-destructive" role="alert">
            Error: {error}
          </p>
        )}
      </div>
    </div>
  );
}

export function DisclaimerBanner() {
  const { isAcknowledged, isReady } = useDisclaimerAcknowledgement();

  if (!isReady || isAcknowledged) {
    return null;
  }

  return (
    <div data-nosnippet className="mx-auto w-full max-w-7xl px-4 pt-4 sm:px-6">
      <section
        aria-label={DISCLAIMER_TITLE}
        className="rounded-lg border border-destructive/30 border-l-4 border-l-destructive bg-brand-rust-subtle/80 p-4 text-foreground"
      >
        <div className="flex items-start gap-3">
          <IconAlertTriangle
            className="mt-0.5 size-5 shrink-0 text-destructive"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-destructive">
              {DISCLAIMER_TITLE}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-foreground/90">
              {DISCLAIMER_MESSAGE}
            </p>
            <DisclaimerAcknowledgementControls />
          </div>
        </div>
      </section>
    </div>
  );
}
