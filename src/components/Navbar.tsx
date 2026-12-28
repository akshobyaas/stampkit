"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CloseIcon, LogOutIcon, MenuIcon } from "@uv-foundry/icons-react";

const NAV_LINKS = [
  { href: "/templates", label: "Templates" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/#pricing", label: "Pricing" },
];

interface NavUser {
  id: string;
  email: string;
  name: string;
  isAdmin?: boolean;
}

function CenterLinks() {
  const pathname = usePathname();
  return (
    <div className="hidden md:flex items-center gap-1 border border-ink/15 bg-surface px-1.5 py-1">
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
            className={`pressable relative inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] font-bold transition-colors ${
              active
                ? "bg-background text-ink"
                : "text-ink/70 hover:text-ink"
            }`}
          >
            {active && (
              <span
                className="h-1.5 w-1.5 rounded-full bg-brand shrink-0"
                aria-hidden="true"
              />
            )}
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}

function CenterLinksFallback() {
  return (
    <div className="hidden md:flex items-center gap-1 border border-ink/15 bg-surface px-1.5 py-1">
      {NAV_LINKS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="px-3.5 py-1.5 text-[13px] font-bold text-ink/70 hover:text-ink"
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}

function MobileLinks({
  user,
  onNavigate,
  onLogout,
}: {
  user: NavUser | null;
  onNavigate: () => void;
  onLogout: () => void;
}) {
  const pathname = usePathname();
  return (
    <div
      id="mobile-nav-drawer"
      className="md:hidden border-t border-ink/15 bg-surface px-4 pb-5 pt-2 shadow-[0_14px_30px_-18px_rgba(20,22,21,0.22)]"
    >
      <div className="flex flex-col divide-y divide-ink/10">
        {NAV_LINKS.map((item) => {
          const isAnchor = item.href.includes("#");
          const active =
            !isAnchor &&
            (pathname === item.href || pathname?.startsWith(`${item.href}/`));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`flex items-center justify-between py-3.5 font-poster text-lg tracking-tight ${
                active ? "text-brand" : "text-ink"
              }`}
            >
              <span>{item.label}</span>
              {active && (
                <span
                  className="h-2 w-2 rounded-full bg-brand"
                  aria-hidden="true"
                />
              )}
            </Link>
          );
        })}
      </div>

      <div className="mt-4 flex flex-col gap-2.5 pt-3 border-t border-ink/15">
        {user?.isAdmin && (
          <Link
            href="/admin"
            onClick={onNavigate}
            className="pressable inline-flex w-full items-center justify-center border border-brand/40 bg-background py-2.5 text-sm font-bold text-brand hover:border-brand"
          >
            Admin dashboard
          </Link>
        )}

        <Link
          href="/builder"
          onClick={onNavigate}
          className="pressable inline-flex w-full items-center justify-center bg-brand py-3 text-sm font-bold text-surface hover:bg-ink"
        >
          Create card
        </Link>

        {user ? (
          <>
            <Link
              href="/account"
              onClick={onNavigate}
              className="pressable inline-flex w-full items-center justify-center border border-ink/25 bg-surface py-2.5 text-sm font-bold text-ink hover:bg-background"
            >
              Account settings
            </Link>
            <button
              type="button"
              onClick={() => {
                onNavigate();
                onLogout();
              }}
              className="pressable inline-flex w-full items-center justify-center gap-2 border border-ink/25 bg-background py-2.5 text-sm font-bold text-ink"
            >
              <span>Sign out ({user.name.split(" ")[0]})</span>
              <LogOutIcon corner="sharp" size={14} />
            </button>
          </>
        ) : (
          <Link
            href="/login"
            onClick={onNavigate}
            className="pressable inline-flex w-full items-center justify-center border border-ink/25 bg-surface py-2.5 text-sm font-bold text-ink hover:bg-background"
          >
            Sign in
          </Link>
        )}
      </div>
    </div>
  );
}

function NavUserSync({ onRouteChange }: { onRouteChange: (path: string | null) => void }) {
  const pathname = usePathname();
  useEffect(() => {
    onRouteChange(pathname);
  }, [pathname, onRouteChange]);
  return null;
}

export function Navbar() {
  const router = useRouter();
  const [routeKey, setRouteKey] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [user, setUser] = useState<NavUser | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
  }, [routeKey]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.refresh();
  };

  return (
    <header
      className={`no-print sticky top-0 z-40 transition-colors duration-200 ${
        scrolled || menuOpen
          ? "bg-surface border-b border-ink/15 shadow-[0_6px_20px_-16px_rgba(20,22,21,0.22)]"
          : "bg-background border-b border-transparent"
      }`}
    >
      <Suspense fallback={null}>
        <NavUserSync onRouteChange={setRouteKey} />
      </Suspense>
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
        {/* Zone 1: Brand lockup */}
        <Link
          href="/"
          onClick={(e) => {
            setMenuOpen(false);
            if (routeKey === "/") {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
          }}
          className="pressable inline-flex items-center shrink-0 transition-transform duration-150 hover:scale-[1.03] active:scale-90 active:-rotate-3"
          aria-label="StampKit Home"
        >
          <img
            src="/images/stampkit-wordmark.webp"
            alt="StampKit"
            width={112}
            height={88}
            className="h-11 sm:h-[56px] w-auto select-none"
          />
        </Link>

        {/* Zone 2: Centered crisp rail */}
        <Suspense fallback={<CenterLinksFallback />}>
          <CenterLinks />
        </Suspense>

        {/* Zone 3: Auth + primary Milano Red CTA */}
        <nav
          aria-label="Account and actions"
          className="flex items-center gap-2.5 sm:gap-3 shrink-0"
        >
          {!loaded ? (
            <span
              aria-hidden="true"
              className="skeleton hidden md:inline-block h-8 w-16 rounded-md"
            />
          ) : user ? (
            <>
              {user.isAdmin && (
                <Link
                  href="/admin"
                  className="hidden md:inline-flex items-center border border-brand/40 bg-surface px-2.5 py-1.5 text-xs font-bold text-brand hover:border-brand hover:bg-background"
                >
                  Admin
                </Link>
              )}
              <Link
                href="/account"
                title={`Account settings (${user.email})`}
                className="pressable hidden md:inline-flex items-center gap-2 border border-ink/20 bg-surface px-2.5 py-1.5 text-xs font-bold text-ink hover:border-ink"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-sm bg-ink text-[11px] font-bold text-surface">
                  {user.name.trim().charAt(0).toUpperCase() || "M"}
                </span>
                <span className="max-w-[84px] truncate">
                  {user.name.split(" ")[0]}
                </span>
              </Link>
            </>
          ) : (
            <Link
              href="/login"
              className="hidden md:inline-flex items-center px-2.5 py-1.5 text-[13px] font-bold text-ink/75 hover:text-ink"
            >
              Sign in
            </Link>
          )}

          <Link
            href="/builder"
            className="pressable inline-flex items-center justify-center bg-brand px-3.5 py-2 text-xs font-bold text-surface hover:bg-ink shrink-0"
          >
            Create card
          </Link>

          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((o) => !o)}
            className="pressable inline-flex md:hidden h-9 w-9 items-center justify-center border border-ink/25 bg-surface text-ink"
          >
            {menuOpen ? <CloseIcon corner="sharp" size={16} /> : <MenuIcon corner="sharp" size={16} />}
          </button>
        </nav>
      </div>

      {menuOpen && (
        <Suspense fallback={null}>
          <MobileLinks
            user={user}
            onNavigate={() => setMenuOpen(false)}
            onLogout={handleLogout}
          />
        </Suspense>
      )}
    </header>
  );
}
