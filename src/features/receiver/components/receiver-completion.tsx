"use client";

import { useState } from "react";
import { Check, Download } from "lucide-react";
import { BurgerMark } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { ConnectionBadge } from "@/components/status-badge";
import { FileIcon } from "@/components/file-icon";
import { formatBytes, formatDuration, formatSpeed } from "@/lib/format";
import { buildZip, downloadBlob } from "@/lib/files/zip";
import type { ReceiverEngineState } from "../engine";

/**
 * Completion receipt for the receiver: stats + SHA-256 verified file downloads.
 * ZIP bundling happens locally in the browser.
 */
export function ReceiverCompletion({ state }: { state: ReceiverEngineState }) {
  const [zipping, setZipping] = useState(false);

  const completed =
    state.files?.filter((file) => file.status === "completed") ?? [];
  const downloadable = completed
    .map((file) => {
      const result = state.results[file.id];
      return result?.blob ? { name: file.name, blob: result.blob } : null;
    })
    .filter((entry): entry is { name: string; blob: Blob } => entry !== null);

  const handleDownloadAll = async () => {
    if (zipping) return;
    setZipping(true);
    try {
      if (downloadable.length === 1) {
        downloadBlob(downloadable[0].blob, downloadable[0].name);
      } else if (downloadable.length > 1) {
        const zip = await buildZip(downloadable);
        downloadBlob(zip, "file-burger-transfer.zip");
      }
    } finally {
      setZipping(false);
    }
  };

  return (
    <div className="space-y-4">
      <section
        aria-label="Transfer complete"
        className="rounded-md border border-border bg-card"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-2.5 font-mono text-xs sm:px-5">
          <span className="inline-flex items-center gap-1.5 font-medium text-success">
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            SHA-256 VERIFIED RECEIPT
          </span>
          <ConnectionBadge quality={state.connectionQuality} />
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <BurgerMark className="h-8 w-9 shrink-0 text-foreground" />
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight">
                Burger served!
              </h1>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Your files arrived directly and passed integrity verification.
              </p>
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-2 divide-x divide-y divide-border rounded-md border border-border bg-muted/40 sm:grid-cols-4 sm:divide-y-0">
            <Stat label="Files" value={String(completed.length)} />
            <Stat label="Total size" value={formatBytes(state.totalSize)} />
            <Stat
              label="Duration"
              value={formatDuration(state.durationSeconds)}
            />
            <Stat label="Avg speed" value={formatSpeed(state.avgSpeed)} />
          </dl>

          {downloadable.length > 0 && (
            <div className="mt-5">
              <Button
                size="lg"
                onClick={() => void handleDownloadAll()}
                loading={zipping}
                className="w-full sm:w-auto"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {downloadable.length > 1 ? "Download All (ZIP)" : "Download"}
              </Button>
            </div>
          )}
        </div>
      </section>

      {completed.length > 0 && (
        <section
          aria-label="Received files"
          className="rounded-md border border-border bg-card"
        >
          <div className="border-b border-border bg-muted/50 px-4 py-2.5 font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground sm:px-5">
            Received files
          </div>
          <ul className="divide-y divide-border">
            {completed.map((file) => {
              const blob = state.results[file.id]?.blob ?? null;
              return (
                <li
                  key={file.id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 sm:px-5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-border bg-muted">
                      <FileIcon name={file.name} />
                    </div>
                    <span className="min-w-0 truncate text-sm font-medium" title={file.name}>
                      {file.name}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-mono text-xs tabular-nums text-muted-foreground">
                      {formatBytes(file.size)}
                    </span>
                    {blob ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => downloadBlob(blob, file.name)}
                        aria-label={`Download ${file.name}`}
                      >
                        Download
                      </Button>
                    ) : (
                      <span className="font-mono text-xs text-success">
                        Saved to disk
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-3">
      <dt className="font-mono text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-foreground">
        {value}
      </dd>
    </div>
  );
}
