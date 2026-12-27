"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRightIcon, LoaderIcon } from "@uv-foundry/icons-react";
import { LoyaltyCardFace } from "@/components/LoyaltyCardPreview";
import { type PublicProgram } from "@/lib/types";

export function JoinClient({ slug }: { slug: string }) {
  const router = useRouter();
  const [program, setProgram] = useState<PublicProgram | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [existingToken, setExistingToken] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`/api/programs/${encodeURIComponent(slug)}`, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("Not found");
        return res.json();
      })
      .then((data) => {
        const p = data.program as PublicProgram;
        setProgram(p);
        try {
          const saved = localStorage.getItem(`stampkit_card_${p.id}`);
          if (saved) setExistingToken(saved);
        } catch {
          // ignore storage errors
        }
      })
      .catch(() => setError("This loyalty program could not be found."))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!program) return;
    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          programId: program.id,
          customerName: name.trim(),
          customerPhone: phone.trim(),
          customerEmail: email.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Could not create your card.");
        return;
      }
      try {
        localStorage.setItem(`stampkit_card_${program.id}`, data.card.token);
      } catch {
        // ignore storage errors
      }
      router.push(`/card/${data.card.token}`);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-2 text-sm font-semibold text-ink-muted">
        <LoaderIcon corner="sharp" size={20} className="animate-spin text-brand" />
        Loading loyalty card...
      </div>
    );
  }

  if (!program) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-line bg-surface p-8 text-center">
        <h1 className="text-lg font-extrabold text-ink">Card Not Found</h1>
        <p className="mt-1 text-xs text-ink-muted">
          {error || "This QR code may be outdated."}
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex rounded-xl bg-ink px-4 py-2 text-xs font-bold text-white"
        >
          Go Home
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div className="text-center">
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          Join {program.businessName}
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Collect {program.stampsRequired} stamps to get{" "}
          <strong className="text-ink">{program.rewardTitle}</strong>.
        </p>
      </div>

      <LoyaltyCardFace design={program} side="front" filledStamps={0} />

      {existingToken && (
        <div className="rounded-2xl border-2 border-brand bg-surface p-4 flex items-center justify-between gap-3">
          <div className="text-xs font-semibold text-ink">
            Already have a card on this device?
          </div>
          <Link
            href={`/card/${existingToken}`}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-brand px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-dark"
          >
            Open My Card
            <ArrowRightIcon corner="sharp" size={14} />
          </Link>
        </div>
      )}

      <form
        onSubmit={handleJoin}
        className="rounded-3xl border border-line bg-surface p-6 shadow-sm space-y-4"
      >
        <h2 className="text-sm font-extrabold text-ink">
          Get your free card in 5 seconds
        </h2>

        {error && (
          <div className="rounded-xl border-2 border-ink bg-surface px-3 py-2 text-xs font-semibold text-ink">
            {error}
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-bold text-ink">
            Your Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Alex Morgan"
            maxLength={60}
            className="w-full rounded-xl border border-line bg-surface-muted/40 px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-ink">
            Phone Number (optional)
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Optional, helps recover your card"
            maxLength={30}
            className="w-full rounded-xl border border-line bg-surface-muted/40 px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-ink">
            Email (optional)
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Optional"
            maxLength={100}
            className="w-full rounded-xl border border-line bg-surface-muted/40 px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-extrabold text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
          style={{ backgroundColor: program.accentColor }}
        >
          {submitting ? (
            <LoaderIcon corner="sharp" size={16} className="animate-spin" />
          ) : (
            <ArrowRightIcon corner="sharp" size={16} />
          )}
          Create My Loyalty Card
        </button>

        <p className="text-center text-[11px] text-ink-muted">
          No app download or password required. Just bookmark your card page!
        </p>
      </form>
    </div>
  );
}
