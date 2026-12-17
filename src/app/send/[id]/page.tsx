"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Check, Clock, File as FileIconLucide, Link2Off } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/error-state";
import { ShareCard } from "@/features/sender/components/share-card";
import { SenderProgress } from "@/features/sender/components/sender-progress";
import { SenderCompletion } from "@/features/sender/components/sender-completion";
import { SenderEngine, type SenderEngineState } from "@/features/sender/engine";
import { useExistingSenderEngine } from "@/features/sender/use-sender";
import { formatTransferId } from "@/lib/ids";
import { formatBytes } from "@/lib/format";
import type { FileMetaWithHash } from "@/types/transfer";

export default function SenderTransferPage() {
  const params = useParams<{ id: string }>();
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  const roomId = rawId ? rawId.replace(/[\s-_.]/g, "").toUpperCase() : "";
  const { engine, state } = useExistingSenderEngine(roomId);

  const [revoking, setRevoking] = useState(false);
  const [revoked, setRevoked] = useState(false);

  const recoveredKey =
    !engine && roomId ? SenderEngine.getRecoveredOwnerKey(roomId) : null;

  const handleRevoke = useCallback(async () => {
    if (!roomId || revoking) return;
    setRevoking(true);
    try {
      await fetch(`/api/rooms/${encodeURIComponent(roomId)}`, {
        method: "DELETE",
        headers: recoveredKey ? { "x-owner-key": recoveredKey } : undefined,
      });
    } catch {
      // Best effort.
    }
    setRevoked(true);
  }, [roomId, recoveredKey, revoking]);

  const handleCancel = useCallback(async () => {
    if (!engine) return;
    setRevoking(true);
    await engine.cancel();
    setRevoked(true);
    await engine.dispose();
  }, [engine]);

  if (revoked) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="rounded-md border border-border bg-card p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <Link2Off
              className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <div>
              <h1 className="font-display text-xl font-bold tracking-tight sm:text-2xl">
                Transfer revoked
              </h1>
              <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
                The transfer link is no longer valid. Nothing was stored
                anywhere — your files stayed on your device.
              </p>
              <div className="mt-5">
                <Link
                  href="/send"
                  className="inline-flex h-10 items-center justify-center rounded-md bg-accent px-4 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-strong"
                >
                  Send new files
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (engine && state) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
        <div aria-live="polite" className="space-y-4">
          {state.phase === "completed" ? (
            <>
              <SenderCompletion state={state} />
              <FilesSummary state={state} />
              <div className="flex justify-end">
                <Link
                  href="/send"
                  className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  Send more files
                </Link>
              </div>
            </>
          ) : state.phase === "failed" ||
            state.phase === "expired" ||
            state.phase === "cancelled" ? (
            <ErrorState
              error={
                state.error ?? {
                  code: "unknown",
                  message: "The transfer ended unexpectedly.",
                }
              }
              title={
                state.phase === "expired"
                  ? "Transfer expired"
                  : state.phase === "cancelled"
                    ? "Transfer cancelled"
                    : "Transfer failed"
              }
            />
          ) : (
            <>
              <ShareCard
                shareUrl={state.shareUrl ?? ""}
                roomId={roomId}
                expiresAt={state.expiresAt}
              />
              <SenderProgress
                state={state}
                onPauseReceiver={(peerId) => engine.pauseReceiver(peerId)}
                onResumeReceiver={(peerId) => engine.resumeReceiver(peerId)}
                onKick={(peerId) => engine.kick(peerId)}
              />
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Keep this tab open until transfer finishes — closing it ends
                  the room for everyone.
                </p>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void handleCancel()}
                >
                  Cancel transfer
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  if (recoveredKey) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="rounded-md border border-warning/40 bg-warning/5 p-5 sm:p-6">
          <h1 className="font-display text-lg font-bold tracking-tight sm:text-xl">
            Session interrupted
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-foreground">
            {"This page was reloaded, so the transfer engine was reset. Code "}
            <code
              translate="no"
              className="rounded-sm border border-border bg-muted px-1.5 py-0.5 font-mono text-xs"
            >
              {formatTransferId(roomId)}
            </code>{" "}
            {
              "still exists, but the file handles were cleared from memory and cannot resume."
            }
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Button
              variant="outline"
              onClick={() => void handleRevoke()}
              loading={revoking}
            >
              <Link2Off className="h-4 w-4" aria-hidden="true" />
              Revoke link
            </Button>
            <Link
              href="/send"
              className="inline-flex h-10 items-center justify-center rounded-md bg-muted px-4 text-sm font-medium text-foreground transition-colors hover:bg-border/80"
            >
              Start a new transfer
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
      <ErrorState
        error={{
          code: "room_not_found",
          message:
            "This transfer link isn’t valid for this browser. Transfers are tied to the tab that created them — ask the sender for their link, or start a new transfer.",
        }}
        title="Transfer not found"
      />
    </div>
  );
}

/** Ruled per-file manifest summary for the completed sender receipt. */
function FilesSummary({ state }: { state: SenderEngineState }) {
  const files: FileMetaWithHash[] = state.files;
  return (
    <section
      aria-label="Transferred files"
      className="rounded-md border border-border bg-card"
    >
      <div className="border-b border-border bg-muted/50 px-4 py-2.5 font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground sm:px-5">
        Transferred files
      </div>
      <ul className="divide-y divide-border">
        {files.map((file) => {
          const isDone = state.doneFileIds.includes(file.id);
          const isCurrent = state.currentFileId === file.id;
          return (
            <li
              key={file.id}
              className="flex items-center justify-between gap-3 px-4 py-2.5 sm:px-5"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <FileIconLucide
                  className="h-4 w-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <span className="min-w-0 truncate text-sm" title={file.name}>
                  {file.name}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {formatBytes(file.size)}
                </span>
                {isDone ? (
                  <span className="inline-flex items-center gap-1 font-mono text-xs font-medium text-success">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Sent
                  </span>
                ) : isCurrent ? (
                  <span className="inline-flex items-center gap-1 font-mono text-xs font-medium text-accent">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    Sending
                  </span>
                ) : (
                  <span className="font-mono text-xs text-muted-foreground">
                    Pending
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
