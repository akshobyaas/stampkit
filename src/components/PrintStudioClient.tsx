"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Banner } from "@astryxdesign/core/Banner";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import {
  ArrowLeftIcon,
  DownloadIcon,
  FileTextIcon,
  GridIcon,
  ImageIcon,
  LoaderIcon,
  PrinterIcon,
  QrCodeIcon,
  ScissorsIcon,
  TrashIcon,
} from "@uv-foundry/icons-react";
import { LoyaltyCardFace } from "@/components/LoyaltyCardPreview";
import { QrCodeImage } from "@/components/QrCodeImage";
import { PrintStudioSkeleton } from "@/components/Skeletons";
import {
  downloadBatchCardSheetPdf,
  downloadBatchCodesCsv,
  downloadCardSheetPdf,
  downloadCounterPosterPdf,
  downloadSingleCardPdf,
  downloadSingleCardPng,
} from "@/lib/exportPrint";
import {
  type CardSizeId,
  type CustomerCard,
  type PrintBatchSummary,
  type PublicProgram,
} from "@/lib/types";
import {
  formatRelativeTime,
  getAppBaseUrl,
  getCardSizeSpec,
  getStampGridDimensions,
} from "@/lib/utils";

export function PrintStudioClient({ programId }: { programId: string }) {
  const [program, setProgram] = useState<PublicProgram | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Sheet options
  const [sheetMode, setSheetMode] = useState<"standard" | "batch">("batch");
  const [paperSize, setPaperSize] = useState<"letter" | "a4">("a4");
  const [cardSize, setCardSize] = useState<CardSizeId>("business");
  const [sheetCount, setSheetCount] = useState<number>(1);
  const [batchLabel, setBatchLabel] = useState<string>("");
  const [includeBacks, setIncludeBacks] = useState(true);
  const [showCutMarks, setShowCutMarks] = useState(true);
  const [batches, setBatches] = useState<PrintBatchSummary[]>([]);

  // Poster options
  const [posterFormat, setPosterFormat] = useState<"a4" | "a5" | "tent">("a4");

  // Active download state
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`/api/programs/${encodeURIComponent(programId)}`, {
        cache: "no-store",
      }).then((res) => {
        if (!res.ok) throw new Error("Not found");
        return res.json();
      }),
      fetch(`/api/programs/${encodeURIComponent(programId)}/batches`, {
        cache: "no-store",
      })
        .then((res) => (res.ok ? res.json() : { batches: [] }))
        .catch(() => ({ batches: [] })),
    ])
      .then(([progData, batchData]) => {
        if (!active) return;
        setProgram(progData.program);
        if (progData.program?.cardSize === "cr80") setCardSize("cr80");
        if (progData.program?.cardMode === "print") setSheetMode("standard");
        setBatches(batchData.batches || []);
      })
      .catch(() => {
        if (active) setError("Could not load loyalty program.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [programId]);

  const joinUrl = program ? `${getAppBaseUrl()}/join/${program.slug}` : "";

  const runExport = async (key: string, fn: () => Promise<void>, doneText: string) => {
    setBusyKey(key);
    setStatusMsg(null);
    setError(null);
    try {
      await fn();
      setStatusMsg(doneText);
    } catch {
      setError("Export failed. Please try again.");
    } finally {
      setBusyKey(null);
    }
  };

  if (loading) {
    return <PrintStudioSkeleton />;
  }

  if (!program) {
    return (
      <div className="rounded-3xl border border-line bg-surface p-10 text-center">
        <p className="font-bold text-ink">{error || "Program not found"}</p>
        <Link
          href="/dashboard"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-bold text-white"
        >
          <ArrowLeftIcon corner="sharp" size={14} />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const sizeSpec = getCardSizeSpec(cardSize);
  const sheetRows =
    paperSize === "letter" ? sizeSpec.letterRows : sizeSpec.a4Rows;
  const cardsPerSheet = 2 * sheetRows;
  const totalBatchCards = cardsPerSheet * sheetCount;
  const { cols: miniCols } = getStampGridDimensions(program.stampsRequired);
  const samplePrefix = (
    program.businessName.replace(/[^a-zA-Z]/g, "").toUpperCase().slice(0, 3) ||
    "CRD"
  ).padEnd(3, "X");

  const handleGenerateBatch = async () => {
    setBusyKey("batch-create");
    setStatusMsg(null);
    setError(null);
    try {
      const res = await fetch(
        `/api/programs/${encodeURIComponent(program.id)}/batches`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            label: batchLabel.trim() || undefined,
            count: totalBatchCards,
            paperSize,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Could not generate batch.");
        return;
      }
      const createdBatch = data.batch as PrintBatchSummary;
      const createdCards = data.cards as CustomerCard[];
      setBatches((prev) => [createdBatch, ...prev]);
      setBatchLabel("");

      await downloadBatchCardSheetPdf(program, createdCards, {
        paperSize,
        cardSize,
        includeBacks,
        showCutMarks,
        batchLabel: createdBatch.label,
      });
      setStatusMsg(
        `Created "${createdBatch.label}" with ${createdCards.length} unique QR cards and downloaded the duplex PDF.`
      );
    } catch {
      setError("Failed to generate unique-QR batch PDF.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleRedownloadBatch = async (
    batch: PrintBatchSummary,
    format: "pdf" | "csv"
  ) => {
    setBusyKey(`${batch.id}-${format}`);
    setStatusMsg(null);
    setError(null);
    try {
      const res = await fetch(
        `/api/programs/${encodeURIComponent(program.id)}/batches/${encodeURIComponent(batch.id)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Could not load batch cards.");
        return;
      }
      if (format === "csv") {
        downloadBatchCodesCsv(program, data.cards, batch.label);
        setStatusMsg(`Downloaded CSV codes for "${batch.label}".`);
      } else {
        await downloadBatchCardSheetPdf(program, data.cards, {
          paperSize: batch.paperSize,
          cardSize,
          includeBacks,
          showCutMarks,
          batchLabel: batch.label,
        });
        setStatusMsg(`Re-downloaded "${batch.label}" PDF (${data.cards.length} cards).`);
      }
    } catch {
      setError("Failed to export batch.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteUnclaimed = async (batch: PrintBatchSummary) => {
    if (
      !confirm(
        `Remove unused unclaimed cards from "${batch.label}"? Claimed or stamped customer cards will be kept.`
      )
    ) {
      return;
    }
    setBusyKey(`${batch.id}-del`);
    setError(null);
    try {
      const res = await fetch(
        `/api/programs/${encodeURIComponent(program.id)}/batches/${encodeURIComponent(batch.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Could not clean up batch.");
        return;
      }
      const listRes = await fetch(
        `/api/programs/${encodeURIComponent(program.id)}/batches`,
        { cache: "no-store" }
      );
      if (listRes.ok) {
        const listData = await listRes.json();
        setBatches(listData.batches || []);
      }
      setStatusMsg(
        `Removed ${data.deletedCount} unused card${data.deletedCount === 1 ? "" : "s"} (${data.keptClaimedCount} active kept).`
      );
    } catch {
      setError("Failed to remove unclaimed cards.");
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href={`/dashboard/${program.id}`}
            className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-ink-muted hover:text-ink"
          >
            <ArrowLeftIcon corner="sharp" size={14} />
            Back to {program.businessName}
          </Link>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">
            Print Studio
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Export print-ready sheets with cut marks, counter QR posters, and
            300 DPI single cards straight from your browser.
          </p>
        </div>

        <Link
          href={`/builder?edit=${program.id}`}
          className="rounded-xl border border-line bg-surface px-4 py-2 text-xs font-bold text-ink hover:bg-surface-muted transition-colors"
        >
          Edit Card Design
        </Link>
      </div>

      {statusMsg && (
        <div role="status" aria-live="polite" className="animate-status-in">
          <Banner
            status="success"
            title={statusMsg}
            container="card"
            isDismissable
            onDismiss={() => setStatusMsg(null)}
            dismissLabel="Dismiss notification"
          />
        </div>
      )}
      {error && (
        <Banner status="error" title={error} container="card" />
      )}

      {program.cardMode !== "print" && (
        <div className="rounded-2xl border border-line bg-surface px-5 py-3.5 text-xs text-ink-muted flex flex-wrap items-center justify-between gap-2">
          <span>
            This program is set to <strong className="text-ink">Digital QR / NFC</strong> mode — most shops only need the <strong className="text-ink">Counter QR Poster</strong> below.
          </span>
          <a
            href="#counter-poster"
            className="font-bold text-brand underline underline-offset-2 hover:text-ink"
          >
            Jump to poster
          </a>
        </div>
      )}

      {/* 1. Business-Card Sheet PDF */}
      <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8 shadow-xs">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-md bg-brand/10 px-2.5 py-1 text-xs font-semibold text-brand">
              <GridIcon corner="sharp" size={14} />
              Print-and-cut sheet
            </div>
            <h2 className="text-2xl font-extrabold text-ink">
              Business-Card Sheet PDF
            </h2>
            {/* Mode Switcher */}
            <SegmentedControl
              label="Sheet QR mode"
              value={sheetMode}
              layout="fill"
              onChange={(val) => setSheetMode(val as "standard" | "batch")}
            >
              <SegmentedControlItem value="batch" label="Unique-QR batch" />
              <SegmentedControlItem value="standard" label="Same QR on all" />
            </SegmentedControl>

            <p className="text-sm leading-relaxed text-ink-muted">
              {sheetMode === "batch" ? (
                <>
                  Every printed card gets its own unique serial code (like{" "}
                  <span className="font-mono font-semibold text-ink">
                    {samplePrefix}-4K9A
                  </span>
                  ) and personal QR code. Staff can stamp paper cards right away
                  and customers can scan to claim them online.
                </>
              ) : (
                <>
                  Prints identical <strong>3.5&quot; × 2&quot;</strong> cards
                  with your shop&apos;s sign-up QR code on every back. Back
                  sides are mirrored for long-edge duplex printing.
                </>
              )}
            </p>

            {/* Controls */}
            <div className="space-y-3 pt-1">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-ink">
                  Card Size
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ["business", 'Visiting (3.5" × 2")'],
                      ["cr80", 'ATM / CR80 (3.37" × 2.125")'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setCardSize(val)}
                      className={`pressable rounded-xl border px-2.5 py-2 text-[11px] font-bold ${
                        cardSize === val
                          ? "border-brand bg-brand/5 text-brand"
                          : "border-line text-ink-muted hover:text-ink"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p className="mt-1 text-[10.5px] text-ink-muted">
                  {sizeSpec.label}: {sizeSpec.mmLabel} ({sizeSpec.widthPx} ×{" "}
                  {sizeSpec.heightPx} px at 300 DPI)
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-ink">
                  Paper Size
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ["a4", `A4 (${2 * sizeSpec.a4Rows} cards/sheet)`],
                      ["letter", `US Letter (${2 * sizeSpec.letterRows} cards)`],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setPaperSize(val)}
                      className={`pressable rounded-xl border px-3 py-2 text-xs font-bold ${
                        paperSize === val
                          ? "border-brand bg-brand/5 text-brand"
                          : "border-line text-ink-muted hover:text-ink"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {sheetMode === "batch" && (
                <>
                  <div>
                    <label
                      htmlFor="batch-label"
                      className="mb-1.5 block text-xs font-bold text-ink"
                    >
                      Batch Label (optional)
                    </label>
                    <input
                      id="batch-label"
                      type="text"
                      value={batchLabel}
                      onChange={(e) => setBatchLabel(e.target.value)}
                      placeholder="e.g., Counter stack #1"
                      maxLength={60}
                      className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-ink">
                      Sheets to Generate
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setSheetCount(n)}
                          className={`pressable rounded-xl border px-2 py-2 text-xs font-bold ${
                            sheetCount === n
                              ? "border-brand bg-brand/5 text-brand"
                              : "border-line text-ink-muted hover:text-ink"
                          }`}
                        >
                          {n} ({n * cardsPerSheet})
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <label className="flex items-center justify-between rounded-xl border border-line bg-surface-muted/50 px-3.5 py-2.5 text-xs font-semibold text-ink cursor-pointer">
                <span>
                  {sheetMode === "batch"
                    ? "Include mirrored unique QR backs"
                    : "Include mirrored back page (with QR)"}
                </span>
                <input
                  type="checkbox"
                  checked={includeBacks}
                  onChange={(e) => setIncludeBacks(e.target.checked)}
                  className="h-4 w-4 accent-brand"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-line bg-surface-muted/50 px-3.5 py-2.5 text-xs font-semibold text-ink cursor-pointer">
                <span className="inline-flex items-center gap-1.5">
                  <ScissorsIcon corner="sharp" size={14} className="text-ink-muted" />
                  Show hairline crop / cut marks
                </span>
                <input
                  type="checkbox"
                  checked={showCutMarks}
                  onChange={(e) => setShowCutMarks(e.target.checked)}
                  className="h-4 w-4 accent-brand"
                />
              </label>
            </div>

            {sheetMode === "batch" ? (
              <button
                type="button"
                disabled={busyKey !== null}
                onClick={handleGenerateBatch}
                className="pressable inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60"
              >
                {busyKey === "batch-create" ? (
                  <LoaderIcon corner="sharp" size={16} className="animate-spin" />
                ) : (
                  <QrCodeIcon corner="sharp" size={16} />
                )}
                Generate {totalBatchCards} Unique Cards (PDF)
              </button>
            ) : (
              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() =>
                  runExport(
                    "sheet",
                    () =>
                      downloadCardSheetPdf(program, joinUrl, {
                        paperSize,
                        cardSize,
                        includeBacks,
                        showCutMarks,
                      }),
                    `Downloaded ${paperSize.toUpperCase()} ${cardsPerSheet}-up card sheet PDF.`
                  )
                }
                className="pressable inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60"
              >
                {busyKey === "sheet" ? (
                  <LoaderIcon corner="sharp" size={16} className="animate-spin" />
                ) : (
                  <DownloadIcon corner="sharp" size={16} />
                )}
                Download {paperSize.toUpperCase()} Sheet PDF ({cardsPerSheet}-up)
              </button>
            )}
          </div>

          {/* Visual sheet preview (exact 8-up A4 / 10-up Letter layout) */}
          <div className="lg:col-span-7 rounded-2xl border border-line bg-paper-grid p-6 flex justify-center">
            <div className="w-full max-w-sm rounded-md border border-line bg-white p-4 shadow-md">
              <div className="mb-2 flex items-center justify-between font-mono text-[9px] text-ink-muted">
                <span>{paperSize.toUpperCase()} FRONT SHEET</span>
                <span>{cardsPerSheet}-UP · 100% SCALE</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {Array.from({ length: cardsPerSheet }).map((_, i) => (
                  <div
                    key={i}
                    className={`relative rounded-[3px] px-1.5 py-2 flex flex-col justify-between ${sizeSpec.aspectClass} ${
                      showCutMarks ? "border border-dashed border-ink/35" : "border border-transparent"
                    }`}
                    style={{
                      backgroundColor: program.backgroundColor,
                      color: program.textColor,
                    }}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="text-[7px] font-extrabold truncate"
                        style={{ color: program.primaryColor }}
                      >
                        {program.businessName}
                      </span>
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: program.accentColor }}
                      />
                    </div>
                    <div
                      className="grid gap-1 my-auto px-1"
                      style={{
                        gridTemplateColumns: `repeat(${miniCols}, minmax(0, 1fr))`,
                      }}
                    >
                      {Array.from({ length: Math.min(12, program.stampsRequired) }).map((__, sIdx) => (
                        <span
                          key={sIdx}
                          className="h-1.5 w-1.5 rounded-full border mx-auto"
                          style={{ borderColor: program.primaryColor, opacity: 0.45 }}
                        />
                      ))}
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[5.5px] font-semibold truncate opacity-75">
                        {program.rewardTitle}
                      </span>
                      {sheetMode === "batch" && (
                        <span className="font-mono text-[5px] font-bold opacity-80 shrink-0">
                          {samplePrefix}-{String(i + 1).padStart(2, "0")}X{String((i * 3) % 9)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-2.5 text-center font-mono text-[9px] text-ink-muted">
                Exact {cardsPerSheet}-up grid (2 × {sheetRows}) · {sizeSpec.shortLabel}
                {sheetMode === "batch" && sheetCount > 1
                  ? ` × ${sheetCount} sheets = ${totalBatchCards} unique cards`
                  : ""}
                {includeBacks ? " + mirrored duplex back" : ""}
              </p>
            </div>
          </div>
        </div>

        {/* Saved Unique-QR Print Batches */}
        {batches.length > 0 && (
          <div className="mt-8 border-t border-line pt-6">
            <h3 className="mb-3 text-sm font-extrabold text-ink">
              Saved unique-QR print batches ({batches.length})
            </h3>
            <div className="space-y-2.5">
              {batches.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-col gap-3 rounded-xl border border-line bg-surface-muted/40 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-ink truncate">
                        {b.label}
                      </span>
                      <span className="rounded-md bg-surface px-2 py-0.5 font-mono text-[10.5px] font-semibold text-ink-muted border border-line">
                        {b.paperSize.toUpperCase()} · {b.count} cards
                      </span>
                      <span className="text-[11px] text-ink-muted">
                        {formatRelativeTime(b.createdAt)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 text-[11px] text-ink-muted">
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-line">
                        <div
                          className="h-full rounded-full bg-success"
                          style={{
                            width: `${b.count > 0 ? Math.min(100, (b.claimedCount / b.count) * 100) : 0}%`,
                          }}
                        />
                      </div>
                      <span>
                        <strong className="text-ink">{b.claimedCount}</strong>/{b.count} claimed
                        {b.stampedCount > 0 ? `, ${b.stampedCount} stamped` : ""}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() => handleRedownloadBatch(b, "pdf")}
                      className="pressable inline-flex items-center gap-1 rounded-lg bg-ink px-3 py-1.5 text-[11px] font-bold text-white hover:bg-brand disabled:opacity-60"
                    >
                      {busyKey === `${b.id}-pdf` ? (
                        <LoaderIcon corner="sharp" size={12} className="animate-spin" />
                      ) : (
                        <DownloadIcon corner="sharp" size={12} />
                      )}
                      PDF
                    </button>
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() => handleRedownloadBatch(b, "csv")}
                      className="pressable inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-[11px] font-bold text-ink hover:bg-surface-muted disabled:opacity-60"
                    >
                      <FileTextIcon corner="sharp" size={12} />
                      CSV
                    </button>
                    {b.unclaimedCount > 0 && (
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() => handleDeleteUnclaimed(b)}
                        aria-label={`Remove unclaimed cards from ${b.label}`}
                        className="pressable inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-ink-muted hover:border-ink hover:bg-ink hover:text-white"
                      >
                        <TrashIcon corner="sharp" size={12} />
                        Clean
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 2. Counter QR Poster / Table Tent */}
      <section
        id="counter-poster"
        className="scroll-mt-24 rounded-3xl border border-line bg-surface p-6 sm:p-8 shadow-xs"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-md bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">
              <QrCodeIcon corner="sharp" size={14} />
              Counter sign-up display
            </div>
            <h2 className="text-2xl font-extrabold text-ink">
              Counter QR Poster / Table Tent
            </h2>
            <p className="text-sm leading-relaxed text-ink-muted">
              Display next to your register so customers scan and launch their
              digital loyalty pass directly on their phone — bridging in-store
              traffic straight to online QR stamping.
            </p>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-ink">
                Display Format
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ["a4", "A4 Poster"],
                    ["a5", "A5 Standee"],
                    ["tent", "Table Tent"],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setPosterFormat(val)}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                      posterFormat === val
                        ? "border-2 border-brand bg-brand text-white"
                        : "border-line text-ink-muted hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-ink-muted">
                {posterFormat === "tent"
                  ? "Prints two panels on A4 with a dashed center fold line for free-standing table tents."
                  : `High-resolution ${posterFormat.toUpperCase()} poster linking directly to /join/${program.slug}.`}
              </p>
            </div>

            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() =>
                runExport(
                  "poster",
                  () =>
                    downloadCounterPosterPdf(program, joinUrl, {
                      format: posterFormat,
                    }),
                  `Downloaded ${posterFormat.toUpperCase()} counter QR PDF.`
                )
              }
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-brand disabled:opacity-60 transition-colors"
            >
              {busyKey === "poster" ? (
                <LoaderIcon corner="sharp" size={16} className="animate-spin" />
              ) : (
                <PrinterIcon corner="sharp" size={16} />
              )}
              Download {posterFormat === "tent" ? "Table Tent" : `${posterFormat.toUpperCase()} Poster`} PDF
            </button>
          </div>

          {/* Live Poster Preview */}
          <div className="lg:col-span-7 rounded-2xl border border-line bg-paper-grid p-6 flex justify-center">
            <div
              className="w-full max-w-xs overflow-hidden rounded-xl border border-line shadow-lg text-center flex flex-col items-center"
              style={{ backgroundColor: program.backgroundColor }}
            >
              <div
                className="w-full h-3"
                style={{ backgroundColor: program.primaryColor }}
              />
              <div
                className="w-full h-1.5"
                style={{ backgroundColor: program.accentColor }}
              />
              <div className="p-6 flex flex-col items-center">
                <div
                  className="text-xs font-extrabold uppercase tracking-widest"
                  style={{ color: program.primaryColor }}
                >
                  {program.businessName}
                </div>
                <div className="mt-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-ink-muted">
                  Loyalty Rewards Club
                </div>
                <div
                  className="mt-3 text-xl font-extrabold leading-tight"
                  style={{ color: program.accentColor }}
                >
                  {program.rewardTitle}
                </div>
                <div
                  className="mt-1 text-[11px]"
                  style={{ color: program.primaryColor }}
                >
                  Collect {program.stampsRequired} stamps to unlock
                </div>

                <div
                  className="my-4 rounded-xl border-2 bg-white p-2.5 shadow-sm"
                  style={{ borderColor: program.primaryColor }}
                >
                  <QrCodeImage
                    value={joinUrl}
                    size={112}
                    darkColor={program.primaryColor}
                  />
                </div>

                <div
                  className="rounded-full px-4 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-white"
                  style={{ backgroundColor: program.accentColor }}
                >
                  Scan to join free
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Single Card PNG / PDF Export */}
      <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8 shadow-xs">
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 rounded-md bg-surface-muted px-2.5 py-1 text-xs font-semibold text-ink">
            <ImageIcon corner="sharp" size={14} />
            Print-shop single card
          </div>
          <h2 className="mt-2 text-2xl font-extrabold text-ink">
            Single Card PNG &amp; PDF ({sizeSpec.shortLabel})
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Individual 300 DPI files ({sizeSpec.widthPx} × {sizeSpec.heightPx}{" "}
            px · {sizeSpec.mmLabel}) ready to upload to Vistaprint, Moo, Canva,
            or any local print shop.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 mb-6">
          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-muted">
              Front Face
            </div>
            <LoyaltyCardFace
              design={{ ...program, cardSize }}
              side="front"
              filledStamps={0}
            />
          </div>
          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-muted">
              Back Face (with Join QR)
            </div>
            <LoyaltyCardFace
              design={{ ...program, cardSize }}
              side="back"
              qrValue={joinUrl}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            type="button"
            disabled={busyKey !== null}
            onClick={() =>
              runExport(
                "png-front",
                () => downloadSingleCardPng(program, "front", joinUrl, cardSize),
                `Downloaded Front PNG (${sizeSpec.widthPx} × ${sizeSpec.heightPx} px).`
              )
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface-muted px-4 py-3 text-xs font-bold text-ink hover:bg-line/70 disabled:opacity-60 transition-colors"
          >
            {busyKey === "png-front" ? (
              <LoaderIcon corner="sharp" size={16} className="animate-spin" />
            ) : (
              <ImageIcon corner="sharp" size={16} />
            )}
            Front PNG (300 DPI)
          </button>

          <button
            type="button"
            disabled={busyKey !== null}
            onClick={() =>
              runExport(
                "png-back",
                () => downloadSingleCardPng(program, "back", joinUrl, cardSize),
                `Downloaded Back PNG (${sizeSpec.widthPx} × ${sizeSpec.heightPx} px).`
              )
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface-muted px-4 py-3 text-xs font-bold text-ink hover:bg-line/70 disabled:opacity-60 transition-colors"
          >
            {busyKey === "png-back" ? (
              <LoaderIcon corner="sharp" size={16} className="animate-spin" />
            ) : (
              <ImageIcon corner="sharp" size={16} />
            )}
            Back PNG (300 DPI)
          </button>

          <button
            type="button"
            disabled={busyKey !== null}
            onClick={() =>
              runExport(
                "single-pdf",
                () => downloadSingleCardPdf(program, joinUrl, cardSize),
                `Downloaded 2-page ${sizeSpec.shortLabel} Print-Shop PDF.`
              )
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-4 py-3 text-xs font-bold text-white hover:bg-brand disabled:opacity-60 transition-colors"
          >
            {busyKey === "single-pdf" ? (
              <LoaderIcon corner="sharp" size={16} className="animate-spin" />
            ) : (
              <FileTextIcon corner="sharp" size={16} />
            )}
            Front + Back PDF
          </button>
        </div>
      </section>
    </div>
  );
}
