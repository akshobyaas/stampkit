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
    <div className="flex items-center gap-1 sm:gap-2">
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
            className={`pressable rounded-lg px-2.5 sm:px-3 py-1.5 text-sm font-medium ${
              active
                ? "text-ink bg-surface border border-ink/20"
                : "text-ink-muted hover:text-ink"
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
    <div className="flex items-center gap-1 sm:gap-2">
      {NAV_LINKS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="rounded-lg px-2.5 sm:px-3 py-1.5 text-sm font-medium text-ink-muted hover:text-ink"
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
        className="skeleton h-8 w-16 rounded-lg inline-block"
      />
    );
  }

  if (user) {
    return (
      <button
        type="button"
        onClick={handleLogout}
        title={`Signed in as ${user.email}. Click to sign out.`}
        className="pressable inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-ink-muted hover:text-ink hover:bg-surface"
      >
        <span className="hidden sm:inline max-w-[100px] truncate">
          {user.name.split(" ")[0]}
        </span>
        <LogOut className="h-3.5 w-3.5" />
      </button>
    );
  }

  return (
    <Link
      href="/login"
      className="pressable inline-flex items-center rounded-lg px-3 py-1.5 text-sm font-semibold text-ink hover:bg-surface"
    >
      Sign in
    </Link>
  );
}

export function Navbar() {
  return (
    <header className="no-print sticky top-0 z-40 bg-bg border-b-2 border-ink/15">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="pressable inline-flex items-center gap-2 font-bold tracking-tight text-ink rounded-lg py-1 pr-1 shrink-0"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-brand text-white">
            <Stamp className="h-4 w-4" />
          </span>
          <span className="text-[17px] font-display">StampKit</span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="flex items-center gap-2 sm:gap-4"
        >
          <Suspense fallback={<NavLinksFallback />}>
            <NavLinks />
          </Suspense>

          <div className="h-4 w-px bg-line hidden sm:block" aria-hidden="true" />

          <AuthLink />
        </nav>
      </div>
    </header>
  );
}
