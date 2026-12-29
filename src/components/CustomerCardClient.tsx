"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AtSignIcon,
  GiftIcon,
  GlobeIcon,
  LoaderIcon,
  MapPinIcon,
  PhoneIcon,
  RefreshIcon,
  ShareIcon,
} from "@uv-foundry/icons-react";
import { BrandMark } from "@/components/BrandMark";
import { InstallPassPrompt } from "@/components/InstallPassPrompt";
import { LoyaltyCardFace } from "@/components/LoyaltyCardPreview";
import { QrCodeImage } from "@/components/QrCodeImage";
import { CustomerCardSkeleton } from "@/components/Skeletons";
import {
  type CustomerCard,
  type PublicProgram,
  type StampEvent,
} from "@/lib/types";
import {
  formatRelativeTime,
  getAppBaseUrl,
  getProgramGoal,
  getProgramUnitNoun,
} from "@/lib/utils";

export function CustomerCardClient({ token }: { token: string }) {
  const [card, setCard] = useState<CustomerCard | null>(null);
  const [program, setProgram] = useState<PublicProgram | null>(null);
  const [events, setEvents] = useState<StampEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [claimName, setClaimName] = useState("");
  const [claimPhone, setClaimPhone] = useState("");
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimSuccess, setClaimSuccess] = useState(false);

  const loadCard = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true);
      try {
        const res = await fetch(`/api/cards/${encodeURIComponent(token)}`, {
          cache: "no-store",
        });
        if (!res.ok) {
          setError("This loyalty card could not be found.");
          return;
        }
        const data = await res.json();
        setCard(data.card);
        setProgram(data.program);
        setEvents(data.events || []);
      } catch {
        if (!silent) setError("Could not refresh card.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token]
  );

  useEffect(() => {
    let active = true;
    const fetchLatest = () => {
      fetch(`/api/cards/${encodeURIComponent(token)}`, {
        cache: "no-store",
      })
        .then((res) => {
          if (!res.ok) throw new Error("Not found");
          return res.json();
        })
        .then((data) => {
          if (!active) return;
          setCard(data.card);
          setProgram(data.program);
          setEvents(data.events || []);
          setError(null);
        })
        .catch(() => {
          if (!active) return;
          setError("This loyalty card could not be found.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };
    fetchLatest();
    // Auto-poll every 4s so stamps appear live right after staff scan the phone
    const id = setInterval(fetchLatest, 4000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [token]);

  if (loading) {
    return <CustomerCardSkeleton />;
  }

  if (!card || !program) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-line bg-surface p-8 text-center">
        <h1 className="text-lg font-extrabold text-ink">Card Not Found</h1>
        <p className="mt-1 text-xs text-ink-muted">
          {error || "Please double-check your card link."}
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

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimName.trim()) {
      setClaimError("Please enter your name to claim this card.");
      return;
    }
    setClaiming(true);
    setClaimError(null);
    try {
      const res = await fetch(
        `/api/cards/${encodeURIComponent(token)}/claim`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerName: claimName.trim(),
            customerPhone: claimPhone.trim(),
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setClaimError(data?.error || "Could not claim card.");
        return;
      }
      setCard(data.card);
      setClaimSuccess(true);
      if (data.event) setEvents((prev) => [data.event, ...prev]);
      try {
        localStorage.setItem(
          `stampkit_card_${data.program.id}`,
          data.card.token
        );
      } catch {
        // ignore storage errors
      }
    } catch {
      setClaimError("Network error while claiming card.");
    } finally {
      setClaiming(false);
    }
  };

  const programGoal = getProgramGoal(program);
  const rewardReady = card.stamps >= programGoal;
  const remaining = Math.max(0, programGoal - card.stamps);
  const scanUrl = `${getAppBaseUrl()}/card/${card.token}`;
  const isUnclaimed = card.isClaimed === false;
  const unitPlural = getProgramUnitNoun(program.programType, true);
  const unitSingle = getProgramUnitNoun(program.programType, false);

  return (
    <div className="mx-auto w-full max-w-md space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
            {isUnclaimed
              ? `Printed card · ${card.shortCode}`
              : `Digital Pass · ${card.customerName}`}
          </p>
          <h1 className="text-xl font-extrabold text-ink">
            {program.businessName}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => loadCard(false)}
          className="pressable inline-flex items-center gap-1 rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-bold text-ink hover:bg-surface-muted"
          title="Refresh stamps"
        >
          <RefreshIcon
            corner="sharp"
            size={14}
            className={refreshing ? "animate-spin" : ""}
          />
          Sync
        </button>
      </div>

      {/* Claim success message */}
      {claimSuccess && (
        <div
          role="status"
          aria-live="polite"
          className="animate-status-in rounded-xl border-2 border-brand bg-surface px-4 py-3 text-xs font-bold text-brand"
        >
          Card claimed! Bookmark this page to keep your stamps handy.
        </div>
      )}

      {/* Claim prompt for pre-printed batch cards */}
      {isUnclaimed && (
        <form
          onSubmit={handleClaim}
          className="rounded-2xl border-2 border-brand/30 bg-surface p-5 shadow-sm space-y-3"
        >
          <div>
            <h2 className="text-sm font-extrabold text-ink">
              Claim this printed card
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              {card.stamps > 0
                ? `Add your name to link all ${card.stamps} existing stamp${card.stamps === 1 ? "" : "s"} to your phone.`
                : "Add your name to register card " + card.shortCode + " on your phone."}
            </p>
          </div>
          {claimError && (
            <p className="text-xs font-semibold text-ink underline underline-offset-2">{claimError}</p>
          )}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label htmlFor="claim-name" className="sr-only">
                Your name
              </label>
              <input
                id="claim-name"
                type="text"
                required
                value={claimName}
                onChange={(e) => setClaimName(e.target.value)}
                placeholder="Your name *"
                maxLength={60}
                className="w-full rounded-xl border border-line bg-surface-muted/40 px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
              />
            </div>
            <div>
              <label htmlFor="claim-phone" className="sr-only">
                Phone (optional)
              </label>
              <input
                id="claim-phone"
                type="tel"
                value={claimPhone}
                onChange={(e) => setClaimPhone(e.target.value)}
                placeholder="Phone (optional)"
                maxLength={30}
                className="w-full rounded-xl border border-line bg-surface-muted/40 px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={claiming}
            className="pressable inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold text-white disabled:opacity-60"
            style={{ backgroundColor: program.accentColor }}
          >
            {claiming && <LoaderIcon corner="sharp" size={14} className="animate-spin" />}
            Claim my card
          </button>
        </form>
      )}

      {/* Reward Ready Celebration */}
      {rewardReady && (
        <div className="surface-card rounded-2xl border-2 border-brand bg-surface p-4 text-center">
          <div className="text-xs font-bold text-brand">
            Reward ready
          </div>
          <p className="mt-1 text-sm font-bold text-ink">
            Show this QR code at the counter for {program.rewardTitle}
          </p>
        </div>
      )}

      {/* Visual Card */}
      <LoyaltyCardFace
        design={program}
        side="front"
        filledStamps={card.stamps}
      />

      {/* PWA Add to Home Screen prompt */}
      <InstallPassPrompt businessName={program.businessName} />

      {/* Personal QR Code for Staff Scanning */}
      <div className="rounded-3xl border border-line bg-surface p-6 text-center shadow-sm">
        <p className="text-xs font-bold uppercase tracking-widest text-ink-muted">
          {rewardReady
            ? "Scan to Redeem Reward"
            : "Show to Staff to Collect Stamp"}
        </p>

        <div className="mx-auto my-4 inline-flex rounded-2xl border border-line bg-white p-3.5 shadow-xs">
          <QrCodeImage
            value={scanUrl}
            size={188}
            darkColor={program.primaryColor}
          />
        </div>

        <div className="flex items-center justify-center gap-2">
          <span className="text-xs font-semibold text-ink-muted">Code:</span>
          <span className="rounded-lg bg-surface-muted px-2.5 py-1 font-mono text-sm font-extrabold tracking-wider text-ink">
            {card.shortCode}
          </span>
        </div>

        <p className="mt-3 text-xs font-semibold text-ink-muted">
          {rewardReady ? (
            <span className="inline-flex items-center gap-1 text-brand">
              <GiftIcon corner="sharp" size={14} />
              {program.programType === "punch"
                ? "Pass complete — show staff to renew."
                : "Ready to redeem now!"}
            </span>
          ) : program.programType === "punch" ? (
            <span>
              <strong className="text-ink">{remaining}</strong>{" "}
              {remaining === 1 ? "session" : "sessions"} remaining on your pass.
            </span>
          ) : (
            <span>
              <strong className="text-ink">{remaining}</strong> more{" "}
              {remaining === 1 ? unitSingle : unitPlural} until{" "}
              <strong className="text-ink">{program.rewardTitle}</strong>
            </span>
          )}
        </p>

        {/* Promo badges */}
        {(program.doubleStampDay || program.expiryDate) && (
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            {program.doubleStampDay && (
              <span className="rounded-md border border-brand/30 bg-background px-2 py-0.5 text-xs font-bold text-brand">
                {new Date().toLocaleDateString("en-US", { weekday: "short" }) ===
                program.doubleStampDay
                  ? "Today is 2× stamp day!"
                  : `2× stamps every ${program.doubleStampDay}`}
              </span>
            )}
            {program.expiryDate && (
              <span className="rounded-md border border-line bg-background px-2 py-0.5 text-xs font-bold text-ink-muted">
                Valid until {program.expiryDate}
              </span>
            )}
          </div>
        )}

        {/* One-tap WhatsApp save + Referral + Google Review nudge */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 border-t border-line/70 pt-4">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(
              `My ${program.businessName} loyalty card (${card.shortCode}): ${scanUrl}`
            )}`}
            target="_blank"
            rel="noreferrer"
            className="pressable inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface-muted/60 px-3 py-2 text-xs font-bold text-ink hover:border-ink"
          >
            <ShareIcon corner="sharp" size={14} />
            Save to WhatsApp
          </a>

          {program.referralBonus && (
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Try ${program.businessName}! Mention my code ${card.shortCode} when you join and we both get +1 stamp: ${getAppBaseUrl()}/join/${program.slug}`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="pressable inline-flex items-center gap-1.5 rounded-xl border border-ink/25 bg-surface px-3 py-2 text-xs font-bold text-ink hover:border-ink"
            >
              Refer friend (+1)
            </a>
          )}

          {program.googleReviewUrl &&
            (rewardReady || card.rewardsRedeemed > 0) && (
              <a
                href={program.googleReviewUrl}
                target="_blank"
                rel="noreferrer"
                className="pressable inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-bold text-white hover:bg-ink"
              >
                Leave a Google review
              </a>
            )}
        </div>
      </div>

      {/* History */}
      {events.length > 0 && (
        <div className="rounded-3xl border border-line bg-surface p-5 shadow-xs">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink-muted">
            Stamp History
          </h2>
          <ul className="space-y-2.5">
            {events.slice(0, 8).map((ev) => (
              <li
                key={ev.id}
                className="flex items-center justify-between gap-2 text-xs border-b border-line/60 pb-2 last:border-0 last:pb-0"
              >
                <span className="font-medium text-ink truncate">
                  {ev.note || ev.type}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-xs font-bold ${
                      ev.type === "redeem"
                        ? "bg-brand text-white"
                        : ev.type === "stamp"
                          ? "bg-brand/10 text-brand"
                          : ev.type === "claim"
                            ? "bg-ink/10 text-ink"
                            : "bg-surface-muted text-ink-muted"
                    }`}
                  >
                    {ev.type === "redeem"
                      ? "REDEEM"
                      : ev.type === "stamp"
                        ? `+${ev.delta}`
                        : ev.type === "claim"
                          ? "CLAIM"
                          : "JOIN"}
                  </span>
                  <span className="text-xs text-ink-muted">
                    {formatRelativeTime(ev.createdAt)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Business Info & Terms */}
      <div className="rounded-3xl border border-line bg-surface p-5 text-xs text-ink-muted space-y-2 shadow-xs">
        <div className="font-bold text-ink">{program.businessName}</div>
        {program.address && (
          <div className="flex items-center gap-2">
            <MapPinIcon corner="sharp" size={14} className="shrink-0" />
            <span>{program.address}</span>
          </div>
        )}
        {program.phone && (
          <div className="flex items-center gap-2">
            <PhoneIcon corner="sharp" size={14} className="shrink-0" />
            <span>{program.phone}</span>
          </div>
        )}
        {program.website && (
          <div className="flex items-center gap-2">
            <GlobeIcon corner="sharp" size={14} className="shrink-0" />
            <span>{program.website}</span>
          </div>
        )}
        {program.instagram && (
          <div className="flex items-center gap-2">
            <AtSignIcon corner="sharp" size={14} className="shrink-0" />
            <span>{program.instagram}</span>
          </div>
        )}
        {program.terms && (
          <p className="pt-2 border-t border-line/60 text-xs leading-relaxed opacity-80">
            {program.terms}
          </p>
        )}
      </div>

      <div className="text-center pt-1">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink"
        >
          <BrandMark className="h-4 w-4" />
          Powered by StampKit
        </Link>
      </div>
    </div>
  );
}
