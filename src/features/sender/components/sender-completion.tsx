"use client";

import { BurgerMark } from "@/components/logo";
import { ConnectionBadge } from "@/components/status-badge";
import { formatBytes, formatDuration, formatSpeed } from "@/lib/format";
import type { SenderEngineState } from "../engine";

/** Completion receipt for the sender: stats + connection path. */
export function SenderCompletion({ state }: { state: SenderEngineState }) {
  const completedReceivers = state.receivers.filter(
    (receiver) => receiver.state === "completed",
  ).length;
  const failedReceivers = state.receivers.filter(
    (receiver) => receiver.state === "failed" || receiver.state === "cancelled",
  ).length;

  return (
    <section
      aria-label="Transfer complete"
      className="rounded-md border border-border bg-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-2.5 font-mono text-xs sm:px-5">
        <span className="font-medium text-success">TRANSFER RECEIPT</span>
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
              {completedReceivers > 0
                ? `Delivered directly to ${completedReceivers} ${
                    completedReceivers === 1 ? "receiver" : "receivers"
                  }.`
                : "The transfer session ended."}
              {failedReceivers > 0 &&
                ` ${failedReceivers} ${
                  failedReceivers === 1 ? "receiver" : "receivers"
                } did not finish.`}
            </p>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-2 divide-x divide-y divide-border rounded-md border border-border bg-muted/40 sm:grid-cols-4 sm:divide-y-0">
          <Stat label="Files" value={String(state.files.length)} />
          <Stat label="Total size" value={formatBytes(state.totalSize)} />
          <Stat label="Duration" value={formatDuration(state.durationSeconds)} />
          <Stat label="Avg speed" value={formatSpeed(state.speed)} />
        </dl>
      </div>
    </section>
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
