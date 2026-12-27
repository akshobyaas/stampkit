"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Stamp } from "lucide-react";

const NAV_LINKS = [
  { href: "/templates", label: "Templates" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/#pricing", label: "Pricing" },
];

interface NavUser {
  id: string;
  email: string;
  name: string;
}

function NavLinks() {
  const pathname = usePathname();
  return (
    <div className="flex items-center gap-3 sm:gap-5">
      {NAV_LINKS.map((item) => {
        const isAnchor = item.href.includes("#");
        const active =
          !isAnchor &&
          (pathname === item.href || pathname?.startsWith(`${item.href}/`));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`${isAnchor ? "hidden sm:inline " : ""}text-xs sm:text-sm font-bold transition-colors ${
              active
                ? "text-brand underline decoration-2 underline-offset-4"
                : "text-ink hover:text-brand"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}

function NavLinksFallback() {
  return (
    <div className="flex items-center gap-3 sm:gap-5">
      {NAV_LINKS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={`${item.href.includes("#") ? "hidden sm:inline " : ""}text-xs sm:text-sm font-bold text-ink hover:text-brand`}
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}

function AuthLink() {
  const router = useRouter();
  const [user, setUser] = useState<NavUser | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data) => {
        if (active) setUser(data.user || null);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.refresh();
  };

  if (!loaded) {
    return (
      <span
        aria-hidden="true"
        className="skeleton h-7 w-14 rounded-lg inline-block"
      />
    );
  }

  if (user) {
    return (
      <button
        type="button"
        onClick={handleLogout}
        title={`Signed in as ${user.email}. Click to sign out.`}
        className="pressable hidden sm:inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-ink/70 hover:text-ink"
      >
        <span className="max-w-[96px] truncate">
          {user.name.split(" ")[0]}
        </span>
        <LogOut className="h-3.5 w-3.5" />
      </button>
    );
  }

  return (
    <Link
      href="/login"
      className="hidden sm:inline-flex items-center text-xs sm:text-sm font-bold text-ink/70 hover:text-ink"
    >
      Sign in
    </Link>
  );
}

export function Navbar() {
  return (
    <header className="no-print sticky top-0 z-40 bg-background border-b-2 border-ink/15">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
        <Link
          href="/"
          className="pressable inline-flex items-center gap-2 font-bold text-ink shrink-0"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-surface">
            <Stamp className="h-3.5 w-3.5" />
          </span>
          <span className="font-display text-base font-bold tracking-tight">
            StampKit
          </span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="flex items-center gap-3 sm:gap-5"
        >
          <Suspense fallback={<NavLinksFallback />}>
            <NavLinks />
          </Suspense>

          <div className="h-4 w-px bg-ink/20 hidden sm:block" aria-hidden="true" />

          <AuthLink />

          <Link
            href="/builder"
            className="pressable border-2 border-ink bg-surface px-3 py-1.5 sm:px-3.5 sm:py-2 text-[11px] font-extrabold uppercase tracking-wider text-ink hover:bg-ink hover:text-surface shrink-0"
          >
            Create card
          </Link>
        </nav>
      </div>
    </header>
  );
}
