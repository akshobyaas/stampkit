"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  GiftIcon,
  LoaderIcon,
  PlusIcon,
  PrinterIcon,
  ScanIcon,
  TrashIcon,
} from "@uv-foundry/icons-react";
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
        className="border-2 border-ink bg-surface p-8 text-center space-y-3"
      >
        <p className="font-poster text-lg text-ink">
          Unable to load programs
        </p>
        <p className="text-sm text-ink/70">{error}</p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setError(null);
            loadPrograms();
          }}
          className="pressable inline-flex items-center justify-center border-2 border-ink bg-brand px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-surface hover:bg-ink"
        >
          Try again
        </button>
      </div>
    );
  }

  if (programs.length === 0) {
    return (
      <div className="border-2 border-dashed border-ink/35 bg-surface p-12 text-center">
        <h2 className="font-poster text-2xl text-ink">
          No loyalty programs yet
        </h2>
        <p className="mt-1 text-sm text-ink/70">
          Pick a template to create your first digital and printable card.
        </p>
        <Link
          href="/builder"
          className="pressable mt-5 inline-flex items-center gap-2 border-2 border-ink bg-brand px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-surface hover:bg-ink"
        >
          <PlusIcon corner="sharp" size={16} />
          Create a card
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {!signedIn && (
        <div className="flex flex-col gap-3 border-2 border-ink bg-surface px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold text-ink">
              Viewing public demo shops
            </p>
            <p className="text-xs text-ink/70">
              Sign in or create a free merchant account to keep your own
              programs private.
            </p>
          </div>
          <Link
            href="/login"
            className="pressable inline-flex shrink-0 items-center justify-center border-2 border-ink bg-surface px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-ink hover:bg-ink hover:text-surface"
          >
            Sign in
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {programs.map((program) => (
        <article
          key={program.id}
          className="flex flex-col border-2 border-ink bg-surface p-5 transition-transform duration-200 hover:-translate-y-0.5"
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-poster text-xl leading-tight tracking-tight text-ink truncate">
                  {program.businessName}
                </h2>
                <span className="border border-ink/25 bg-background px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-ink shrink-0">
                  {program.category}
                </span>
                <span className="border border-brand/30 bg-surface px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-brand shrink-0">
                  {program.cardMode === "print" ? "Printable" : "Digital QR"}
                </span>
              </div>
              <p className="mt-1 text-xs text-ink/70 truncate">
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
              className="pressable border border-ink/20 p-2 text-ink/70 hover:border-ink hover:bg-ink hover:text-surface"
            >
              {deletingId === program.id ? (
                <LoaderIcon corner="sharp" size={16} className="animate-spin" />
              ) : (
                <TrashIcon corner="sharp" size={16} />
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

          <dl className="mb-4 grid grid-cols-3 gap-2 border-2 border-ink/15 bg-background/60 p-3 text-center">
            <div>
              <dt className="text-[10.5px] font-bold uppercase tracking-wider text-ink/60">
                Members
              </dt>
              <dd className="mt-0.5 font-poster text-xl text-ink tabular-nums">
                {program.stats?.memberCount ?? 0}
              </dd>
            </div>
            <div>
              <dt className="text-[10.5px] font-bold uppercase tracking-wider text-ink/60">Stamps</dt>
              <dd className="mt-0.5 font-poster text-xl text-ink tabular-nums">
                {program.stats?.totalStamps ?? 0}
              </dd>
            </div>
            <div>
              <dt className="text-[10.5px] font-bold uppercase tracking-wider text-ink/60">
                Redeemed
              </dt>
              <dd className="mt-0.5 inline-flex items-center justify-center gap-1 font-poster text-xl text-brand tabular-nums">
                <GiftIcon corner="sharp" size={14} />
                {program.stats?.totalRedemptions ?? 0}
              </dd>
            </div>
          </dl>

          {program.cardMode === "print" ? (
            <div className="mt-auto grid grid-cols-2 gap-2">
              <Link
                href={`/dashboard/${program.id}`}
                className="pressable inline-flex items-center justify-center border-2 border-ink bg-ink px-3 py-2.5 text-[11px] font-extrabold uppercase tracking-wider text-surface hover:bg-brand"
              >
                Manage
              </Link>
              <Link
                href={`/dashboard/${program.id}/print`}
                className="pressable inline-flex items-center justify-center gap-1.5 border-2 border-ink bg-brand px-3 py-2.5 text-[11px] font-extrabold uppercase tracking-wider text-surface hover:bg-ink"
              >
                <PrinterIcon corner="sharp" size={14} />
                Print PDF
              </Link>
            </div>
          ) : (
            <div className="mt-auto grid grid-cols-3 gap-2">
              <Link
                href={`/dashboard/${program.id}`}
                className="pressable inline-flex items-center justify-center border-2 border-ink bg-ink px-3 py-2.5 text-[11px] font-extrabold uppercase tracking-wider text-surface hover:bg-brand"
              >
                Manage
              </Link>
              <Link
                href={`/dashboard/${program.id}/print`}
                className="pressable inline-flex items-center justify-center gap-1.5 border-2 border-ink bg-surface px-3 py-2.5 text-[11px] font-extrabold uppercase tracking-wider text-ink hover:bg-ink hover:text-surface"
              >
                <PrinterIcon corner="sharp" size={14} />
                Poster
              </Link>
              <Link
                href={`/dashboard/${program.id}/scan`}
                className="pressable inline-flex items-center justify-center gap-1.5 border-2 border-ink bg-brand px-3 py-2.5 text-[11px] font-extrabold uppercase tracking-wider text-surface hover:bg-ink"
              >
                <ScanIcon corner="sharp" size={14} />
                Scan
              </Link>
            </div>
          )}
        </article>
      ))}
      </div>
    </div>
  );
}
