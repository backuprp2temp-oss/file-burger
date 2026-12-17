import Link from "next/link";
import { BurgerMark } from "./logo";

const groups = [
  {
    title: "Transfer",
    links: [
      { href: "/send", label: "Send files" },
      { href: "/about", label: "How it works" },
      { href: "/faq", label: "FAQ" },
    ],
  },
  {
    title: "Policies",
    links: [
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card/40">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-10 sm:px-6 md:grid-cols-[1fr_auto_auto]">
        <div className="max-w-sm">
          <div className="flex items-center gap-2.5">
            <BurgerMark className="h-5 w-6 text-foreground" />
            <span translate="no" className="font-display text-base font-bold tracking-tight">
              File Burger
            </span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Direct browser-to-browser file transfers over DTLS-encrypted WebRTC
            DataChannels. Nothing is uploaded or stored on an intermediary server.
          </p>
        </div>

        {groups.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h2 className="font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {group.title}
            </h2>
            <ul className="mt-3 space-y-2">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-block py-0.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="border-t border-border py-4">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 font-mono text-xs text-muted-foreground sm:px-6">
          <span>© {new Date().getFullYear()} File Burger</span>
          <span>WebRTC DataChannels · Ephemeral signaling · No analytics</span>
        </div>
      </div>
    </footer>
  );
}
