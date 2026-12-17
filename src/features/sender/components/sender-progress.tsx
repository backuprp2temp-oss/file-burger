"use client";

import { Pause, Play, X } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { ConnectionBadge, PhaseBadge } from "@/components/status-badge";
import { formatBytes, formatDuration, formatSpeed, fileExtension } from "@/lib/format";
import type { SenderEngineState } from "../engine";
import type { ReceiverSummary } from "@/types/transfer";

/**
 * Unified sender telemetry & peer ledger: current file, progress bar,
 * tabular telemetry strip, and per-receiver controls.
 */
export function SenderProgress({
  state,
  onPauseReceiver,
  onResumeReceiver,
  onKick,
}: {
  state: SenderEngineState;
  onPauseReceiver: (peerId: string) => void;
  onResumeReceiver: (peerId: string) => void;
  onKick: (peerId: string) => void;
}) {
  const currentFile = state.files.find((file) => file.id === state.currentFileId);
  const active = state.phase === "transferring";
  const ratio = state.totalSize > 0 ? state.totalBytes / state.totalSize : 0;
  const percent = Math.round(ratio * 100);

  return (
    <div
      className="divide-y divide-border rounded-md border border-border bg-card"
      aria-live="polite"
    >
      {/* Status & progress */}
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-semibold tracking-tight">
              Transfer status
            </h2>
            <PhaseBadge phase={state.phase} />
          </div>
          <ConnectionBadge quality={state.connectionQuality} />
        </div>

        {currentFile ? (
          <div className="mt-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="min-w-0 truncate text-sm font-medium" title={currentFile.name}>
                {currentFile.name}
                {fileExtension(currentFile.name) && (
                  <span className="ml-2 font-mono text-xs uppercase text-muted-foreground">
                    {fileExtension(currentFile.name)}
                  </span>
                )}
              </p>
              <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                {percent}%
              </span>
            </div>
            <Progress
              value={ratio}
              active={active}
              className="mt-2"
              ariaLabel={`Overall transfer progress: ${percent}%`}
            />

            <dl className="mt-4 grid grid-cols-3 divide-x divide-border rounded-md border border-border bg-muted/40">
              <div className="px-3 py-2">
                <dt className="font-mono text-xs text-muted-foreground">Transferred</dt>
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
        ) : (
          state.phase !== "completed" && (
            <p className="mt-3 text-sm text-muted-foreground">
              Waiting for a receiver to open the link and accept. Keep this tab open.
            </p>
          )
        )}
      </div>

      {/* Connected receivers */}
      <ReceiverList
        receivers={state.receivers}
        onPause={onPauseReceiver}
        onResume={onResumeReceiver}
        onKick={onKick}
      />
    </div>
  );
}

function ReceiverList({
  receivers,
  onPause,
  onResume,
  onKick,
}: {
  receivers: ReceiverSummary[];
  onPause: (peerId: string) => void;
  onResume: (peerId: string) => void;
  onKick: (peerId: string) => void;
}) {
  if (receivers.length === 0) return null;
  const connectedCount = receivers.filter(
    (receiver) => receiver.state !== "cancelled" && receiver.state !== "failed",
  ).length;

  return (
    <div className="p-4 sm:p-5">
      <h3 className="font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground" aria-live="polite">
        {connectedCount} {connectedCount === 1 ? "receiver" : "receivers"} connected
      </h3>
      <ul className="mt-3 divide-y divide-border rounded-md border border-border">
        {receivers.map((receiver) => (
          <li key={receiver.peerId} className="px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <StatusDot state={receiver.state} />
                <span className="min-w-0 truncate text-sm font-medium capitalize">
                  {receiver.state}
                </span>
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {Math.round(receiver.progress * 100)}%
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {receiver.state === "transferring" && (
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => onPause(receiver.peerId)}
                    aria-label="Pause this receiver"
                    title="Pause"
                  >
                    <Pause className="h-4 w-4" aria-hidden="true" />
                  </Button>
                )}
                {receiver.state === "paused" && (
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => onResume(receiver.peerId)}
                    aria-label="Resume this receiver"
                    title="Resume"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                  </Button>
                )}
                {receiver.state !== "completed" &&
                  receiver.state !== "cancelled" &&
                  receiver.state !== "failed" && (
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => onKick(receiver.peerId)}
                      aria-label="Disconnect this receiver"
                      title="Disconnect"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
              </div>
            </div>
            <Progress
              value={receiver.progress}
              className="mt-2 h-1.5"
              ariaLabel={`Receiver progress ${Math.round(receiver.progress * 100)}%`}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function StatusDot({ state }: { state: ReceiverSummary["state"] }) {
  const className =
    state === "completed"
      ? "bg-success"
      : state === "failed" || state === "cancelled"
        ? "bg-danger"
        : state === "paused"
          ? "bg-warning"
          : state === "transferring"
            ? "bg-accent"
            : "bg-border";
  return (
    <span
      aria-hidden="true"
      className={`h-2 w-2 shrink-0 rounded-full ${className}`}
    />
  );
}
