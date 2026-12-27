"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  DownloadIcon,
  ExternalLinkIcon,
  LoaderIcon,
  TrashIcon,
} from "@uv-foundry/icons-react";
import { formatRelativeTime } from "@/lib/utils";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  isDemo?: boolean;
  createdAt: string;
  programCount: number;
}

interface AdminProgram {
  id: string;
  businessName: string;
  slug: string;
  category: string;
  cardMode?: "digital" | "print";
  ownerEmail: string;
  createdAt: string;
  stats?: {
    memberCount: number;
    unclaimedCount: number;
    totalStamps: number;
    totalRedemptions: number;
  };
}

interface AdminOverview {
  storageMode: "upstash-redis" | "vercel-kv" | "memory-fallback" | "local-json";
  totals: {
    users: number;
    programs: number;
    cards: number;
    claimedCards: number;
    totalStamps: number;
    totalRedemptions: number;
    events: number;
  };
  users: AdminUser[];
  programs: AdminProgram[];
}

export function AdminDashboardClient() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadOverview = () => {
    setLoading(true);
    fetch("/api/admin/overview", { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          setErrorCode(json?.code || String(res.status));
          setErrorMsg(json?.error || "Access denied.");
          setData(null);
          return;
        }
        setErrorCode(null);
        setErrorMsg(null);
        setData(json);
      })
      .catch(() => {
        setErrorCode("NETWORK");
        setErrorMsg("Could not reach admin API.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    fetch("/api/admin/overview", { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!active) return;
        if (!res.ok) {
          setErrorCode(json?.code || String(res.status));
          setErrorMsg(json?.error || "Access denied.");
          setData(null);
          return;
        }
        setErrorCode(null);
        setErrorMsg(null);
        setData(json);
      })
      .catch(() => {
        if (!active) return;
        setErrorCode("NETWORK");
        setErrorMsg("Could not reach admin API.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleDeleteProgram = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}" and all its customer cards permanently?`)) {
      return;
    }
    setDeletingId(id);
    try {
      const res = await fetch(`/api/admin/programs/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        loadOverview();
      }
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm font-semibold text-ink-muted">
        <LoaderIcon corner="sharp" size={18} className="animate-spin text-brand" />
        Loading admin overview...
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="mx-auto max-w-lg border-2 border-ink bg-surface p-8 text-center space-y-4">
        <h2 className="font-poster text-xl text-ink">
          {errorCode === "ADMIN_UNCONFIGURED"
            ? "Admin email not set"
            : errorCode === "UNAUTHORIZED"
              ? "Sign in required"
              : "Admin access only"}
        </h2>
        <p className="text-sm text-ink/75">{errorMsg}</p>
        {errorCode === "ADMIN_UNCONFIGURED" ? (
          <p className="border border-ink/20 bg-background p-3 font-mono text-xs text-ink">
            Add <strong>ADMIN_EMAIL</strong> in Vercel Project Settings →
            Environment Variables, then redeploy and sign in with that exact
            email.
          </p>
        ) : (
          <Link
            href={errorCode === "UNAUTHORIZED" ? "/login?next=/admin" : "/dashboard"}
            className="pressable inline-flex items-center justify-center bg-brand px-5 py-2.5 text-xs font-bold text-surface hover:bg-ink"
          >
            {errorCode === "UNAUTHORIZED" ? "Sign in" : "Back to dashboard"}
          </Link>
        )}
      </div>
    );
  }

  if (!data) return null;

  const storageLabel =
    data.storageMode === "upstash-redis"
      ? "Upstash Redis (Persistent)"
      : data.storageMode === "vercel-kv"
        ? "Vercel KV (Persistent)"
        : data.storageMode === "local-json"
          ? "Local JSON (.data/stampkit-db.json)"
          : "Temporary Memory (Add Upstash Redis!)";

  return (
    <div className="space-y-6">
      {/* Storage status bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-2 p-4 ${
          data.storageMode === "memory-fallback"
            ? "border-brand bg-surface"
            : "border-ink/20 bg-surface"
        }`}
      >
        <div className="space-y-0.5">
          <p className="text-xs font-bold uppercase tracking-wider text-ink/60">
            Active storage backend
          </p>
          <p
            className={`text-sm font-bold ${
              data.storageMode === "memory-fallback"
                ? "text-brand"
                : "text-ink"
            }`}
          >
            {storageLabel}
          </p>
        </div>
        <a
          href="/api/admin/export"
          className="pressable inline-flex items-center gap-2 border-2 border-ink bg-ink px-4 py-2 text-xs font-bold text-surface hover:bg-brand hover:border-brand"
        >
          <DownloadIcon corner="sharp" size={14} />
          Download JSON backup
        </a>
      </div>

      {/* Platform KPI strip */}
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          ["Clients", data.totals.users],
          ["Programs", data.totals.programs],
          ["Cards", data.totals.cards],
          ["Claimed", data.totals.claimedCards],
          ["Stamps", data.totals.totalStamps],
          ["Redeemed", data.totals.totalRedemptions],
        ].map(([label, val]) => (
          <div
            key={label as string}
            className="border-2 border-ink/20 bg-surface p-4 text-center"
          >
            <dt className="text-[11px] font-bold uppercase tracking-wider text-ink/60">
              {label}
            </dt>
            <dd className="mt-1 font-poster text-2xl text-ink tabular-nums">
              {val}
            </dd>
          </div>
        ))}
      </dl>

      {/* Clients / Merchant Accounts */}
      <section className="border-2 border-ink bg-surface p-5 sm:p-6">
        <h2 className="font-poster text-lg text-ink mb-4">
          Clients ({data.users.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b-2 border-ink/15 text-[11px] font-bold uppercase tracking-wider text-ink/60">
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Shops</th>
                <th className="py-2">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4 font-bold text-ink">
                    {u.name}
                    {u.isDemo && (
                      <span className="ml-2 border border-ink/25 bg-background px-1.5 py-0.5 font-mono text-[10px] text-ink/70">
                        DEMO
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-4 font-mono text-ink/80">{u.email}</td>
                  <td className="py-3 pr-4 font-bold tabular-nums text-ink">
                    {u.programCount}
                  </td>
                  <td className="py-3 text-ink/65">
                    {formatRelativeTime(u.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* All Loyalty Programs */}
      <section className="border-2 border-ink bg-surface p-5 sm:p-6">
        <h2 className="font-poster text-lg text-ink mb-4">
          All Programs ({data.programs.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b-2 border-ink/15 text-[11px] font-bold uppercase tracking-wider text-ink/60">
                <th className="py-2 pr-4">Shop</th>
                <th className="py-2 pr-4">Owner</th>
                <th className="py-2 pr-4">Mode</th>
                <th className="py-2 pr-4">Members</th>
                <th className="py-2 pr-4">Stamps</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {data.programs.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-4">
                    <div className="font-bold text-ink">{p.businessName}</div>
                    <div className="text-[10.5px] text-ink/60">{p.category}</div>
                  </td>
                  <td className="py-3 pr-4 font-mono text-ink/80">
                    {p.ownerEmail}
                  </td>
                  <td className="py-3 pr-4">
                    <span className="border border-brand/30 bg-background px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-brand">
                      {p.cardMode === "print" ? "Printable" : "Digital QR"}
                    </span>
                  </td>
                  <td className="py-3 pr-4 font-bold tabular-nums text-ink">
                    {p.stats?.memberCount ?? 0}
                  </td>
                  <td className="py-3 pr-4 font-bold tabular-nums text-ink">
                    {p.stats?.totalStamps ?? 0}
                  </td>
                  <td className="py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        href={`/dashboard/${p.id}`}
                        className="pressable inline-flex items-center gap-1 border border-ink/25 bg-surface px-2.5 py-1.5 font-bold text-ink hover:border-ink"
                      >
                        <ExternalLinkIcon corner="sharp" size={12} />
                        Open
                      </Link>
                      <button
                        type="button"
                        disabled={deletingId === p.id}
                        onClick={() => handleDeleteProgram(p.id, p.businessName)}
                        aria-label={`Delete ${p.businessName}`}
                        className="pressable border border-ink/25 p-1.5 text-ink/70 hover:border-brand hover:bg-brand hover:text-surface"
                      >
                        {deletingId === p.id ? (
                          <LoaderIcon
                            corner="sharp"
                            size={13}
                            className="animate-spin"
                          />
                        ) : (
                          <TrashIcon corner="sharp" size={13} />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
