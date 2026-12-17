"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { BurgerMark } from "@/components/logo";
import { ErrorState } from "@/components/error-state";
import { PhaseBadge } from "@/components/status-badge";
import { ReceiverEngine } from "@/features/receiver/engine";
import { AcceptGate } from "@/features/receiver/components/accept-gate";
import { ReceivingDashboard } from "@/features/receiver/components/receiving-dashboard";
import { ReceiverCompletion } from "@/features/receiver/components/receiver-completion";

export function useReceiverEngine(roomId: string) {
  const [engine] = useState(() => new ReceiverEngine(roomId));
  const state = useSyncExternalStore(
    engine.subscribe,
    engine.getState,
    () => engine.getState(),
  );

  useEffect(() => {
    void engine.open();
    return () => {
      void engine.dispose();
    };
  }, [engine]);

  return { engine, state };
}

export function ReceiverScreen({ roomId }: { roomId: string }) {
  const { engine, state } = useReceiverEngine(roomId);

  switch (state.phase) {
    case "connecting":
      return (
        <Shell>
          <LoadingScreen />
        </Shell>
      );
    case "waiting":
      return (
        <Shell>
          {state.requiresPassword ||
          (state.metadataFiles && state.metadataFiles.length > 0) ? (
            <AcceptGate
              files={state.metadataFiles ?? []}
              requiresPassword={state.requiresPassword}
              onVerify={(password) => engine.verifyPassword(password)}
              onAccept={(options) => void engine.acceptTransfer(options)}
              onDecline={() => engine.decline()}
              connecting={false}
            />
          ) : (
            <LoadingScreen />
          )}
        </Shell>
      );
    case "negotiating":
    case "reconnecting":
      return (
        <Shell>
          <div className="rounded-md border border-border bg-card p-6 sm:p-8">
            <div className="flex items-start gap-3.5">
              <Loader2
                className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-accent"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-display text-lg font-semibold tracking-tight">
                  {state.phase === "reconnecting"
                    ? "Reconnecting…"
                    : "Connecting to the sender…"}
                </h2>
                <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
                  Establishing an encrypted browser-to-browser connection. This
                  usually takes a few seconds.
                </p>
                <div className="mt-4">
                  <PhaseBadge phase={state.phase} />
                </div>
              </div>
            </div>
          </div>
        </Shell>
      );
    case "transferring":
    case "paused":
      return (
        <Shell>
          <ReceivingDashboard
            state={state}
            onPause={() => engine.pause()}
            onResume={() => engine.resume()}
            onCancel={() => engine.cancel()}
          />
        </Shell>
      );
    case "completed":
      return (
        <Shell>
          <ReceiverCompletion state={state} />
        </Shell>
      );
    case "declined":
      return (
        <Shell>
          <div className="rounded-md border border-border bg-card p-6 sm:p-8">
            <h1 className="font-display text-xl font-semibold tracking-tight sm:text-2xl">
              Transfer declined
            </h1>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              You declined this transfer. Nothing was downloaded.
            </p>
            <div className="mt-5">
              <Link
                href="/"
                className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                Back to home
              </Link>
            </div>
          </div>
        </Shell>
      );
    case "cancelled":
      return (
        <Shell>
          <div className="rounded-md border border-border bg-card p-6 sm:p-8">
            <h1 className="font-display text-xl font-semibold tracking-tight sm:text-2xl">
              Transfer cancelled
            </h1>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              {state.error?.message ??
                "The transfer was cancelled. Nothing further was transferred."}
            </p>
            <div className="mt-5">
              <Link
                href="/"
                className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                Back to home
              </Link>
            </div>
          </div>
        </Shell>
      );
    default:
      return (
        <Shell>
          {state.error ? (
            <ErrorState
              error={state.error}
              onRetry={() => {
                void engine.open();
              }}
              title={
                state.error.code === "room_expired" ||
                state.error.code === "room_revoked"
                  ? "Transfer unavailable"
                  : "Transfer failed"
              }
            />
          ) : (
            <LoadingScreen />
          )}
        </Shell>
      );
  }
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
      {children}
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="rounded-md border border-border bg-card p-6 sm:p-8">
      <div className="flex items-center gap-3.5">
        <BurgerMark className="h-8 w-9 shrink-0 text-foreground" />
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight">
            Preparing the transfer…
          </h2>
          <p className="mt-0.5 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" aria-hidden="true" />
            Loading the transfer manifest.
          </p>
        </div>
      </div>
    </div>
  );
}
