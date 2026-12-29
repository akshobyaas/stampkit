"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BadgeCheckIcon,
  CheckIcon,
  LayersIcon,
  LoaderIcon,
  LockIcon,
  PaletteIcon,
  QrCodeIcon,
  RedoIcon,
  RotateCcwIcon,
  RulerIcon,
  SaveIcon,
  TrashIcon,
  UndoIcon,
  UploadIcon,
  type OmakaseIcon,
} from "@uv-foundry/icons-react";
import { LoyaltyCardFlip } from "@/components/LoyaltyCardPreview";
import { StampIcon } from "@/components/StampIcon";
import {
  GOOGLE_FONT_PRESETS,
  loadGoogleFontInBrowser,
  sanitizeGoogleFontName,
} from "@/lib/googleFonts";
import {
  BUSINESS_CATEGORIES,
  CARD_TEMPLATES,
  COLOR_PALETTES,
  getTemplateById,
} from "@/lib/templates";
import {
  type BackgroundPattern,
  type BusinessCategory,
  type CardFontId,
  type ProgramDesign,
  type ProgramType,
  type PublicProgram,
  type StampShape,
} from "@/lib/types";
import {
  getAppBaseUrl,
  getCardFontStack,
  getCardSizeSpec,
  getProgramGoal,
  STAMP_ICON_OPTIONS,
} from "@/lib/utils";

type TabId = "template" | "brand" | "rules" | "back" | "security";

const DRAFT_STORAGE_KEY = "stampkit_builder_draft_v1";

const PATTERN_OPTIONS: { id: BackgroundPattern; label: string }[] = [
  { id: "solid", label: "Clean" },
  { id: "dots", label: "Dots" },
  { id: "grid", label: "Grid" },
  { id: "diagonal", label: "Diagonal" },
  { id: "waves", label: "Glow" },
  { id: "gradient", label: "Gradient" },
  { id: "kraft", label: "Kraft" },
  { id: "checker", label: "Checker" },
  { id: "barber", label: "Barber" },
  { id: "frame", label: "Frame" },
  { id: "confetti", label: "Confetti" },
  { id: "trail", label: "Trail" },
];

const SHAPE_OPTIONS: { id: StampShape; label: string }[] = [
  { id: "circle", label: "Circle" },
  { id: "rounded", label: "Square" },
  { id: "badge", label: "Tilted" },
  { id: "pill", label: "Soft" },
  { id: "scallop", label: "Scallop" },
  { id: "heart", label: "Heart" },
  { id: "outline", label: "Outline" },
];

const FONT_OPTIONS: { id: CardFontId; label: string; sample: string }[] = [
  { id: "modern", label: "Modern", sample: "Sans" },
  { id: "editorial", label: "Editorial", sample: "Serif" },
  { id: "bold", label: "Bold", sample: "Geo" },
  { id: "poster", label: "Poster", sample: "Heavy" },
  { id: "mono", label: "Google", sample: "Sans" },
];

const TYPE_OPTIONS: { id: ProgramType; label: string; desc: string }[] = [
  { id: "stamp", label: "Stamp card", desc: "Buy N get 1 free" },
  { id: "points", label: "Points card", desc: "Earn pts per spend" },
  { id: "punch", label: "Punch pass", desc: "Prepaid sessions" },
];

