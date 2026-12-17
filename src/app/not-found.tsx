import Link from "next/link";
import { BurgerMark } from "@/components/logo";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-start px-4 py-16 sm:px-6 sm:py-24">
      <div className="w-full rounded-md border border-border bg-card p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <BurgerMark className="h-8 w-9 text-muted-foreground" />
          <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            404 · Not found
          </span>
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold tracking-tight sm:text-3xl">
          Page not found
        </h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          This page doesn’t exist. If you followed a transfer link, it may have
          expired or been revoked by the sender.
        </p>
        <div className="mt-6 flex flex-wrap gap-2.5">
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-md bg-accent px-4 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-strong"
          >
            Go home
          </Link>
          <Link
            href="/send"
            className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            Send files
          </Link>
        </div>
      </div>
    </div>
  );
}
