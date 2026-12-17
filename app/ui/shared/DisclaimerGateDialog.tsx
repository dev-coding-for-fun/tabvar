import { useCallback, useRef, useState } from "react";
import { IconAlertTriangle } from "@tabler/icons-react";
import {
  DISCLAIMER_MESSAGE,
  DISCLAIMER_TITLE,
  useDisclaimerAcknowledgement,
} from "~/contexts/DisclaimerContext";
import type { CragDownloadableAttachment } from "~/lib/cragIndex.server";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/ui/primitives/dialog";
import { DisclaimerAcknowledgementControls } from "~/ui/shell/DisclaimerBanner";

export function normalizeAttachmentUrl(url: string): string {
  return url.startsWith("http://") || url.startsWith("https://")
    ? url
    : `https://${url}`;
}

export function triggerAttachmentDownload(
  attachment: Pick<CragDownloadableAttachment, "name" | "url">
) {
  const url = normalizeAttachmentUrl(attachment.url);
  const filename =
    attachment.name?.trim() || url.split("/").pop() || "tabvar-topo";

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Gates topo downloads/views behind TABVAR's safety disclaimer acknowledgement.
 * If already acknowledged, runs the callback immediately; otherwise opens a
 * dialog and continues the pending action as soon as the user acknowledges.
 */
export function useDisclaimerGate() {
  const { isAcknowledged } = useDisclaimerAcknowledgement();
  const [open, setOpen] = useState(false);
  const pendingActionRef = useRef<(() => void) | null>(null);

  const runGated = useCallback(
    (action: () => void) => {
      if (isAcknowledged) {
        action();
        return;
      }
      pendingActionRef.current = action;
      setOpen(true);
    },
    [isAcknowledged]
  );

  const handleOpenChange = useCallback((nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      pendingActionRef.current = null;
    }
  }, []);

  const handleAcknowledged = useCallback(() => {
    const action = pendingActionRef.current;
    pendingActionRef.current = null;
    setOpen(false);
    action?.();
  }, []);

  return {
    runGated,
    dialogProps: {
      open,
      onOpenChange: handleOpenChange,
      onAcknowledged: handleAcknowledged,
    },
  };
}

interface DisclaimerGateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAcknowledged: () => void;
  buttonLabel?: string;
}

export function DisclaimerGateDialog({
  open,
  onOpenChange,
  onAcknowledged,
  buttonLabel = "Acknowledge & Download",
}: DisclaimerGateDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <div className="flex items-center gap-2 text-destructive">
            <IconAlertTriangle className="size-5 shrink-0" aria-hidden="true" />
            <DialogTitle>{DISCLAIMER_TITLE}</DialogTitle>
          </div>
          <DialogDescription className="pt-2 text-sm leading-relaxed text-foreground/90">
            {DISCLAIMER_MESSAGE}
          </DialogDescription>
        </DialogHeader>
        <DisclaimerAcknowledgementControls
          buttonLabel={buttonLabel}
          onAcknowledged={onAcknowledged}
        />
      </DialogContent>
    </Dialog>
  );
}