export function BuilderClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const templateParam = searchParams.get("template");
  const editId = searchParams.get("edit");
  const nameParam = searchParams.get("name")?.trim() || "";
  const typeParam = searchParams.get("type");
  const validTypeParam: ProgramType | null =
    typeParam === "points" || typeParam === "punch" || typeParam === "stamp"
      ? typeParam
      : null;

  const initialTemplate =
    (templateParam && getTemplateById(templateParam)) || CARD_TEMPLATES[0];

  const [tab, setTab] = useState<TabId>(editId ? "brand" : nameParam ? "brand" : "template");
  const [design, setDesign] = useState<ProgramDesign>({
    programType: "stamp",
    cardFont: "modern",
    customFontName: "",
    pointsPerUnit: 10,
    unitLabel: "$1",
    targetPoints: 100,
    ...initialTemplate.design,
    ...(nameParam ? { businessName: nameParam } : {}),
    ...(validTypeParam ? { programType: validTypeParam } : {}),
  });
  const [fontInput, setFontInput] = useState(
    initialTemplate.design.customFontName || ""
  );

  // Undo / Redo history
  const [past, setPast] = useState<ProgramDesign[]>([]);
  const [future, setFuture] = useState<ProgramDesign[]>([]);
  const [draftRestored, setDraftRestored] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const hydratedRef = useRef(false);

  const [previewSide, setPreviewSide] = useState<"front" | "back">("front");
  const [showPrintGuides, setShowPrintGuides] = useState(false);
  const [previewStamps, setPreviewStamps] = useState<number>(
    initialTemplate.design.programType === "points"
      ? 60
      : Math.min(4, initialTemplate.design.stampsRequired - 1)
  );
  const [staffPin, setStaffPin] = useState("");
  const [hasExistingPin, setHasExistingPin] = useState(false);
  const [clearPin, setClearPin] = useState(false);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [loadingEdit, setLoadingEdit] = useState(Boolean(editId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingSlug, setEditingSlug] = useState<string>("demo-shop");

  const commitDesign = useCallback((updater: (prev: ProgramDesign) => ProgramDesign) => {
    setDesign((prev) => {
      const next = updater(prev);
      setPast((h) => [...h.slice(-24), prev]);
      setFuture([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setFuture((f) => [design, ...f.slice(0, 24)]);
      setDesign(previous);
      setPreviewStamps(
        previous.programType === "points"
          ? Math.round((previous.targetPoints || 100) * 0.6)
          : Math.min(4, Math.max(0, previous.stampsRequired - 1))
      );
      return prevPast.slice(0, -1);
    });
  }, [design]);

  const handleRedo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setPast((p) => [...p.slice(-24), design]);
      setDesign(next);
      setPreviewStamps(
        next.programType === "points"
          ? Math.round((next.targetPoints || 100) * 0.6)
          : Math.min(4, Math.max(0, next.stampsRequired - 1))
      );
      return prevFuture.slice(1);
    });
  }, [design]);

  // Keyboard shortcuts: Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo, handleRedo]);

  // Restore saved draft for brand-new cards (when no query overrides are passed)
  useEffect(() => {
    if (hydratedRef.current || editId || templateParam || nameParam || validTypeParam) {
      hydratedRef.current = true;
      return;
    }
    hydratedRef.current = true;
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as ProgramDesign;
      if (parsed && typeof parsed.businessName === "string") {
        queueMicrotask(() => {
          setDesign(parsed);
          setDraftRestored(true);
          setPreviewStamps(
            parsed.programType === "points"
              ? Math.round((parsed.targetPoints || 100) * 0.6)
              : Math.min(4, Math.max(0, (parsed.stampsRequired || 9) - 1))
          );
        });
      }
    } catch {
      // ignore corrupted draft
    }
  }, [editId, templateParam, nameParam, validTypeParam]);

  // Auto-save draft for new cards
  useEffect(() => {
    if (editId || !hydratedRef.current) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(design));
        setDraftSavedAt(
          new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })
        );
      } catch {
        // ignore quota errors
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [design, editId]);

  useEffect(() => {
    if (!editId) return;
    let active = true;
    fetch(`/api/programs/${encodeURIComponent(editId)}`)
      .then((res) => {
        if (!res.ok) throw new Error("Program not found");
        return res.json();
      })
      .then((data: { program: PublicProgram }) => {
        if (!active) return;
        const p = data.program;
        const loaded: ProgramDesign = {
          programType: p.programType || "stamp",
          cardMode: p.cardMode || "digital",
          cardFont: p.cardFont || "modern",
          cardSize: p.cardSize || "business",
          customFontName: p.customFontName || "",
          businessName: p.businessName,
          tagline: p.tagline,
          category: p.category,
          logoDataUrl: p.logoDataUrl ?? null,
          logoIcon: p.logoIcon,
          primaryColor: p.primaryColor,
          secondaryColor: p.secondaryColor,
          accentColor: p.accentColor,
          backgroundColor: p.backgroundColor,
          textColor: p.textColor,
          pattern: p.pattern,
          stampIcon: p.stampIcon,
          stampShape: p.stampShape,
          stampsRequired: p.stampsRequired,
          pointsPerUnit: p.pointsPerUnit || 10,
          unitLabel: p.unitLabel || "$1",
          targetPoints: p.targetPoints || 100,
          rewardTitle: p.rewardTitle,
          rewardSubtitle: p.rewardSubtitle,
          frontFooterText: p.frontFooterText,
          backHeadline: p.backHeadline,
          address: p.address,
          phone: p.phone,
          website: p.website,
          instagram: p.instagram,
          terms: p.terms,
          includeQrOnBack: p.includeQrOnBack,
          googleReviewUrl: p.googleReviewUrl || "",
          doubleStampDay: p.doubleStampDay || "",
          referralBonus: Boolean(p.referralBonus),
          expiryDate: p.expiryDate || "",
        };
        setDesign(loaded);
        setHasExistingPin(Boolean(p.hasStaffPin));
        setEditingSlug(p.slug);
        setPreviewStamps(
          loaded.programType === "points"
            ? Math.round((loaded.targetPoints || 100) * 0.6)
            : Math.min(4, p.stampsRequired - 1)
        );
      })
      .catch(() => {
        if (active) setError("Could not load program for editing.");
      })
      .finally(() => {
        if (active) setLoadingEdit(false);
      });
    return () => {
      active = false;
    };
  }, [editId]);

  const update = <K extends keyof ProgramDesign>(
    key: K,
    value: ProgramDesign[K]
  ) => {
    commitDesign((prev) => ({ ...prev, [key]: value }));
  };

  const handleProgramTypeChange = (nextType: ProgramType) => {
    commitDesign((prev) => ({
      ...prev,
      programType: nextType,
      pointsPerUnit: prev.pointsPerUnit || 10,
      unitLabel: prev.unitLabel || "$1",
      targetPoints: prev.targetPoints || 100,
    }));
    if (nextType === "points") {
      setPreviewStamps(Math.round((design.targetPoints || 100) * 0.6));
    } else {
      setPreviewStamps(Math.min(4, design.stampsRequired - 1));
    }
  };

  const applyTemplate = (id: string) => {
    const tpl = getTemplateById(id);
    if (!tpl) return;
    commitDesign((prev) => ({
      programType: "stamp",
      cardFont: "modern",
      customFontName: "",
      pointsPerUnit: 10,
      unitLabel: "$1",
      targetPoints: 100,
      ...tpl.design,
      logoDataUrl: prev.logoDataUrl ?? null,
    }));
    setFontInput(tpl.design.customFontName || "");
    setPreviewStamps(
      tpl.design.programType === "points"
        ? Math.round((tpl.design.targetPoints || 100) * 0.6)
        : Math.min(4, tpl.design.stampsRequired - 1)
    );
  };

  const handleDiscardDraft = () => {
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
    setDraftRestored(false);
    setDraftSavedAt(null);
    commitDesign(() => ({
      programType: "stamp",
      cardFont: "modern",
      customFontName: "",
      pointsPerUnit: 10,
      unitLabel: "$1",
      targetPoints: 100,
      ...CARD_TEMPLATES[0].design,
    }));
    setFontInput(CARD_TEMPLATES[0].design.customFontName || "");
    setPreviewStamps(4);
  };

  const handleLogoUpload = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please upload a PNG, JPG, or WebP image.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 220;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL("image/png");
        update("logoDataUrl", compressed);
        setError(null);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Check merchant session so guests know sign-in is required to publish
  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data) => {
        if (active) setSignedIn(Boolean(data.user));
      })
      .catch(() => {
        if (active) setSignedIn(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const redirectToSignInWithDraft = () => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(design));
    } catch {
      // ignore storage errors
    }
    router.push("/login?next=/builder");
  };

  const handleSave = async () => {
    setError(null);
    if (!editId && signedIn === false) {
      redirectToSignInWithDraft();
      return;
    }
    if (!design.businessName.trim()) {
      setError("Please enter a business name.");
      setTab("brand");
      return;
    }
    if (!design.rewardTitle.trim()) {
      setError("Please enter a reward title.");
      setTab("rules");
      return;
    }
    if (staffPin && !/^\d{4}$/.test(staffPin)) {
      setError("Staff PIN must be exactly 4 digits (or left blank).");
      setTab("security");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...design,
        ...(staffPin ? { staffPin } : {}),
        ...(clearPin ? { clearStaffPin: true } : {}),
      };
      const url = editId
        ? `/api/programs/${encodeURIComponent(editId)}`
        : "/api/programs";
      const res = await fetch(url, {
        method: editId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.status === 401 && !editId) {
        redirectToSignInWithDraft();
        return;
      }
      if (!res.ok) {
        setError(data?.error || "Failed to save loyalty card.");
        return;
      }
      if (!editId) {
        try {
          localStorage.removeItem(DRAFT_STORAGE_KEY);
        } catch {
          // ignore
        }
      }
      router.push(`/dashboard/${data.program.id}`);
    } catch {
      setError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  };

  const qrPreviewUrl = `${getAppBaseUrl()}/join/${editingSlug}`;
  const programType = design.programType || "stamp";
  const previewGoal = getProgramGoal(design);
  const previewSizeSpec = getCardSizeSpec(design.cardSize);

  const isPrintMode = design.cardMode === "print";
  const tabs: {
    id: TabId;
    label: string;
    icon: OmakaseIcon;
  }[] = isPrintMode
    ? [
        { id: "template", label: "Templates", icon: LayersIcon },
        { id: "brand", label: "Brand", icon: PaletteIcon },
        { id: "rules", label: "Rules", icon: BadgeCheckIcon },
        { id: "back", label: "Back & Size", icon: QrCodeIcon },
      ]
    : [
        { id: "template", label: "Templates", icon: LayersIcon },
        { id: "brand", label: "Brand", icon: PaletteIcon },
        { id: "rules", label: "Rules", icon: BadgeCheckIcon },
        { id: "back", label: "Back & QR", icon: QrCodeIcon },
        { id: "security", label: "PIN", icon: LockIcon },
      ];

  if (loadingEdit) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm font-semibold text-ink-muted">
        <LoaderIcon corner="sharp" size={20} className="animate-spin text-brand" />
        Loading your loyalty card...
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left: Editor Panel */}
      <div className="lg:col-span-6 xl:col-span-5">
        <div className="border-2 border-ink bg-surface overflow-hidden">
          {/* Clear 1-mode choice so shopkeepers never juggle both */}
          <div className="border-b-2 border-ink bg-background p-3 space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-ink/70">
              How will this shop run stamps?
            </p>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Card delivery mode">
              <button
                type="button"
                aria-pressed={!isPrintMode}
                onClick={() => {
                  commitDesign((prev) => ({
                    ...prev,
                    cardMode: "digital",
                    includeQrOnBack: true,
                  }));
                }}
                className={`pressable border-2 px-3 py-2 text-left transition-colors ${
                  !isPrintMode
                    ? "border-brand bg-surface text-ink"
                    : "border-ink/20 bg-surface/60 text-ink/70 hover:border-ink/50"
                }`}
              >
                <div className="text-xs font-bold leading-tight">
                  Digital QR / NFC
                </div>
                <div className="mt-0.5 text-xs text-ink/65">
                  One counter poster · on phone
                </div>
              </button>
              <button
                type="button"
                aria-pressed={isPrintMode}
                onClick={() => {
                  commitDesign((prev) => ({
                    ...prev,
                    cardMode: "print",
                    includeQrOnBack: false,
                  }));
                  if (tab === "security") setTab("back");
                }}
                className={`pressable border-2 px-3 py-2 text-left transition-colors ${
                  isPrintMode
                    ? "border-brand bg-surface text-ink"
                    : "border-ink/20 bg-surface/60 text-ink/70 hover:border-ink/50"
                }`}
              >
                <div className="text-xs font-bold leading-tight">
                  Printable Cards
                </div>
                <div className="mt-0.5 text-xs text-ink/65">
                  Paper sheets · hand-stamped
                </div>
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div
            className={`grid ${isPrintMode ? "grid-cols-4" : "grid-cols-5"} border-b-2 border-ink bg-background pt-1.5 px-1.5 gap-0.5`}
          >
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`pressable inline-flex items-center justify-center gap-1 px-1.5 py-2.5 text-xs font-bold whitespace-nowrap ${
                    active
                      ? "bg-surface text-ink border-2 border-b-0 border-ink -mb-[2px]"
                      : "text-ink/65 hover:text-ink"
                  }`}
                >
                  <Icon corner="sharp" size={14} className="hidden sm:inline shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="p-5 sm:p-6 space-y-5 max-h-[68vh] overflow-y-auto">
            {draftRestored && !editId && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-muted/70 px-3 py-2 text-xs font-semibold text-ink-muted">
                <span>Draft restored from this browser.</span>
                <button
                  type="button"
                  onClick={handleDiscardDraft}
                  className="font-bold text-brand hover:underline"
                >
                  Reset
                </button>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border-2 border-ink bg-surface px-3.5 py-2.5 text-xs font-bold text-ink"
              >
                {error}
              </div>
            )}

            {/* TEMPLATE TAB */}
            {tab === "template" && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-ink">
                    Pick a starting template
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Includes stamp, points, and prepaid punch-pass layouts.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {CARD_TEMPLATES.map((tpl) => {
                    const selected =
                      design.primaryColor === tpl.design.primaryColor &&
                      design.accentColor === tpl.design.accentColor &&
                      design.stampIcon === tpl.design.stampIcon;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => applyTemplate(tpl.id)}
                        className={`pressable relative rounded-xl border p-3 text-left ${
                          selected
                            ? "border-brand bg-brand/5 ring-2 ring-brand/20"
                            : "border-line bg-surface hover:bg-surface-muted"
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          <span
                            className="h-5 w-5 rounded-full border border-black/10 shrink-0"
                            style={{ backgroundColor: tpl.design.primaryColor }}
                          />
                          <span
                            className="h-4 w-4 rounded-full border border-black/10 -ml-3 shrink-0"
                            style={{ backgroundColor: tpl.design.accentColor }}
                          />
                          <span
                            className="h-4 w-4 rounded-full border border-black/10 -ml-2.5 shrink-0"
                            style={{
                              backgroundColor: tpl.design.backgroundColor,
                            }}
                          />
                          {selected && (
                            <CheckIcon corner="sharp" size={16} className="ml-auto text-brand" />
                          )}
                        </div>
                        <div className="text-xs font-bold text-ink truncate">
                          {tpl.name}
                        </div>
                        <div className="text-xs text-ink-muted truncate">
                          {tpl.design.programType === "points"
                            ? "Points card"
                            : tpl.design.programType === "punch"
                              ? "Punch pass"
                              : tpl.category}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* BRAND TAB */}
            {tab === "brand" && (
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-ink">
                    Business name *
                  </label>
                  <input
                    type="text"
                    value={design.businessName}
                    onChange={(e) => update("businessName", e.target.value)}
                    placeholder="e.g., Sunrise Coffee Bar"
                    maxLength={60}
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-ink">
                    Tagline
                  </label>
                  <input
                    type="text"
                    value={design.tagline}
                    onChange={(e) => update("tagline", e.target.value)}
                    placeholder="e.g., Specialty Coffee & Pastries"
                    maxLength={80}
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                  />
                </div>

                {/* Card Font Picker + Any Google Font */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-bold text-ink">
                    Card typography
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {FONT_OPTIONS.map((f) => {
                      const active =
                        !design.customFontName &&
                        (design.cardFont || "modern") === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            commitDesign((prev) => ({
                              ...prev,
                              cardFont: f.id,
                              customFontName: "",
                            }));
                            setFontInput("");
                          }}
                          className={`pressable rounded-xl border px-1.5 py-2 text-center ${
                            active
                              ? "border-brand bg-brand/5 text-brand"
                              : "border-line text-ink hover:bg-surface-muted"
                          }`}
                        >
                          <div
                            className="text-sm font-bold leading-none"
                            style={{ fontFamily: getCardFontStack(f.id) }}
                          >
                            Aa
                          </div>
                          <div className="mt-1 text-xs font-semibold opacity-80">
                            {f.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Curated Google Fonts */}
                  <div className="rounded-xl border border-line bg-surface-muted/40 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-ink">
                        Google Fonts (free)
                      </span>
                      <a
                        href="https://fonts.google.com"
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-brand hover:underline"
                      >
                        Browse fonts
                      </a>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {GOOGLE_FONT_PRESETS.map((gf) => {
                        const isActive =
                          (design.customFontName || "").toLowerCase() ===
                          gf.family.toLowerCase();
                        return (
                          <button
                            key={gf.family}
                            type="button"
                            title={gf.vibe}
                            onClick={() => {
                              loadGoogleFontInBrowser(gf.family);
                              setFontInput(gf.family);
                              update("customFontName", gf.family);
                            }}
                            className={`pressable rounded-lg border px-2 py-1 text-xs font-semibold ${
                              isActive
                                ? "border-brand bg-brand text-white"
                                : "border-line bg-surface text-ink hover:border-ink"
                            }`}
                          >
                            {gf.family}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={fontInput}
                        onChange={(e) => setFontInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            const safe = sanitizeGoogleFontName(fontInput);
                            if (safe) {
                              loadGoogleFontInBrowser(safe);
                              update("customFontName", safe);
                            }
                          }
                        }}
                        placeholder="Type any Google Font (e.g. Lobster)"
                        maxLength={60}
                        className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const safe = sanitizeGoogleFontName(fontInput);
                          if (!safe) {
                            update("customFontName", "");
                            setFontInput("");
                            return;
                          }
                          loadGoogleFontInBrowser(safe);
                          update("customFontName", safe);
                        }}
                        className="pressable shrink-0 rounded-lg border border-ink bg-ink px-2.5 py-1.5 text-xs font-bold text-white hover:bg-brand hover:border-brand"
                      >
                        Apply
                      </button>
                      {design.customFontName && (
                        <button
                          type="button"
                          onClick={() => {
                            setFontInput("");
                            update("customFontName", "");
                          }}
                          className="pressable shrink-0 rounded-lg border border-line bg-surface px-2 py-1.5 text-xs font-semibold text-ink-muted hover:text-ink"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-ink">
                    Industry category
                  </label>
                  <select
                    value={design.category}
                    onChange={(e) =>
                      update("category", e.target.value as BusinessCategory)
                    }
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                  >
                    {BUSINESS_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Logo Upload */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-ink">
                    Logo image (optional)
                  </label>
                  <div className="flex items-center gap-3">
                    <label className="pressable inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-surface-muted px-3.5 py-2 text-xs font-bold text-ink hover:bg-line/70">
                      <UploadIcon corner="sharp" size={14} />
                      Upload logo
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => handleLogoUpload(e.target.files?.[0])}
                      />
                    </label>
                    {design.logoDataUrl && (
                      <button
                        type="button"
                        onClick={() => update("logoDataUrl", null)}
                        className="pressable inline-flex items-center gap-1 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink hover:bg-ink hover:text-white"
                      >
                        <TrashIcon corner="sharp" size={14} />
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {/* Color Palettes */}
                <div>
                  <label className="mb-2 block text-xs font-bold text-ink">
                    Color palettes
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {COLOR_PALETTES.map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => {
                          commitDesign((prev) => ({
                            ...prev,
                            primaryColor: p.primaryColor,
                            secondaryColor: p.secondaryColor,
                            accentColor: p.accentColor,
                            backgroundColor: p.backgroundColor,
                            textColor: p.textColor,
                          }));
                        }}
                        title={p.name}
                        className="pressable flex flex-col items-center gap-1 rounded-xl border border-line p-2 hover:border-brand"
                      >
                        <div className="flex items-center -space-x-1.5">
                          <span
                            className="h-4 w-4 rounded-full border border-black/15"
                            style={{ backgroundColor: p.primaryColor }}
                          />
                          <span
                            className="h-4 w-4 rounded-full border border-black/15"
                            style={{ backgroundColor: p.accentColor }}
                          />
                          <span
                            className="h-4 w-4 rounded-full border border-black/15"
                            style={{ backgroundColor: p.backgroundColor }}
                          />
                        </div>
                        <span className="text-xs font-semibold text-ink-muted truncate max-w-full">
                          {p.name.split(" ")[0]}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Fine-grained color pickers */}
                <div className="grid grid-cols-2 gap-3">
                  {(
                    [
                      ["primaryColor", "Primary"],
                      ["accentColor", "Accent"],
                      ["backgroundColor", "Card paper"],
                      ["textColor", "Ink text"],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2 text-xs font-semibold text-ink"
                    >
                      <span>{label}</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs text-ink-muted uppercase">
                          {design[key]}
                        </span>
                        <input
                          type="color"
                          value={design[key]}
                          onChange={(e) => update(key, e.target.value)}
                          className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                        />
                      </div>
                    </label>
                  ))}
                </div>

                {/* Background Pattern */}
                <div>
                  <label className="mb-2 block text-xs font-bold text-ink">
                    Background texture
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
                    {PATTERN_OPTIONS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => update("pattern", p.id)}
                        className={`pressable rounded-xl border px-2 py-2 text-xs font-semibold ${
                          design.pattern === p.id
                            ? "border-brand bg-brand/5 text-brand"
                            : "border-line text-ink-muted hover:text-ink hover:bg-surface-muted"
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* RULES TAB (Stamp / Points / Punch Pass) */}
            {tab === "rules" && (
              <div className="space-y-4">
                <div>
                  <label className="mb-2 block text-xs font-bold text-ink">
                    Card type
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {TYPE_OPTIONS.map((t) => {
                      const active = programType === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => handleProgramTypeChange(t.id)}
                          className={`pressable rounded-xl border p-2.5 text-left ${
                            active
                              ? "border-brand bg-brand/5 ring-1 ring-brand/20"
                              : "border-line hover:bg-surface-muted"
                          }`}
                        >
                          <div
                            className={`text-xs font-bold ${
                              active ? "text-brand" : "text-ink"
                            }`}
                          >
                            {t.label}
                          </div>
                          <div className="mt-0.5 text-xs text-ink-muted">
                            {t.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {programType === "points" ? (
                  <div className="space-y-3 rounded-xl border border-line bg-surface-muted/40 p-3.5">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-bold text-ink">
                          Points earned
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={design.pointsPerUnit || 10}
                          onChange={(e) =>
                            update(
                              "pointsPerUnit",
                              Math.max(1, Math.min(100, Number(e.target.value) || 1))
                            )
                          }
                          className="w-full rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-mono font-bold text-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-ink">
                          Per spend / unit
                        </label>
                        <input
                          type="text"
                          maxLength={20}
                          value={design.unitLabel || "$1"}
                          onChange={(e) => update("unitLabel", e.target.value)}
                          placeholder="$1"
                          className="w-full rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
                        />
                      </div>
                    </div>
                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-xs font-bold text-ink">
                          Points needed to redeem
                        </label>
                        <span className="rounded bg-surface px-2 py-0.5 font-mono text-xs font-bold text-ink border border-line">
                          {design.targetPoints || 100} pts
                        </span>
                      </div>
                      <input
                        type="range"
                        min={20}
                        max={500}
                        step={10}
                        value={design.targetPoints || 100}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          update("targetPoints", val);
                          setPreviewStamps((prev) => Math.min(prev, val));
                        }}
                        className="w-full accent-brand"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-bold text-ink">
                        {programType === "punch"
                          ? "Total sessions on pass"
                          : "Stamps needed for reward"}
                      </label>
                      <span className="rounded-md bg-surface-muted px-2 py-0.5 font-mono text-xs font-bold text-ink">
                        {design.stampsRequired}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={4}
                      max={15}
                      value={design.stampsRequired}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        update("stampsRequired", val);
                        setPreviewStamps((prev) => Math.min(prev, val));
                      }}
                      className="w-full accent-brand"
                    />
                    <div className="flex justify-between font-mono text-xs text-ink-muted">
                      <span>4</span>
                      <span>9</span>
                      <span>15</span>
                    </div>
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-ink">
                    {programType === "punch"
                      ? "Pass title / renewal label *"
                      : "Reward title *"}
                  </label>
                  <input
                    type="text"
                    value={design.rewardTitle}
                    onChange={(e) => update("rewardTitle", e.target.value)}
                    placeholder={
                      programType === "punch"
                        ? "e.g., Renew 10-Class Pack"
                        : programType === "points"
                          ? "e.g., $10 Off Next Order"
                          : "e.g., Free Handcrafted Drink"
                    }
                    maxLength={60}
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-ink">
                    Card footer line
                  </label>
                  <input
                    type="text"
                    value={design.frontFooterText}
                    onChange={(e) => update("frontFooterText", e.target.value)}
                    maxLength={80}
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                  />
                </div>

                {programType !== "points" && (
                  <div>
                    <label className="mb-2 block text-xs font-bold text-ink">
                      Slot shape
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {SHAPE_OPTIONS.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => update("stampShape", s.id)}
                          className={`pressable rounded-xl border px-2 py-2 text-xs font-semibold ${
                            design.stampShape === s.id
                              ? "border-brand bg-brand/5 text-brand"
                              : "border-line text-ink-muted hover:text-ink hover:bg-surface-muted"
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label className="mb-2 block text-xs font-bold text-ink">
                    Badge icon
                  </label>
                  <div className="grid grid-cols-6 gap-2">
                    {STAMP_ICON_OPTIONS.map((item) => {
                      const active = design.stampIcon === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          title={item.label}
                          aria-label={`Use ${item.label} icon`}
                          onClick={() => {
                            commitDesign((prev) => ({
                              ...prev,
                              stampIcon: item.id,
                              logoIcon: item.id,
                            }));
                          }}
                          className={`pressable flex aspect-square items-center justify-center rounded-xl border ${
                            active
                              ? "border-brand bg-brand text-white"
                              : "border-line text-ink-muted hover:bg-surface-muted hover:text-ink"
                          }`}
                        >
                          <StampIcon id={item.id} className="h-4 w-4" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* BACK & QR TAB */}
            {tab === "back" && (
              <div className="space-y-4">
                <label className="flex items-start justify-between gap-3 rounded-xl border border-line bg-surface-muted/50 p-3.5 cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-ink">
                      Include QR code on card back
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Lets customers scan a paper card straight into their
                      mobile pass.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={design.includeQrOnBack}
                    onChange={(e) => {
                      update("includeQrOnBack", e.target.checked);
                      setPreviewSide("back");
                    }}
                    className="mt-0.5 h-4 w-4 accent-brand"
                  />
                </label>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-ink">
                    Back headline
                  </label>
                  <input
                    type="text"
                    value={design.backHeadline}
                    onChange={(e) => {
                      update("backHeadline", e.target.value);
                      setPreviewSide("back");
                    }}
                    maxLength={60}
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-ink">
                    Address
                  </label>
                  <input
                    type="text"
                    value={design.address}
                    onChange={(e) => update("address", e.target.value)}
                    maxLength={120}
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-ink">
                      Phone
                    </label>
                    <input
                      type="text"
                      value={design.phone}
                      onChange={(e) => update("phone", e.target.value)}
                      maxLength={40}
                      className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-ink">
                      Instagram
                    </label>
                    <input
                      type="text"
                      value={design.instagram}
                      onChange={(e) => update("instagram", e.target.value)}
                      placeholder="@yourshop"
                      maxLength={50}
                      className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-ink">
                    Website
                  </label>
                  <input
                    type="text"
                    value={design.website}
                    onChange={(e) => update("website", e.target.value)}
                    placeholder="yourshop.com"
                    maxLength={80}
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-ink">
                    Terms &amp; conditions
                  </label>
                  <textarea
                    rows={3}
                    value={design.terms}
                    onChange={(e) => update("terms", e.target.value)}
                    maxLength={300}
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                  />
                </div>

                {/* Card Print Size */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-ink">
                    Physical card size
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
                        onClick={() => update("cardSize", val)}
                        className={`pressable rounded-xl border px-2.5 py-2 text-xs font-bold ${
                          (design.cardSize || "business") === val
                            ? "border-brand bg-brand/5 text-brand"
                            : "border-line text-ink-muted hover:text-ink"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    CR80 matches standard ATM/debit cards and PVC wallet sleeves.
                  </p>
                </div>

                {/* Growth & Review Perks (Digital mode) */}
                {!isPrintMode && (
                <div className="rounded-xl border border-line bg-surface-muted/40 p-3.5 space-y-3">
                  <div>
                    <h3 className="text-xs font-bold text-ink">
                      Growth &amp; retention perks (optional)
                    </h3>
                    <p className="text-xs text-ink-muted">
                      Shown on the customer’s digital pass and join page.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-ink">
                      Google Review link
                    </label>
                    <input
                      type="url"
                      value={design.googleReviewUrl || ""}
                      onChange={(e) => update("googleReviewUrl", e.target.value)}
                      placeholder="https://g.page/r/..."
                      maxLength={240}
                      className="w-full rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-ink">
                        2× stamp day
                      </label>
                      <select
                        value={design.doubleStampDay || ""}
                        onChange={(e) => update("doubleStampDay", e.target.value)}
                        className="w-full rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
                      >
                        <option value="">None</option>
                        <option value="Mon">Monday</option>
                        <option value="Tue">Tuesday</option>
                        <option value="Wed">Wednesday</option>
                        <option value="Thu">Thursday</option>
                        <option value="Fri">Friday</option>
                        <option value="Sat">Saturday</option>
                        <option value="Sun">Sunday</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-ink">
                        Expiry / festival end
                      </label>
                      <input
                        type="date"
                        value={design.expiryDate || ""}
                        onChange={(e) => update("expiryDate", e.target.value)}
                        className="w-full rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(design.referralBonus)}
                      onChange={(e) => update("referralBonus", e.target.checked)}
                      className="h-4 w-4 accent-brand"
                    />
                    Enable “Refer a friend (+1 stamp)” WhatsApp button
                  </label>
                </div>
                )}
              </div>
            )}

            {/* SECURITY TAB */}
            {tab === "security" && (
              <div className="space-y-4">
                <div className="rounded-xl border border-line bg-surface-muted/50 p-4">
                  <h2 className="text-sm font-bold text-ink">
                    Optional 4-digit staff PIN
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    When enabled, staff must enter this PIN on the scanner
                    before updating cards. Leave blank for faster counter demos.
                  </p>
                </div>

                {hasExistingPin && !clearPin && (
                  <div className="flex items-center justify-between rounded-xl border-2 border-brand bg-surface px-3.5 py-2.5 text-xs font-semibold text-ink">
                    <span>PIN protection is enabled.</span>
                    <button
                      type="button"
                      onClick={() => setClearPin(true)}
                      className="font-bold text-brand underline hover:text-ink"
                    >
                      Disable PIN
                    </button>
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-ink">
                    {hasExistingPin && !clearPin
                      ? "Set new 4-digit PIN (optional)"
                      : "4-digit staff PIN"}
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={staffPin}
                    onChange={(e) => {
                      const onlyDigits = e.target.value
                        .replace(/\D/g, "")
                        .slice(0, 4);
                      setStaffPin(onlyDigits);
                      if (onlyDigits) setClearPin(false);
                    }}
                    placeholder="1234"
                    className="w-40 rounded-xl border border-line bg-surface px-3 py-2 font-mono text-base tracking-[0.4em] text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Sticky Footer Action */}
          <div className="border-t-2 border-ink bg-background p-4 space-y-2">
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="pressable inline-flex w-full items-center justify-center gap-2 border-2 border-ink bg-brand px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-surface hover:bg-ink disabled:opacity-60"
            >
              {saving ? (
                <LoaderIcon corner="sharp" size={16} className="animate-spin" />
              ) : (
                <SaveIcon corner="sharp" size={16} />
              )}
              {editId
                ? "Save changes"
                : signedIn === false
                  ? "Sign in to publish"
                  : "Publish program"}
            </button>
            {!editId && signedIn === false ? (
              <p className="text-center text-xs font-medium text-ink/70">
                Your draft stays saved in this browser so you can publish right
                after signing in.
              </p>
            ) : !editId && draftSavedAt ? (
              <p className="text-center text-xs font-medium text-ink-muted">
                Auto-saved draft at {draftSavedAt}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {/* Right: Sticky Live Preview */}
      <div className="lg:col-span-6 xl:col-span-7">
        <div className="lg:sticky lg:top-24 border-2 border-ink bg-surface p-6 sm:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-poster text-base uppercase tracking-tight text-ink">
                Live preview
                <span className="ml-2 border border-ink/25 bg-background px-2 py-0.5 font-sans text-xs font-bold text-ink capitalize">
                  {programType === "punch"
                    ? "Punch pass"
                    : programType === "points"
                      ? "Points card"
                      : "Stamp card"}
                </span>
              </p>
              <p className="font-mono text-xs text-ink-muted">
                {previewSizeSpec.shortLabel} · {previewSizeSpec.widthPx} ×{" "}
                {previewSizeSpec.heightPx} px (300 DPI) ·{" "}
                {previewSizeSpec.mmLabel}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-line bg-surface p-0.5">
                <button
                  type="button"
                  disabled={past.length === 0}
                  onClick={handleUndo}
                  aria-label="Undo last change"
                  title="Undo (Ctrl+Z)"
                  className="pressable rounded-lg p-1.5 text-ink hover:bg-surface-muted disabled:opacity-35"
                >
                  <UndoIcon corner="sharp" size={14} />
                </button>
                <button
                  type="button"
                  disabled={future.length === 0}
                  onClick={handleRedo}
                  aria-label="Redo change"
                  title="Redo (Ctrl+Shift+Z)"
                  className="pressable rounded-lg p-1.5 text-ink hover:bg-surface-muted disabled:opacity-35"
                >
                  <RedoIcon corner="sharp" size={14} />
                </button>
              </div>

              <button
                type="button"
                aria-pressed={showPrintGuides}
                onClick={() => setShowPrintGuides((v) => !v)}
                className={`pressable inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                  showPrintGuides
                    ? "border-2 border-brand bg-brand text-white"
                    : "border-line bg-surface text-ink-muted hover:text-ink"
                }`}
              >
                <RulerIcon corner="sharp" size={14} />
                Guides
              </button>

              <div className="inline-flex rounded-xl border border-line bg-surface p-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewSide("front")}
                  className={`pressable rounded-lg px-3 py-1 text-xs font-bold ${
                    previewSide === "front"
                      ? "bg-ink text-white"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  Front
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewSide("back")}
                  className={`pressable rounded-lg px-3 py-1 text-xs font-bold ${
                    previewSide === "back"
                      ? "bg-ink text-white"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  Back
                </button>
              </div>
            </div>
          </div>

          <div className="mx-auto max-w-xl">
            <LoyaltyCardFlip
              design={design}
              side={previewSide}
              filledStamps={Math.min(previewStamps, previewGoal)}
              qrValue={qrPreviewUrl}
              showPrintGuides={showPrintGuides}
              onStampClick={
                programType === "points"
                  ? undefined
                  : (idx) => {
                      setPreviewSide("front");
                      setPreviewStamps((prev) =>
                        idx + 1 === prev ? idx : idx + 1
                      );
                    }
              }
            />
          </div>

          {/* Preview Balance Slider */}
          <div className="mx-auto mt-6 max-w-xl border-2 border-ink/15 bg-background p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3 flex-1">
              <span className="text-xs font-bold text-ink whitespace-nowrap">
                {programType === "points"
                  ? "Preview points"
                  : programType === "punch"
                    ? "Sessions used"
                    : "Preview stamps"}
              </span>
              <input
                type="range"
                min={0}
                max={previewGoal}
                step={programType === "points" ? 5 : 1}
                value={Math.min(previewStamps, previewGoal)}
                onChange={(e) => {
                  setPreviewStamps(Number(e.target.value));
                  setPreviewSide("front");
                }}
                className="flex-1 accent-brand"
              />
              <span className="font-mono text-xs font-bold text-ink-muted w-14 text-right tabular-nums">
                {Math.min(previewStamps, previewGoal)}/{previewGoal}
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                setPreviewSide((s) => (s === "front" ? "back" : "front"))
              }
              className="pressable inline-flex items-center justify-center gap-1.5 rounded-lg border border-line bg-surface-muted px-3 py-1.5 text-xs font-semibold text-ink hover:bg-line/70"
            >
              <RotateCcwIcon corner="sharp" size={14} />
              Flip card
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
