"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import QRCode from "qrcode";
import {
  ArrowLeftIcon,
  BadgeCheckIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  EditIcon,
  ExternalLinkIcon,
  FileTextIcon,
  GiftIcon,
  LoaderIcon,
  PrinterIcon,
  RotateCcwIcon,
  ScanIcon,
  SearchIcon,
} from "@uv-foundry/icons-react";
import { LoyaltyCardFlip } from "@/components/LoyaltyCardPreview";
import { NfcShareBox } from "@/components/NfcShareBox";
import { ProgramAnalytics } from "@/components/ProgramAnalytics";
import { QrCodeImage } from "@/components/QrCodeImage";
import { ProgramHubSkeleton } from "@/components/Skeletons";
import { downloadMembersCsv } from "@/lib/exportPrint";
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
  slugify,
} from "@/lib/utils";

interface ProgramDashboardClientProps {
  programId: string;
}

type MemberFilter = "all" | "ready" | "active" | "unclaimed";

export function ProgramDashboardClient({
  programId,
}: ProgramDashboardClientProps) {
  const [program, setProgram] = useState<PublicProgram | null>(null);
  const [cards, setCards] = useState<CustomerCard[]>([]);
  const [events, setEvents] = useState<StampEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [side, setSide] = useState<"front" | "back">("front");
  const [previewStamps, setPreviewStamps] = useState(3);
  const [search, setSearch] = useState("");
  const [memberFilter, setMemberFilter] = useState<MemberFilter>("all");
  const [copied, setCopied] = useState(false);
  const [busyCardId, setBusyCardId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/programs/${encodeURIComponent(programId)}`, {
      cache: "no-store",
    })
      .then((res) => {
        if (!res.ok) throw new Error("Not found");
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        setProgram(data.program);
        setCards(data.cards || []);
        setEvents(data.events || []);
        setPreviewStamps(Math.min(4, (data.program?.stampsRequired ?? 6) - 1));
      })
      .catch(() => {
        if (active) setError("Loyalty program not found.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [programId]);

  const joinUrl = program ? `${getAppBaseUrl()}/join/${program.slug}` : "";

  const copyJoinUrl = async () => {
    if (!joinUrl) return;
    await navigator.clipboard.writeText(joinUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const downloadJoinQrPng = async () => {
    if (!program || !joinUrl) return;
    const dataUrl = await QRCode.toDataURL(joinUrl, {
      width: 900,
      margin: 2,
      errorCorrectionLevel: "H",
      color: { dark: program.primaryColor, light: "#FFFFFF" },
    });
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${slugify(program.businessName)}-join-qr.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setNotice({ type: "ok", text: "Downloaded sign-up QR code PNG." });
  };

  const handleQuickStamp = async (card: CustomerCard, amount?: number) => {
    if (!program) return;
    const stepAmt =
      amount ??
      (program.programType === "points" ? program.pointsPerUnit || 10 : 1);
    const pGoal = getProgramGoal(program);
    const noun = getProgramUnitNoun(program.programType, stepAmt > 1);

    // Optimistic UI: update card, KPI totals, and feedback immediately before server replies
    const prevCards = cards;
    const optimisticStamps = Math.min(pGoal, card.stamps + stepAmt);
    const optimisticCard: CustomerCard = {
      ...card,
      stamps: optimisticStamps,
      lifetimeStamps: card.lifetimeStamps + stepAmt,
      updatedAt: new Date().toISOString(),
    };
    setCards((prev) =>
      prev.map((c) => (c.id === card.id ? optimisticCard : c))
    );
    setBusyCardId(card.id);
    setNotice(null);

    try {
      const res = await fetch(
        `/api/cards/${encodeURIComponent(card.token)}/stamp`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount: stepAmt }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        // Roll back on server rejection
        setCards(prevCards);
        setNotice({
          type: "error",
          text:
            data?.error ||
            "Could not update card. Open the scanner if PIN protected.",
        });
        return;
      }
      setCards((prev) =>
        prev.map((c) => (c.id === data.card.id ? data.card : c))
      );
      if (data.event) {
        setEvents((prev) => [data.event, ...prev]);
      }
      const unlocked = data.card.stamps >= pGoal;
      setNotice({
        type: "ok",
        text: unlocked
          ? `${data.card.customerName} reached ${pGoal} ${getProgramUnitNoun(program.programType, true)}. ${program.programType === "punch" ? "Pass ready to renew." : "Reward unlocked."}`
          : program.programType === "punch"
            ? `Checked in ${data.card.customerName} (${pGoal - data.card.stamps} left).`
            : `Added +${stepAmt} ${noun} for ${data.card.customerName} (${data.card.stamps}/${pGoal}).`,
      });
    } catch {
      setCards(prevCards);
      setNotice({ type: "error", text: "Network error while updating card." });
    } finally {
      setBusyCardId(null);
    }
  };

  const handleQuickRedeem = async (card: CustomerCard) => {
    if (!program) return;
    // Optimistic UI: reset balance immediately and increment redeemed count
    const prevCards = cards;
    setCards((prev) =>
      prev.map((c) =>
        c.id === card.id
          ? {
              ...c,
              stamps: 0,
              rewardsRedeemed: c.rewardsRedeemed + 1,
              updatedAt: new Date().toISOString(),
            }
          : c
      )
    );
    setBusyCardId(card.id);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/cards/${encodeURIComponent(card.token)}/redeem`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ note: `Redeemed: ${program.rewardTitle}` }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setCards(prevCards);
        setNotice({
          type: "error",
          text: data?.error || "Could not redeem reward.",
        });
        return;
      }
      setCards((prev) =>
        prev.map((c) => (c.id === data.card.id ? data.card : c))
      );
      if (data.event) {
        setEvents((prev) => [data.event, ...prev]);
      }
      setNotice({
        type: "ok",
        text: `Reward redeemed for ${data.card.customerName}. Card reset to 0/${getProgramGoal(program)}.`,
      });
    } catch {
      setCards(prevCards);
      setNotice({
        type: "error",
        text: "Network error while redeeming reward.",
      });
    } finally {
      setBusyCardId(null);
    }
  };

  const totals = useMemo(() => {
    const req = program ? getProgramGoal(program) : 1;
    const claimedOrStamped = cards.filter(
      (c) => c.isClaimed !== false || c.lifetimeStamps > 0
    );
    return {
      members: claimedOrStamped.length,
      unclaimed: cards.filter((c) => c.isClaimed === false).length,
      stamps: cards.reduce((s, c) => s + c.lifetimeStamps, 0),
      redeemed: cards.reduce((s, c) => s + c.rewardsRedeemed, 0),
      readyCount: cards.filter((c) => c.stamps >= req).length,
    };
  }, [cards, program]);

  const filteredCards = useMemo(() => {
    const req = program ? getProgramGoal(program) : 1;
    const q = search.trim().toLowerCase();
    return cards.filter((c) => {
      const isReady = c.stamps >= req;
      const isUnclaimed = c.isClaimed === false;
      const matchFilter =
        memberFilter === "all" ||
        (memberFilter === "ready" && isReady) ||
        (memberFilter === "active" && !isReady && !isUnclaimed) ||
        (memberFilter === "unclaimed" && isUnclaimed);
      const matchQuery =
        !q ||
        c.customerName.toLowerCase().includes(q) ||
        c.shortCode.toLowerCase().includes(q) ||
        c.customerPhone.toLowerCase().includes(q) ||
        c.customerEmail.toLowerCase().includes(q);
      return matchFilter && matchQuery;
    });
  }, [cards, search, memberFilter, program]);

  if (loading) {
    return <ProgramHubSkeleton />;
  }

  if (error || !program) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-10 text-center">
        <p className="text-base font-bold text-ink">
          {error || "Program not found"}
        </p>
        <Link
          href="/dashboard"
          className="pressable mt-4 inline-flex items-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-xs font-bold text-white"
        >
          <ArrowLeftIcon corner="sharp" size={14} />
          Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <Link
            href="/dashboard"
            className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-ink-muted hover:text-ink rounded"
          >
            <ArrowLeftIcon corner="sharp" size={14} />
            All programs
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-3xl font-extrabold tracking-[-0.025em] text-ink">
              {program.businessName}
            </h1>
            <span className="rounded-md bg-surface-muted px-2.5 py-1 text-xs font-medium text-ink-muted">
              {program.category}
            </span>
            {program.hasStaffPin && (
              <span className="rounded-md bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">
                PIN protected
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            {program.programType === "points" ? (
              <>
                <strong className="font-semibold text-ink">Points card</strong>{" "}
                — earn {program.pointsPerUnit || 10} pts per{" "}
                {program.unitLabel || "$1"},{" "}
                <strong className="font-semibold text-ink">
                  {program.rewardTitle}
                </strong>{" "}
                at {getProgramGoal(program)} pts
              </>
            ) : program.programType === "punch" ? (
              <>
                <strong className="font-semibold text-ink">Punch pass</strong> —{" "}
                {program.stampsRequired} prepaid sessions (
                {program.rewardTitle})
              </>
            ) : (
              <>
                Reward:{" "}
                <strong className="font-semibold text-ink">
                  {program.rewardTitle}
                </strong>{" "}
                after {program.stampsRequired} stamps
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/builder?edit=${program.id}`}
            className="pressable inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-4 py-2.5 text-xs font-bold text-ink hover:bg-surface-muted"
          >
            <EditIcon corner="sharp" size={14} />
            Edit design
          </Link>
          {program.cardMode === "print" ? (
            <Link
              href={`/dashboard/${program.id}/print`}
              className="pressable inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-dark"
            >
              <PrinterIcon corner="sharp" size={14} />
              Print cards (PDF)
            </Link>
          ) : (
            <>
              <Link
                href={`/dashboard/${program.id}/print`}
                className="pressable inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-4 py-2.5 text-xs font-bold text-ink hover:bg-surface-muted"
              >
                <PrinterIcon corner="sharp" size={14} />
                Counter poster
              </Link>
              <Link
                href={`/dashboard/${program.id}/scan`}
                className="pressable inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-dark"
              >
                <ScanIcon corner="sharp" size={14} />
                Open scanner
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Live status announcement */}
      {notice && (
        <div role="status" aria-live="polite" className="animate-status-in">
          <Banner
            status={notice.type === "error" ? "error" : "success"}
            title={notice.text}
            container="card"
            isDismissable
            onDismiss={() => setNotice(null)}
            dismissLabel="Dismiss notification"
          />
        </div>
      )}

      {/* Reconciled KPI Summary Strip */}
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 rounded-2xl border border-line bg-surface p-5">
        <div>
          <dt className="text-xs font-medium text-ink-muted">Members</dt>
          <dd className="mt-1 text-2xl sm:text-3xl font-extrabold text-ink tabular-nums">
            {totals.members}
          </dd>
          {totals.unclaimed > 0 && (
            <dd className="text-[11px] font-medium text-ink-muted">
              +{totals.unclaimed} printed unclaimed
            </dd>
          )}
        </div>
        <div>
          <dt className="text-xs font-medium text-ink-muted">Ready to redeem</dt>
          <dd className="mt-1 text-2xl sm:text-3xl font-extrabold text-success tabular-nums">
            {totals.readyCount}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-ink-muted">Stamps issued</dt>
          <dd className="mt-1 text-2xl sm:text-3xl font-extrabold text-ink tabular-nums">
            {totals.stamps}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-ink-muted">Rewards redeemed</dt>
          <dd className="mt-1 text-2xl sm:text-3xl font-extrabold text-ink tabular-nums">
            {totals.redeemed}
          </dd>
        </div>
      </dl>

      {/* Card Preview + Counter Sign-Up QR */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-line bg-paper-grid p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-ink">Active card design</h2>
              <p className="text-xs text-ink-muted">
                Click any slot to preview stamps
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSide((s) => (s === "front" ? "back" : "front"))}
              className="pressable inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface-muted"
            >
              <RotateCcwIcon corner="sharp" size={14} />
              {side === "front" ? "View QR back" : "View front"}
            </button>
          </div>
          <div className="mx-auto max-w-lg">
            <LoyaltyCardFlip
              design={program}
              side={side}
              filledStamps={previewStamps}
              qrValue={joinUrl}
              onStampClick={(idx) =>
                setPreviewStamps((prev) => (idx + 1 === prev ? idx : idx + 1))
              }
            />
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-line bg-surface p-6 flex flex-col items-center text-center justify-between">
          {program.cardMode === "print" ? (
            <div className="flex h-full w-full flex-col justify-between gap-5 py-2">
              <div className="space-y-2">
                <span className="inline-block border border-brand/30 bg-background px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-brand">
                  Printable cards mode
                </span>
                <h2 className="text-lg font-extrabold text-ink">
                  Ready to print &amp; hand-stamp
                </h2>
                <p className="text-xs leading-relaxed text-ink-muted">
                  This shop runs physical paper cards ({program.cardSize === "cr80" ? 'ATM / CR80 3.37" × 2.125"' : 'Visiting 3.5" × 2"'}). No phone scanning or QR codes needed at billing.
                </p>
              </div>
              <div className="space-y-2.5 w-full">
                <Link
                  href={`/dashboard/${program.id}/print`}
                  className="pressable inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 py-3 text-xs font-bold text-white hover:bg-ink"
                >
                  <PrinterIcon corner="sharp" size={15} />
                  Open Print Studio (8-up / 10-up PDF)
                </Link>
                <Link
                  href={`/builder?edit=${program.id}`}
                  className="block text-[11px] font-semibold text-ink-muted underline underline-offset-2 hover:text-ink"
                >
                  Want phone QR scanning instead? Switch mode in Card Studio
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div>
                <h2 className="text-lg font-extrabold text-ink">
                  Counter sign-up QR
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Customers scan this to open their own digital loyalty pass with no
                  app download.
                </p>
              </div>

              <div className="my-4 rounded-xl border border-line bg-white p-3">
                <QrCodeImage
                  value={joinUrl}
                  size={148}
                  darkColor={program.primaryColor}
                  alt={`Sign-up QR code for ${program.businessName}`}
                />
              </div>

              <div className="w-full space-y-2">
                <div className="flex items-center gap-2 rounded-lg border border-line bg-surface-muted px-3 py-2">
                  <span className="flex-1 truncate font-mono text-[11px] text-ink">
                    {joinUrl}
                  </span>
                  <button
                    type="button"
                    onClick={copyJoinUrl}
                    className="pressable inline-flex items-center gap-1 rounded-md bg-surface px-2 py-1 text-[11px] font-bold text-ink border border-line hover:bg-ink hover:text-white"
                  >
                    {copied ? (
                      <CheckIcon corner="sharp" size={12} className="text-brand" />
                    ) : (
                      <CopyIcon corner="sharp" size={12} />
                    )}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={downloadJoinQrPng}
                    className="pressable inline-flex items-center justify-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-bold text-ink hover:bg-surface-muted"
                  >
                    <DownloadIcon corner="sharp" size={14} />
                    Download PNG
                  </button>
                  <Link
                    href={`/join/${program.slug}`}
                    className="pressable inline-flex items-center justify-center gap-1.5 rounded-lg bg-ink px-3 py-2 text-xs font-bold text-white hover:bg-brand"
                  >
                    <ExternalLinkIcon corner="sharp" size={14} />
                    Join page
                  </Link>
                </div>
                <NfcShareBox
                  joinUrl={joinUrl}
                  businessName={program.businessName}
                  rewardTitle={program.rewardTitle}
                />
                <Link
                  href={`/builder?edit=${program.id}`}
                  className="block pt-1 text-[10.5px] font-medium text-ink-muted underline underline-offset-2 hover:text-ink"
                >
                  Prefer paper stamp cards? Switch mode in Card Studio
                </Link>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 14-Day Analytics & Retention */}
      <ProgramAnalytics program={program} cards={cards} events={events} />

      {/* Members + Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-2xl border border-line bg-surface p-6">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-base font-extrabold text-ink">Members</h2>
              <SegmentedControl
                label="Filter members"
                size="sm"
                value={memberFilter}
                onChange={(val) => setMemberFilter(val as MemberFilter)}
              >
                <SegmentedControlItem value="all" label="All" />
                <SegmentedControlItem value="ready" label="Ready" />
                <SegmentedControlItem value="active" label="In progress" />
                {totals.unclaimed > 0 && (
                  <SegmentedControlItem
                    value="unclaimed"
                    label={`Unclaimed (${totals.unclaimed})`}
                  />
                )}
              </SegmentedControl>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-56">
                <SearchIcon corner="sharp" size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
                <label htmlFor="member-search" className="sr-only">
                  Search members
                </label>
                <input
                  id="member-search"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name or code"
                  className="w-full rounded-lg border border-line bg-surface-muted/40 py-1.5 pl-8 pr-3 text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
              {cards.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    downloadMembersCsv(program, filteredCards);
                    setNotice({
                      type: "ok",
                      text: `Exported ${filteredCards.length} member${filteredCards.length === 1 ? "" : "s"} to CSV.`,
                    });
                  }}
                  className="pressable inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-bold text-ink hover:bg-surface-muted shrink-0"
                >
                  <FileTextIcon corner="sharp" size={14} />
                  Export CSV
                </button>
              )}
            </div>
          </div>

          <p className="mb-3 text-xs text-ink-muted" aria-live="polite">
            Showing {filteredCards.length} of {cards.length} members
          </p>

          {filteredCards.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line p-8 text-center text-xs text-ink-muted">
              No matching members.{" "}
              {cards.length === 0 ? (
                <Link
                  href={`/join/${program.slug}`}
                  className="font-bold text-brand underline"
                >
                  Issue the first card
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setMemberFilter("all");
                  }}
                  className="font-bold text-brand underline"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-line text-[11px] font-semibold text-ink-muted">
                    <th scope="col" className="pb-2.5 pr-3">
                      Customer
                    </th>
                    <th scope="col" className="pb-2.5 pr-3">
                      Code
                    </th>
                    <th scope="col" className="pb-2.5 pr-3">
                      Progress
                    </th>
                    <th scope="col" className="pb-2.5 pr-3">
                      Redeemed
                    </th>
                    <th scope="col" className="pb-2.5 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {filteredCards.map((card) => {
                    const goal = getProgramGoal(program);
                    const ready = card.stamps >= goal;
                    const busy = busyCardId === card.id;
                    const stepAmt =
                      program.programType === "points"
                        ? program.pointsPerUnit || 10
                        : 1;
                    return (
                      <tr key={card.id} className="hover:bg-surface-muted/40">
                        <td className="py-3 pr-3">
                          <div className="flex flex-wrap items-center gap-1.5 font-bold text-ink">
                            <span>{card.customerName}</span>
                            {card.source === "print" && (
                              <span className="rounded bg-surface-muted px-1.5 py-0.5 text-[9.5px] font-semibold text-ink-muted">
                                Print
                              </span>
                            )}
                            {card.isClaimed === false && (
                              <span className="rounded border border-ink/25 bg-surface px-1.5 py-0.5 text-[9.5px] font-bold text-ink">
                                Unclaimed
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-ink-muted">
                            {card.isClaimed === false
                              ? "Awaiting customer scan"
                              : card.customerPhone ||
                                card.customerEmail ||
                                "Digital member"}
                          </div>
                        </td>
                        <td className="py-3 pr-3 font-mono font-semibold text-ink">
                          {card.shortCode}
                        </td>
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-2">
                            <div
                              className="h-2 w-20 overflow-hidden rounded-full bg-surface-muted"
                              role="progressbar"
                              aria-valuenow={card.stamps}
                              aria-valuemin={0}
                              aria-valuemax={goal}
                              aria-label={`${card.customerName} progress`}
                            >
                              <div
                                className={`h-full rounded-full transition-[width] duration-200 ${
                                  ready ? "bg-success" : "bg-brand"
                                }`}
                                style={{
                                  width: `${Math.min(100, (card.stamps / goal) * 100)}%`,
                                }}
                              />
                            </div>
                            <span className="font-mono font-bold text-ink tabular-nums">
                              {program.programType === "punch"
                                ? `${Math.max(0, goal - card.stamps)} left`
                                : `${card.stamps}/${goal}`}
                            </span>
                            {ready && (
                              <Badge
                                label={
                                  program.programType === "punch"
                                    ? "Empty"
                                    : "Ready"
                                }
                                variant="success"
                              />
                            )}
                          </div>
                        </td>
                        <td className="py-3 pr-3 font-mono font-semibold text-ink-muted tabular-nums">
                          {card.rewardsRedeemed}
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/card/${card.token}`}
                              className="pressable rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-ink hover:bg-surface-muted"
                            >
                              Pass
                            </Link>

                            {program.hasStaffPin ? (
                              <Link
                                href={`/dashboard/${program.id}/scan?code=${encodeURIComponent(card.shortCode)}`}
                                className="pressable rounded-lg bg-ink px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-brand"
                              >
                                Scan
                              </Link>
                            ) : ready ? (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleQuickRedeem(card)}
                                className="pressable inline-flex items-center gap-1 rounded-lg bg-brand px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-ink disabled:opacity-60"
                              >
                                {busy ? (
                                  <LoaderIcon corner="sharp" size={12} className="animate-spin" />
                                ) : (
                                  <GiftIcon corner="sharp" size={12} />
                                )}
                                {program.programType === "punch" ? "Renew" : "Redeem"}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleQuickStamp(card, stepAmt)}
                                className="pressable inline-flex items-center gap-1 rounded-lg bg-brand px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-brand-dark disabled:opacity-60"
                              >
                                {busy ? (
                                  <LoaderIcon corner="sharp" size={12} className="animate-spin" />
                                ) : (
                                  <BadgeCheckIcon corner="sharp" size={12} />
                                )}
                                {program.programType === "points"
                                  ? `+${stepAmt}`
                                  : program.programType === "punch"
                                    ? "Use 1"
                                    : "+1"}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-line bg-surface p-6">
          <h2 className="mb-4 text-base font-extrabold text-ink">
            Recent activity
          </h2>
          {events.length === 0 ? (
            <p className="text-xs text-ink-muted">No scan activity yet.</p>
          ) : (
            <ul className="space-y-3">
              {events.slice(0, 10).map((ev) => (
                <li
                  key={ev.id}
                  className="flex items-start justify-between gap-2 border-b border-line/60 pb-3 last:border-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-ink truncate">
                      {ev.customerName}
                    </div>
                    <div className="text-[11px] text-ink-muted truncate">
                      {ev.note || ev.type}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`inline-block rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                        ev.type === "redeem"
                          ? "bg-success/12 text-success"
                          : ev.type === "stamp"
                            ? "bg-brand/10 text-brand"
                            : ev.type === "claim"
                              ? "bg-ink/10 text-ink"
                              : "bg-surface-muted text-ink-muted"
                      }`}
                    >
                      {ev.type === "redeem"
                        ? "Redeem"
                        : ev.type === "stamp"
                          ? `+${ev.delta}`
                          : ev.type === "claim"
                            ? "Claim"
                            : "Join"}
                    </span>
                    <div className="mt-0.5 text-[10px] text-ink-muted">
                      {formatRelativeTime(ev.createdAt)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
