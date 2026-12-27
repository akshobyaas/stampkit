"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";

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
    <div className="hidden sm:flex items-center gap-5">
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
            className={`text-sm font-bold transition-colors ${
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
    <div className="hidden sm:flex items-center gap-5">
      {NAV_LINKS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="text-sm font-bold text-ink hover:text-brand"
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
        className="skeleton hidden sm:inline-block h-7 w-14 rounded-lg"
      />
    );
  }

  if (user) {
    return (
      <button
        type="button"
        onClick={handleLogout}
        title={`Signed in as ${user.email}. Click to sign out.`}
        className="pressable hidden sm:inline-flex items-center gap-1.5 text-sm font-bold text-ink/70 hover:text-ink"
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
      className="hidden sm:inline-flex items-center text-sm font-bold text-ink/70 hover:text-ink"
    >
      Sign in
    </Link>
  );
}

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="no-print sticky top-0 z-40 bg-background border-b-2 border-ink/15">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
        <Link
          href="/"
          onClick={() => setMenuOpen(false)}
          className="pressable inline-flex items-center gap-2 font-bold text-ink shrink-0"
        >
          <BrandMark className="h-7 w-7" />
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
            className="pressable border border-ink bg-surface px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-bold text-ink hover:bg-ink hover:text-surface shrink-0"
          >
            Create card
          </Link>

          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((o) => !o)}
            className="pressable inline-flex sm:hidden h-9 w-9 items-center justify-center border border-ink/30 bg-surface text-ink"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </nav>
      </div>

      {menuOpen && (
        <div
          id="mobile-nav-drawer"
          className="sm:hidden border-t-2 border-ink/15 bg-surface px-4 py-3 space-y-1"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className="block py-2.5 text-sm font-bold text-ink border-b border-ink/10 last:border-0 hover:text-brand"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/login"
            onClick={() => setMenuOpen(false)}
            className="block py-2.5 text-sm font-bold text-ink/75 hover:text-brand"
          >
            Sign in
          </Link>
        </div>
      )}
    </header>
  );
}
