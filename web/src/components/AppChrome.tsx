"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { motion, MotionConfig } from "motion/react";
import { KeepAliveBanner } from "@/components/KeepAliveBanner";
import { AppUpdateBanner } from "@/components/AppUpdateBanner";
import { RestTimerHost } from "@/components/RestTimerHost";
import { PendingSessionSync } from "@/components/PendingSessionSync";
import {
  IconDumbbell,
  IconGear,
  IconHome,
  IconProgress,
  IconCalendar,
} from "@/components/icons";

const links = [
  { href: "/dashboard", label: "Today", Icon: IconHome },
  { href: "/train", label: "Plan", Icon: IconCalendar },
  { href: "/train/start", label: "Train", Icon: IconDumbbell },
  { href: "/progress", label: "Progress", Icon: IconProgress },
];

function isActive(pathname: string, href: string) {
  if (href === "/train") return pathname === "/train" || pathname.startsWith("/train/manage") || pathname.startsWith("/train/schedule");
  if (href === "/train/start") return pathname.startsWith("/train/") && !pathname.startsWith("/train/manage") && !pathname.startsWith("/train/schedule");
  if (href === "/progress") return pathname.startsWith("/progress") || pathname.startsWith("/coach");
  return pathname === href;
}

function Nav({ pathname }: { pathname: string }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useState(pathname);

  useEffect(() => {
    setOptimistic(pathname);
  }, [pathname]);

  // Warm tab JS + RSC in the background so the next switch is instant
  useEffect(() => {
    for (const l of links) {
      void router.prefetch(l.href);
    }
  }, [router]);

  function go(href: string) {
    if (href === optimistic) return;
    setOptimistic(href);
    startTransition(() => {
      router.push(href);
    });
  }

  return (
    <nav
      className="mobile-nav fixed bottom-0 left-0 right-0 z-40 px-3 lg:hidden"
      style={{
        paddingBottom: "max(10px, env(safe-area-inset-bottom, 0px))",
      }}
      aria-label="Primary"
    >
      <div
        className="mx-auto flex max-w-lg items-stretch gap-1 rounded-full border border-[rgba(147,197,253,0.16)] bg-[rgba(15,21,34,0.84)] p-1.5 shadow-[0_12px_34px_rgba(0,0,0,0.5)] backdrop-blur-xl"
        style={{ touchAction: "manipulation" }}
      >
        {links.map((l) => {
          const active = isActive(optimistic, l.href);
          return (
            <button
              key={l.href}
              type="button"
              onClick={() => go(l.href)}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-[46px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1 transition-colors active:bg-[rgba(255,255,255,0.06)] ${
                active
                  ? "text-[#93c5fd]"
                  : "text-[var(--dim)] hover:text-[var(--muted)]"
              }`}
              style={{ WebkitTapHighlightColor: "transparent" }}
            >
              {active ? (
                <motion.span
                  layoutId="mobile-nav-pill"
                  transition={{ type: "spring", stiffness: 460, damping: 36 }}
                  className="pointer-events-none absolute inset-0 rounded-full bg-[rgba(59,130,246,0.18)] shadow-[inset_0_0_0_1px_rgba(96,165,250,0.42)]"
                  aria-hidden
                />
              ) : null}
              <span className="pointer-events-none relative z-10" aria-hidden>
                <l.Icon size={19} strokeWidth={active ? 2.2 : 1.9} />
              </span>
              <span className="pointer-events-none relative z-10 font-mono text-[9.5px] font-medium uppercase leading-none tracking-[0.08em]">
                {l.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function AppChrome({
  children,
  displayName,
}: {
  children: React.ReactNode;
  displayName: string;
}) {
  const pathname = usePathname();
  const isSession = /\/train\/[^/]+\/session\/?$/.test(pathname);
  const isDayPreview = /^\/train\/[^/]+\/?$/.test(pathname) && !["/train/start", "/train/manage", "/train/schedule"].includes(pathname);

  return (
    <MotionConfig reducedMotion="user">
    <div className={`app-shell ${isSession ? "app-shell-session" : ""}`}>
      <aside className="desktop-sidebar" aria-label="Desktop navigation">
        <Link href="/dashboard" className="brand">
          <span className="brand-mark" aria-hidden>
            <i />
            <i />
            <i />
          </span>
          <span>
            Fit<span className="text-[#60a5fa]">Track</span>
          </span>
        </Link>
        <p className="eyebrow mt-9 mb-3 px-3 text-[10px] tracking-[0.16em]">Workspace</p>
        <nav className="space-y-1" aria-label="Desktop primary">
          {links.filter(l => l.href !== "/settings").map(({ href, label, Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`sidebar-link relative ${active ? "active" : ""}`}
              >
                {active ? (
                  <motion.span
                    layoutId="desktop-nav-pill"
                    transition={{ type: "spring", stiffness: 460, damping: 36 }}
                    className="pointer-events-none absolute inset-0 rounded-full bg-[rgba(59,130,246,0.18)] shadow-[inset_0_0_0_1px_rgba(96,165,250,0.4),0_4px_18px_rgba(59,130,246,0.22)]"
                    aria-hidden
                  />
                ) : null}
                <span className="relative z-10 flex items-center gap-3.5">
                  <Icon size={19} strokeWidth={active ? 2.2 : 1.9} />
                  <span>{label}</span>
                </span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto space-y-2 border-t border-[rgba(148,163,184,0.12)] pt-4">
          <Link
            href="/settings"
            className={`sidebar-link relative ${pathname.startsWith("/settings") ? "active" : ""}`}
            aria-current={pathname.startsWith("/settings") ? "page" : undefined}
          >
            {pathname.startsWith("/settings") ? (
              <motion.span
                layoutId="desktop-nav-pill"
                transition={{ type: "spring", stiffness: 460, damping: 36 }}
                className="pointer-events-none absolute inset-0 rounded-xl bg-[rgba(59,130,246,0.16)] shadow-[inset_0_0_0_1px_rgba(96,165,250,0.34),0_4px_18px_rgba(59,130,246,0.18)]"
                aria-hidden
              />
            ) : null}
            <span className="relative z-10 flex items-center gap-3.5">
              <IconGear size={19} />
              <span>Settings</span>
            </span>
          </Link>
          <div className="flex items-center gap-2.5 rounded-xl border border-[rgba(148,163,184,0.1)] bg-[rgba(255,255,255,0.03)] px-3 py-2.5">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[rgba(59,130,246,0.2)] text-xs font-bold text-[#93c5fd]">
              {displayName.slice(0, 1).toUpperCase()}
            </span>
            <p className="truncate text-xs font-semibold text-[var(--text)]">
              {displayName}
            </p>
          </div>
        </div>
      </aside>
      {!isSession && !isDayPreview ? (
        <header
          className="app-header sticky top-0 z-20 border-b border-[var(--border-solid)] bg-[var(--bg)]/95 px-4 py-2.5 backdrop-blur-sm lg:hidden"
          style={{ paddingTop: "max(12px, env(safe-area-inset-top, 0px))" }}
        >
          <Link href="/dashboard" className="blueprint-brand" aria-label="FitTrack home">
            <span className="brand-mark" aria-hidden><i /><i /><i /></span>
            <span><strong>FitTrack</strong><small>Your plan. Your progress.</small></span>
          </Link>
          <Link href="/settings" className="header-settings" aria-label="Settings"><IconGear size={21} /></Link>
        </header>
      ) : null}

      <main
        className={`app-main ${isSession || isDayPreview ? "app-main-flush" : ""}`}
        style={
          isSession
            ? undefined
            : {
                paddingBottom: "calc(88px + env(safe-area-inset-bottom, 0px))",
              }
        }
      >
        {!isSession && !isDayPreview ? <PendingSessionSync /> : null}
        {!isSession && !isDayPreview ? <KeepAliveBanner /> : null}
        <RestTimerHost />
        {/* Opacity-only transition: never put transform on this wrapper or it breaks position:fixed children (rest timer, sheets, modals) on iOS. */}
        <motion.div
          key={pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
        >
          {children}
        </motion.div>
      </main>

      {!isSession ? <Nav pathname={pathname} /> : null}
      {!isSession ? <AppUpdateBanner /> : null}
    </div>
    </MotionConfig>
  );
}

