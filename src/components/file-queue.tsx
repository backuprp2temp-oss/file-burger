"use client";

import { X } from "lucide-react";
import { FileIcon, useImagePreview } from "./file-icon";
import { fileExtension, formatBytes } from "@/lib/format";
import { TRANSFER } from "@/lib/config";
import type { SelectedFile } from "@/lib/files/client-store";

export interface FileQueueProps {
  files: SelectedFile[];
  onRemove: (id: string) => void;
  className?: string;
}

/**
 * Ruled file manifest shown during selection: thumbnail/icon, filename,
 * extension, tabular size, and remove button.
 */
export function FileQueue({ files, onRemove, className }: FileQueueProps) {
  if (files.length === 0) return null;
  return (
    <ul
      className={`divide-y divide-border overflow-hidden rounded-md border border-border bg-card ${className ?? ""}`}
      aria-label="Selected files"
    >
      {files.map((entry) => (
        <FileRow key={entry.id} entry={entry} onRemove={onRemove} />
      ))}
    </ul>
  );
}

function FileRow({
  entry,
  onRemove,
}: {
  entry: SelectedFile;
  onRemove: (id: string) => void;
}) {
  const preview = useImagePreview(entry.file);
  const extension = fileExtension(entry.name);
  const isLarge = entry.size > TRANSFER.largeFileWarningBytes;

  return (
    <li className="flex items-center gap-3 px-3.5 py-2.5 sm:px-4">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-border bg-muted">
        <FileIcon name={entry.name} previewUrl={preview} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground" title={entry.name}>
          {entry.name}
        </p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-xs tabular-nums text-muted-foreground">
          <span>{formatBytes(entry.size)}</span>
          {extension && <span className="uppercase">{extension}</span>}
          {isLarge && (
            <span className="text-warning">Large file — keep both tabs open</span>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={() => onRemove(entry.id)}
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-danger/10 hover:text-danger"
        aria-label={`Remove ${entry.name} from the queue`}
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </li>
  );
}
