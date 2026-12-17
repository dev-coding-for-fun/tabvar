import {
  IconChevronDown,
  IconDownload,
  IconFileTypePdf,
  IconPhoto,
  IconRoute,
} from "@tabler/icons-react";
import type { CragDownloadableAttachment } from "~/lib/cragIndex.server";
import { Button } from "~/ui/primitives/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/ui/primitives/dropdown-menu";

interface CragDownloadButtonProps {
  attachments: CragDownloadableAttachment[];
  onDownload: (attachment: CragDownloadableAttachment) => void;
  size?: "sm" | "default";
}

function formatAttachmentLabel(attachment: CragDownloadableAttachment): string {
  if (attachment.name?.trim()) return attachment.name.trim();
  const tail = attachment.url.split("/").pop();
  return tail || "Topo file";
}

function getFileTypeTag(type: string): string {
  const lower = type.toLowerCase();
  if (lower === "application/pdf") return "PDF";
  if (lower.startsWith("image/")) return "IMG";
  if (lower === "application/gpx+xml") return "GPX";
  return "FILE";
}

function AttachmentTypeIcon({ type }: { type: string }) {
  const lower = type.toLowerCase();
  if (lower === "application/pdf") return <IconFileTypePdf className="size-4 text-destructive" />;
  if (lower.startsWith("image/")) return <IconPhoto className="size-4 text-primary" />;
  if (lower === "application/gpx+xml") return <IconRoute className="size-4 text-primary" />;
  return <IconDownload className="size-4 text-muted-foreground" />;
}

export function CragDownloadButton({
  attachments,
  onDownload,
  size = "sm",
}: CragDownloadButtonProps) {
  if (attachments.length === 0) return null;

  if (attachments.length === 1) {
    const file = attachments[0];
    const tag = getFileTypeTag(file.type);
    return (
      <Button
        type="button"
        variant="outline"
        size={size}
        onClick={(event) => {
          event.stopPropagation();
          onDownload(file);
        }}
        title={`Download ${formatAttachmentLabel(file)}`}
        className="h-7 gap-1.5 border-primary/30 bg-brand-lime-subtle/60 px-2.5 text-xs font-medium text-foreground hover:bg-accent"
      >
        <IconDownload className="size-3.5 text-primary" />
        <span>{tag === "PDF" ? "Topo PDF" : `Topo ${tag}`}</span>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size={size}
          onClick={(event) => event.stopPropagation()}
          className="h-7 gap-1 border-primary/30 bg-brand-lime-subtle/60 px-2.5 text-xs font-medium text-foreground hover:bg-accent"
        >
          <IconDownload className="size-3.5 text-primary" />
          <span>{attachments.length} topos</span>
          <IconChevronDown className="size-3 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-72"
        onClick={(event) => event.stopPropagation()}
      >
        <DropdownMenuLabel>Download crag topo</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {attachments.map((file) => (
          <DropdownMenuItem
            key={file.id}
            onClick={() => onDownload(file)}
            className="flex items-center justify-between gap-2"
          >
            <div className="flex min-w-0 items-center gap-2">
              <AttachmentTypeIcon type={file.type} />
              <span className="truncate text-xs font-medium">
                {formatAttachmentLabel(file)}
              </span>
            </div>
            <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
              {getFileTypeTag(file.type)}
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
