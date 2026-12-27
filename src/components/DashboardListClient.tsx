"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge } from "@astryxdesign/core/Badge";
import {
  Gift,
  Loader2,
  Plus,
  Printer,
  ScanLine,
  Trash2,
} from "lucide-react";
import { LoyaltyCardFace } from "@/components/LoyaltyCardPreview";
import { DashboardListSkeleton } from "@/components/Skeletons";
import { type PublicProgram } from "@/lib/types";

export function DashboardListClient() {
  const [programs, setPrograms] = useState<PublicProgram[]>([]);
  const [signedIn, setSignedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadPrograms = () => {
    fetch("/api/programs", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setPrograms(data.programs || []);
        setSignedIn(Boolean(data.signedIn));
        setError(null);
      })
      .catch(() => {
        setError("Could not load loyalty programs. Please check your connection and retry.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    fetch("/api/programs", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (active) {
          setPrograms(data.programs || []);
          setSignedIn(Boolean(data.signedIn));
          setError(null);
        }
      })
      .catch(() => {
        if (active) {
          setError("Could not load loyalty programs. Please check your connection and retry.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}" and all its customer cards?`)) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/programs/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setPrograms((prev) => prev.filter((p) => p.id !== id));
      }
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return <DashboardListSkeleton />;
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-2xl border-2 border-ink bg-surface p-8 text-center space-y-3"
      >
        <p className="text-base font-extrabold text-ink">
          Unable to load programs
        </p>
        <p className="text-sm text-ink-muted">{error}</p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setError(null);
            loadPrograms();
          }}
          className="pressable inline-flex items-center justify-center rounded-lg bg-brand px-4 py-2 text-xs font-bold text-white hover:bg-ink"
        >
          Try again
        </button>
      </div>
    );
  }

  if (programs.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-surface p-12 text-center">
        <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-ink">
          No loyalty programs yet
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Pick a template to create your first digital and printable card.
        </p>
        <Link
          href="/builder"
          className="pressable mt-5 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-dark"
        >
          <Plus className="h-4 w-4" />
          Create a card
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {!signedIn && (
        <div className="flex flex-col gap-3 rounded-2xl border border-ink/20 bg-surface px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold text-ink">
              Viewing public demo shops
            </p>
            <p className="text-xs text-ink-muted">
              Sign in or create a free merchant account to keep your own
              programs private.
            </p>
          </div>
          <Link
            href="/login"
            className="pressable inline-flex shrink-0 items-center justify-center rounded-lg border border-ink bg-surface px-4 py-2 text-xs font-bold text-ink hover:bg-ink hover:text-white"
          >
            Sign in
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {programs.map((program) => (
        <article
          key={program.id}
          className="hover-lift surface-card flex flex-col rounded-2xl p-5"
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold text-ink truncate">
                  {program.businessName}
                </h2>
                <Badge label={program.category} variant="neutral" />
              </div>
              <p className="mt-0.5 text-xs text-ink-muted truncate">
                {program.programType === "points"
                  ? `${program.rewardTitle} at ${program.targetPoints || 100} pts`
                  : program.programType === "punch"
                    ? `${program.stampsRequired}-session punch pass`
                    : `${program.rewardTitle}, ${program.stampsRequired} stamps`}
              </p>
            </div>
            <button
              type="button"
              disabled={deletingId === program.id}
              onClick={() => handleDelete(program.id, program.businessName)}
              aria-label={`Delete ${program.businessName}`}
              className="pressable rounded-lg p-2 text-ink-muted hover:bg-ink hover:text-white"
            >
              {deletingId === program.id ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
            </button>
          </div>

          <Link
            href={`/dashboard/${program.id}`}
            className="block mb-4 rounded-2xl"
          >
            <LoyaltyCardFace
              design={program}
              side="front"
              filledStamps={Math.min(3, program.stampsRequired - 1)}
              compact
            />
          </Link>

          <dl className="mb-4 grid grid-cols-3 gap-2 rounded-xl border border-line bg-surface-muted/50 p-3 text-center">
            <div>
              <dt className="text-[11px] font-medium text-ink-muted">
                Members
              </dt>
              <dd className="mt-0.5 text-lg font-extrabold text-ink tabular-nums">
                {program.stats?.memberCount ?? 0}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-ink-muted">Stamps</dt>
              <dd className="mt-0.5 text-lg font-extrabold text-ink tabular-nums">
                {program.stats?.totalStamps ?? 0}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-ink-muted">
                Redeemed
              </dt>
              <dd className="mt-0.5 inline-flex items-center justify-center gap-1 text-lg font-extrabold text-success tabular-nums">
                <Gift className="h-3.5 w-3.5" />
                {program.stats?.totalRedemptions ?? 0}
              </dd>
            </div>
          </dl>

          <div className="mt-auto grid grid-cols-3 gap-2">
            <Link
              href={`/dashboard/${program.id}`}
              className="pressable inline-flex items-center justify-center rounded-lg bg-ink px-3 py-2.5 text-xs font-bold text-white hover:bg-ink/85"
            >
              Manage
            </Link>
            <Link
              href={`/dashboard/${program.id}/print`}
              className="pressable inline-flex items-center justify-center gap-1.5 rounded-lg border border-line bg-surface-muted px-3 py-2.5 text-xs font-bold text-ink hover:bg-line/70"
            >
              <Printer className="h-3.5 w-3.5" />
              Print
            </Link>
            <Link
              href={`/dashboard/${program.id}/scan`}
              className="pressable inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand px-3 py-2.5 text-xs font-bold text-white hover:bg-brand-dark"
            >
              <ScanLine className="h-3.5 w-3.5" />
              Scan
            </Link>
          </div>
        </article>
      ))}
      </div>
    </div>
  );
}
