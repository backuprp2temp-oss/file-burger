"use client";

import { Check, Pause, Play, X } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { ConnectionBadge, PhaseBadge } from "@/components/status-badge";
import { formatBytes, formatDuration, formatSpeed } from "@/lib/format";
import type { ReceiverEngineState } from "../engine";
import type { ReceiverFile } from "@/lib/webrtc/receiver-transfer";

/**
 * Receiver live transfer ledger: overall progress, tabular telemetry strip,
 * per-file progress, and pause/resume/cancel controls.
 */
export function ReceivingDashboard({
  state,
  onPause,
  onResume,
  onCancel,
}: {
  state: ReceiverEngineState;
  onPause: () => void;
  onResume: () => void;
  onCancel: () => void;
}) {
  const active = state.phase === "transferring";
  const percentRatio =
    state.totalSize > 0 ? state.totalBytes / state.totalSize : 0;
  const percent = Math.round(percentRatio * 100);

  return (
    <div className="space-y-4" aria-live="polite">
      <div className="divide-y divide-border rounded-md border border-border bg-card">
        <div className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-semibold tracking-tight">
                Receiving files…
              </h2>
              <PhaseBadge phase={state.phase} />
            </div>
            <ConnectionBadge quality={state.connectionQuality} />
          </div>

          <div className="mt-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p
                className="min-w-0 truncate text-sm font-medium"
                title={state.currentFileName ?? undefined}
              >
                {state.currentFileName ?? "Preparing stream…"}
              </p>
              <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                {percent}%
              </span>
            </div>
            <Progress
              value={percentRatio}
              active={active}
              className="mt-2"
              ariaLabel={`Transfer progress ${percent}%`}
            />

            <dl className="mt-4 grid grid-cols-3 divide-x divide-border rounded-md border border-border bg-muted/40">
              <div className="px-3 py-2">
                <dt className="font-mono text-xs text-muted-foreground">Received</dt>
                <dd className="mt-0.5 truncate font-mono text-xs font-medium tabular-nums text-foreground sm:text-sm">
                  {formatBytes(state.totalBytes)} / {formatBytes(state.totalSize)}
                </dd>
              </div>
              <div className="px-3 py-2">
                <dt className="font-mono text-xs text-muted-foreground">Speed</dt>
                <dd className="mt-0.5 font-mono text-xs font-medium tabular-nums text-foreground sm:text-sm">
                  {formatSpeed(state.speed)}
                </dd>
              </div>
              <div className="px-3 py-2">
                <dt className="font-mono text-xs text-muted-foreground">ETA</dt>
                <dd className="mt-0.5 font-mono text-xs font-medium tabular-nums text-foreground sm:text-sm">
                  {Number.isFinite(state.etaSeconds)
                    ? formatDuration(state.etaSeconds)
                    : "—"}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {state.files && state.files.length > 0 && (
          <div className="p-4 sm:p-5">
            <h3 className="font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Files
            </h3>
            <ul className="mt-3 divide-y divide-border rounded-md border border-border">
              {state.files.map((file) => (
                <FileRow key={file.id} file={file} />
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs leading-relaxed text-muted-foreground">
          Keep this tab open until the transfer finishes.
        </p>
        <div className="flex gap-2">
          {state.phase === "transferring" && (
            <Button size="sm" variant="outline" onClick={onPause}>
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              Pause
            </Button>
          )}
          {state.phase === "paused" && (
            <Button size="sm" variant="outline" onClick={onResume}>
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Resume
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={onCancel}>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}

function FileRow({ file }: { file: ReceiverFile }) {
  const percent = file.size > 0 ? file.receivedBytes / file.size : 0;
  return (
    <li className="px-3.5 py-2.5">
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 truncate text-sm font-medium" title={file.name}>
          {file.name}
        </span>
        <div className="flex shrink-0 items-center gap-3">
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {file.status === "completed"
              ? formatBytes(file.size)
              : `${formatBytes(file.receivedBytes)} / ${formatBytes(file.size)}`}
          </span>
          {file.status === "completed" ? (
            <span className="inline-flex items-center gap-1 font-mono text-xs font-medium text-success">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Verified
            </span>
          ) : file.status === "failed" ? (
            <span className="font-mono text-xs font-medium text-danger">
              Failed
            </span>
          ) : (
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {Math.round(percent * 100)}%
            </span>
          )}
        </div>
      </div>
      {file.status !== "completed" && file.status !== "failed" && (
        <Progress
          value={percent}
          className="mt-2 h-1.5"
          ariaLabel={`${file.name} progress`}
        />
      )}
    </li>
  );
}
