"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import jsQR from "jsqr";
import {
  ArrowLeftIcon,
  BadgeCheckIcon,
  CameraIcon,
  CheckCircleIcon,
  CloseIcon,
  ExternalLinkIcon,
  GiftIcon,
  KeyIcon,
  LoaderIcon,
  SearchIcon,
  VideoOffIcon,
} from "@uv-foundry/icons-react";
import { LoyaltyCardFace } from "@/components/LoyaltyCardPreview";
import { type CustomerCard, type PublicProgram } from "@/lib/types";
import {
  extractCardTokenFromScan,
  getProgramGoal,
  getProgramUnitNoun,
} from "@/lib/utils";

export function StaffScannerClient({ programId }: { programId: string }) {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code") || "";

  const [program, setProgram] = useState<PublicProgram | null>(null);
  const [members, setMembers] = useState<CustomerCard[]>([]);
  const [memberFilter, setMemberFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // PIN gate
  const [pinInput, setPinInput] = useState("");
  const [verifiedPin, setVerifiedPin] = useState<string | undefined>(undefined);
  const [pinUnlocked, setPinUnlocked] = useState(true);
  const [pinError, setPinError] = useState<string | null>(null);
  const [verifyingPin, setVerifyingPin] = useState(false);

  // Camera scanner
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Lookup & active card
  const [manualCode, setManualCode] = useState(initialCode);
  const [activeCard, setActiveCard] = useState<CustomerCard | null>(null);
  const [lookingUp, setLookingUp] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [stampAmount, setStampAmount] = useState(1);
  const [note, setNote] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "redeem";
    text: string;
  } | null>(null);

  const autoLookedUpRef = useRef(false);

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
        setMembers(data.cards || []);
        if (data.program.hasStaffPin && !verifiedPin) {
          setPinUnlocked(false);
        }
      })
      .catch(() => {
        if (active) setError("Failed to load scanner.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [programId, verifiedPin]);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const lookupCard = useCallback(
    async (raw: string) => {
      const token = extractCardTokenFromScan(raw);
      if (!token) return;
      setLookingUp(true);
      setFeedback(null);
      try {
        const res = await fetch(
          `/api/cards/${encodeURIComponent(token)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!res.ok) {
          setFeedback({
            type: "error",
            text: data?.error || `No card found for "${token}".`,
          });
          return;
        }
        if (program && data.card.programId !== program.id) {
          setFeedback({
            type: "error",
            text: "This card belongs to a different loyalty program.",
          });
          return;
        }
        setActiveCard(data.card);
        setManualCode(data.card.shortCode);
        setNote("");
        setStampAmount(
          program?.programType === "points"
            ? program.pointsPerUnit || 10
            : 1
        );
        stopCamera();
      } catch {
        setFeedback({ type: "error", text: "Network error looking up card." });
      } finally {
        setLookingUp(false);
      }
    },
    [program, stopCamera]
  );

  // Auto-lookup if ?code=... passed in URL
  useEffect(() => {
    if (
      !autoLookedUpRef.current &&
      initialCode &&
      program &&
      pinUnlocked &&
      !activeCard
    ) {
      autoLookedUpRef.current = true;
      const token = extractCardTokenFromScan(initialCode);
      if (!token) return;
      fetch(`/api/cards/${encodeURIComponent(token)}`, { cache: "no-store" })
        .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
        .then(({ ok, data }) => {
          if (!ok) {
            setFeedback({
              type: "error",
              text: data?.error || `No card found for "${token}".`,
            });
            return;
          }
          if (data.card.programId !== program.id) {
            setFeedback({
              type: "error",
              text: "This card belongs to a different loyalty program.",
            });
            return;
          }
          setActiveCard(data.card);
          setManualCode(data.card.shortCode);
        })
        .catch(() => {});
    }
  }, [initialCode, program, pinUnlocked, activeCard]);

  const startCamera = async () => {
    setCameraError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCameraError(
        "Camera access is not available in this browser. Enter the short code manually below."
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
      });
      streamRef.current = stream;
      setCameraActive(true);

      requestAnimationFrame(() => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        video.setAttribute("playsinline", "true");
        video.play().catch(() => {});

        const tick = () => {
          if (!videoRef.current || !canvasRef.current || !streamRef.current) {
            return;
          }
          const v = videoRef.current;
          if (v.readyState === v.HAVE_ENOUGH_DATA) {
            const canvas = canvasRef.current;
            canvas.width = v.videoWidth;
            canvas.height = v.videoHeight;
            const ctx = canvas.getContext("2d", { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
              const imageData = ctx.getImageData(
                0,
                0,
                canvas.width,
                canvas.height
              );
              const code = jsQR(
                imageData.data,
                imageData.width,
                imageData.height,
                { inversionAttempts: "dontInvert" }
              );
              if (code?.data) {
                lookupCard(code.data);
                return;
              }
            }
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      });
    } catch {
      setCameraError(
        "Could not open camera. Please allow camera permissions or type the customer's code below."
      );
      stopCamera();
    }
  };

  const handleUnlockPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!program) return;
    setPinError(null);
    setVerifyingPin(true);
    try {
      const res = await fetch(
        `/api/programs/${encodeURIComponent(program.id)}/verify-pin`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin: pinInput }),
        }
      );
      if (!res.ok) {
        setPinError("Incorrect 4-digit PIN.");
        return;
      }
      setVerifiedPin(pinInput);
      setPinUnlocked(true);
    } catch {
      setPinError("Failed to verify PIN.");
    } finally {
      setVerifyingPin(false);
    }
  };

  const handleStamp = async () => {
    if (!activeCard) return;
    setActionBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/cards/${encodeURIComponent(activeCard.token)}/stamp`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: stampAmount,
            note: note.trim() || undefined,
            staffPin: verifiedPin,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data?.error || "Could not stamp card.",
        });
        return;
      }
      setActiveCard(data.card);
      setMembers((prev) =>
        prev.map((m) => (m.id === data.card.id ? data.card : m))
      );
      setNote("");
      const pGoal = program ? getProgramGoal(program) : 1;
      const unlocked = Boolean(program && data.card.stamps >= pGoal);
      const unitNoun = getProgramUnitNoun(
        program?.programType,
        stampAmount > 1
      );
      setFeedback({
        type: "success",
        text: unlocked
          ? program?.programType === "punch"
            ? `Pass used up for ${data.card.customerName}. Ready to renew.`
            : `Updated! ${data.card.customerName} just unlocked their reward!`
          : `Added +${stampAmount} ${unitNoun} for ${data.card.customerName}.`,
      });
    } catch {
      setFeedback({ type: "error", text: "Network error stamping card." });
    } finally {
      setActionBusy(false);
    }
  };

  const handleRedeem = async () => {
    if (!activeCard || !program) return;
    setActionBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/cards/${encodeURIComponent(activeCard.token)}/redeem`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            note: note.trim() || `Redeemed: ${program.rewardTitle}`,
            staffPin: verifiedPin,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data?.error || "Could not redeem reward.",
        });
        return;
      }
      setActiveCard(data.card);
      setMembers((prev) =>
        prev.map((m) => (m.id === data.card.id ? data.card : m))
      );
      setNote("");
      setFeedback({
        type: "redeem",
        text: `Reward redeemed for ${data.card.customerName}! Card reset to 0/${program.stampsRequired}.`,
      });
    } catch {
      setFeedback({ type: "error", text: "Network error redeeming reward." });
    } finally {
      setActionBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[45vh] items-center justify-center gap-2 text-sm font-semibold text-ink-muted">
        <LoaderIcon corner="sharp" size={20} className="animate-spin text-brand" />
        Loading staff scanner...
      </div>
    );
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

  if (!pinUnlocked) {
    return (
      <div className="mx-auto max-w-sm rounded-3xl border border-line bg-surface p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/10 text-brand">
          <KeyIcon corner="sharp" size={24} />
        </div>
        <h1 className="text-xl font-extrabold text-ink">Staff PIN Required</h1>
        <p className="mt-1 text-xs text-ink-muted">
          Enter the 4-digit PIN for {program.businessName} to stamp cards.
        </p>
        <form onSubmit={handleUnlockPin} className="mt-5 space-y-3">
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pinInput}
            onChange={(e) =>
              setPinInput(e.target.value.replace(/\D/g, "").slice(0, 4))
            }
            placeholder="••••"
            className="w-full rounded-xl border border-line bg-surface-muted px-4 py-3 text-center font-mono text-2xl tracking-[0.5em] text-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
            autoFocus
          />
          {pinError && (
            <p className="text-xs font-bold text-ink underline underline-offset-2">{pinError}</p>
          )}
          <button
            type="submit"
            disabled={verifyingPin || pinInput.length !== 4}
            className="w-full rounded-2xl bg-brand py-3 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-50"
          >
            {verifyingPin ? "Checking..." : "Unlock Scanner"}
          </button>
        </form>
      </div>
    );
  }

  const programGoal = getProgramGoal(program);
  const isPoints = program.programType === "points";
  const isPunch = program.programType === "punch";
  const quickIncrements = isPoints
    ? [
        program.pointsPerUnit || 10,
        (program.pointsPerUnit || 10) * 2,
        (program.pointsPerUnit || 10) * 5,
      ]
    : isPunch
      ? [1, 2]
      : [1, 2, 3];
  const readyToRedeem = activeCard && activeCard.stamps >= programGoal;
  const memberQuery = memberFilter.trim().toLowerCase();
  const memberQueryDigits = memberQuery.replace(/\D/g, "");
  const visibleMembers = memberQuery
    ? members.filter((m) => {
        const phoneDigits = (m.customerPhone || "").replace(/\D/g, "");
        return (
          m.customerName.toLowerCase().includes(memberQuery) ||
          m.shortCode.toLowerCase().includes(memberQuery) ||
          (memberQueryDigits.length >= 2 &&
            phoneDigits.includes(memberQueryDigits))
        );
      })
    : members;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href={`/dashboard/${program.id}`}
            className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-ink-muted hover:text-ink"
          >
            <ArrowLeftIcon corner="sharp" size={14} />
            Back to {program.businessName}
          </Link>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Staff QR Scanner
          </h1>
        </div>
        <Link
          href={`/join/${program.slug}`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-bold text-ink hover:bg-surface-muted"
        >
          <ExternalLinkIcon corner="sharp" size={14} />
          Customer Join Page
        </Link>
      </div>

      {/* Feedback banner */}
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className={`animate-status-in flex items-center gap-2.5 rounded-xl border-2 px-4 py-3 text-sm font-bold ${
            feedback.type === "error"
              ? "border-ink bg-ink text-white"
              : "border-brand bg-surface text-brand"
          }`}
        >
          <CheckCircleIcon corner="sharp" size={20} className="shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Active Scanned Card Panel */}
      {activeCard ? (
        <div className="rounded-3xl border border-line bg-surface p-6 shadow-md space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-extrabold text-ink">
                  {activeCard.customerName}
                </h2>
                <span className="rounded-md bg-surface-muted px-2 py-0.5 font-mono text-xs font-bold text-ink">
                  {activeCard.shortCode}
                </span>
                {activeCard.isClaimed === false && (
                  <span className="rounded-md border border-ink/25 bg-surface px-2 py-0.5 text-xs font-bold text-ink">
                    Printed · Unclaimed
                  </span>
                )}
              </div>
              <p className="text-xs text-ink-muted">
                Lifetime stamps: {activeCard.lifetimeStamps} · Rewards redeemed:{" "}
                {activeCard.rewardsRedeemed}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveCard(null);
                setFeedback(null);
              }}
              className="rounded-xl border border-line p-2 text-ink-muted hover:bg-surface-muted hover:text-ink"
              title="Close card and scan next"
            >
              <CloseIcon corner="sharp" size={16} />
            </button>
          </div>

          <div className="mx-auto max-w-md">
            <LoyaltyCardFace
              design={program}
              side="front"
              filledStamps={activeCard.stamps}
            />
          </div>

          {readyToRedeem ? (
            <div className="rounded-2xl border-2 border-brand bg-surface p-4 text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1 text-xs font-bold text-white">
                <GiftIcon corner="sharp" size={14} />
                Reward Unlocked!
              </div>
              <p className="text-sm font-bold text-ink">
                {activeCard.customerName} earned: {program.rewardTitle}
              </p>
              <button
                type="button"
                disabled={actionBusy}
                onClick={handleRedeem}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-brand py-3.5 text-sm font-extrabold text-white hover:bg-ink disabled:opacity-60"
              >
                {actionBusy ? (
                  <LoaderIcon corner="sharp" size={16} className="animate-spin" />
                ) : (
                  <GiftIcon corner="sharp" size={16} />
                )}
                Redeem Reward &amp; Reset Card
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-ink">
                  Stamps to add
                </span>
                <div className="inline-flex gap-1.5">
                  {quickIncrements.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setStampAmount(n)}
                      className={`pressable h-9 px-3 rounded-xl border text-sm font-bold ${
                        stampAmount === n
                          ? "border-brand bg-brand text-white"
                          : "border-line bg-surface-muted text-ink hover:bg-line/70"
                      }`}
                    >
                      {isPunch ? `Use ${n}` : `+${n}`}
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional note (e.g., Iced latte)"
                maxLength={100}
                className="w-full rounded-xl border border-line bg-surface-muted/50 px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
              />

              <button
                type="button"
                disabled={actionBusy}
                onClick={handleStamp}
                className="pressable inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-brand py-3.5 text-base font-extrabold text-white hover:bg-brand-dark disabled:opacity-60"
              >
                {actionBusy ? (
                  <LoaderIcon corner="sharp" size={20} className="animate-spin" />
                ) : (
                  <BadgeCheckIcon corner="sharp" size={20} />
                )}
                {isPoints
                  ? `Add +${stampAmount} pts`
                  : isPunch
                    ? `Check in (${stampAmount} session${stampAmount > 1 ? "s" : ""})`
                    : `Add +${stampAmount} stamp${stampAmount > 1 ? "s" : ""}`}
              </button>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-line/70 text-xs">
            <Link
              href={`/card/${activeCard.token}`}
              className="font-semibold text-ink-muted hover:text-brand underline"
            >
              Open customer&apos;s live pass
            </Link>
            <button
              type="button"
              onClick={() => {
                setActiveCard(null);
                startCamera();
              }}
              className="font-bold text-ink hover:text-brand"
            >
              Scan next customer →
            </button>
          </div>
        </div>
      ) : (
        /* Camera + Lookup Panel */
        <div className="space-y-5">
          <div className="rounded-3xl border border-line bg-surface p-6 shadow-xs space-y-4">
            {cameraActive ? (
              <div className="space-y-3">
                <div className="relative mx-auto aspect-square max-w-sm overflow-hidden rounded-2xl bg-black">
                  <video
                    ref={videoRef}
                    className="h-full w-full object-cover"
                    muted
                    playsInline
                  />
                  {/* Scan reticle */}
                  <div className="pointer-events-none absolute inset-10 rounded-2xl border-2 border-white/80 overflow-hidden">
                    <div className="h-0.5 w-full bg-brand animate-scan-beam" />
                  </div>
                </div>
                <canvas ref={canvasRef} className="hidden" />
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface-muted py-2.5 text-xs font-bold text-ink hover:bg-line/70"
                >
                  <VideoOffIcon corner="sharp" size={16} />
                  Stop Camera
                </button>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-line bg-paper-grid p-8 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/10 text-brand">
                  <CameraIcon corner="sharp" size={24} />
                </div>
                <h2 className="text-base font-extrabold text-ink">
                  Scan customer&apos;s QR code
                </h2>
                <p className="mt-1 text-xs text-ink-muted">
                  Uses your phone or laptop camera to read the QR on a
                  customer&apos;s digital loyalty pass.
                </p>
                <button
                  type="button"
                  onClick={startCamera}
                  className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-brand px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-brand-dark"
                >
                  <CameraIcon corner="sharp" size={16} />
                  Start Camera Scanner
                </button>
                {cameraError && (
                  <p className="mt-3 text-xs font-bold text-ink">
                    {cameraError}
                  </p>
                )}
              </div>
            )}

            {/* Manual code lookup */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const q = manualCode.trim();
                const qDigits = q.replace(/\D/g, "");
                if (qDigits.length >= 4 && qDigits.length === q.length) {
                  const phoneHit = members.find((m) =>
                    (m.customerPhone || "").replace(/\D/g, "").endsWith(qDigits)
                  );
                  if (phoneHit) {
                    lookupCard(phoneHit.token);
                    return;
                  }
                }
                lookupCard(q);
              }}
              className="flex gap-2 pt-2"
            >
              <div className="relative flex-1">
                <SearchIcon corner="sharp" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="Short code (ROA-7M4K), phone last 4 digits, or card URL"
                  className="w-full rounded-xl border border-line bg-surface-muted/50 py-2.5 pl-9 pr-3 font-mono text-xs text-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
                />
              </div>
              <button
                type="submit"
                disabled={lookingUp || !manualCode.trim()}
                className="rounded-xl bg-ink px-4 py-2.5 text-xs font-bold text-white hover:bg-brand disabled:opacity-50"
              >
                {lookingUp ? "Finding..." : "Find"}
              </button>
            </form>
          </div>

          {/* Quick-tap members (search by name, short code, or phone last 4 digits) */}
          {members.length > 0 && (
            <div className="rounded-3xl border border-line bg-surface p-5 shadow-xs space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Quick Select Member (No Camera Needed)
                </p>
                <input
                  type="search"
                  value={memberFilter}
                  onChange={(e) => setMemberFilter(e.target.value)}
                  placeholder="Filter by name or last 4 digits"
                  className="w-full sm:w-56 rounded-lg border border-line bg-surface-muted/40 px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
                />
              </div>
              {visibleMembers.length === 0 ? (
                <p className="text-xs text-ink-muted py-2">
                  No members match &ldquo;{memberFilter}&rdquo;.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {visibleMembers.slice(0, 8).map((m) => {
                    const ready = m.stamps >= program.stampsRequired;
                    const phoneTail = (m.customerPhone || "")
                      .replace(/\D/g, "")
                      .slice(-4);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => lookupCard(m.token)}
                        className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-muted/40 px-3.5 py-2.5 text-left hover:border-brand hover:bg-brand/5 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-ink truncate">
                            {m.customerName}
                          </div>
                          <div className="font-mono text-xs text-ink-muted">
                            {m.shortCode}
                            {phoneTail ? ` · ••••${phoneTail}` : ""}
                          </div>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-xs font-bold shrink-0 ${
                            ready
                              ? "bg-brand text-white"
                              : "bg-surface text-ink border border-line"
                          }`}
                        >
                          {m.stamps}/{program.stampsRequired}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
