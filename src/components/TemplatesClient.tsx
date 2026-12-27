"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { RotateCcw, Search } from "lucide-react";
import { LoyaltyCardFace } from "@/components/LoyaltyCardPreview";
import { BUSINESS_CATEGORIES, CARD_TEMPLATES } from "@/lib/templates";
import { type BusinessCategory } from "@/lib/types";

export function TemplatesClient() {
  const [category, setCategory] = useState<BusinessCategory | "All">("All");
  const [query, setQuery] = useState("");
  const [showBackId, setShowBackId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return CARD_TEMPLATES.filter((tpl) => {
      const matchCat = category === "All" || tpl.category === category;
      const q = query.trim().toLowerCase();
      const matchQuery =
        !q ||
        tpl.name.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        tpl.design.rewardTitle.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [category, query]);

  return (
    <div>
      {/* Filter Toolbar */}
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter templates by category">
          {(["All", ...BUSINESS_CATEGORIES] as const).map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(cat)}
                className={`pressable rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  active
                    ? "bg-ink text-white"
                    : "border border-line bg-surface text-ink-muted hover:text-ink hover:bg-surface-muted"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <label htmlFor="template-search" className="sr-only">
            Search templates
          </label>
          <input
            id="template-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by business or reward"
            className="w-full rounded-lg border border-line bg-surface py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted/75 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>
      </div>

      {/* Results count */}
      <p className="mb-4 text-xs font-medium text-ink-muted" aria-live="polite">
        Showing {filtered.length} of {CARD_TEMPLATES.length} templates
      </p>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-surface p-12 text-center">
          <p className="text-base font-bold text-ink">
            No templates match &ldquo;{query}&rdquo;
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            Clear the filter or start with a blank custom card.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCategory("All");
                setQuery("");
              }}
              className="pressable rounded-lg border border-line bg-surface-muted px-4 py-2 text-sm font-semibold text-ink hover:bg-line/70"
            >
              Reset filters
            </button>
            <Link
              href="/builder"
              className="pressable rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white hover:bg-brand-dark"
            >
              Create a card
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tpl) => {
            const isBack = showBackId === tpl.id;
            return (
              <article
                key={tpl.id}
                className="hover-lift surface-card flex flex-col rounded-2xl p-4"
              >
                <LoyaltyCardFace
                  design={tpl.design}
                  side={isBack ? "back" : "front"}
                  filledStamps={
                    tpl.design.programType === "points"
                      ? Math.round((tpl.design.targetPoints || 100) * 0.6)
                      : Math.min(4, tpl.design.stampsRequired - 1)
                  }
                  qrValue={`https://stampkit.app/join/${tpl.id}`}
                  compact
                />

                <div className="mt-4 flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-bold text-ink">{tpl.name}</h2>
                      <p className="text-xs font-medium text-ink-muted">
                        {tpl.category}
                      </p>
                    </div>
                    <span className="rounded-md bg-surface-muted px-2 py-0.5 font-mono text-[11px] font-semibold text-ink-muted shrink-0">
                      {tpl.design.programType === "points"
                        ? `${tpl.design.targetPoints || 100} pts`
                        : tpl.design.programType === "punch"
                          ? `${tpl.design.stampsRequired} sessions`
                          : `${tpl.design.stampsRequired} stamps`}
                    </span>
                  </div>

                  <p className="mt-2 flex-1 text-xs leading-relaxed text-ink-muted">
                    {tpl.description}
                  </p>

                  <div className="mt-4 flex items-center gap-2 pt-3 border-t border-line/70">
                    <Link
                      href={`/builder?template=${tpl.id}`}
                      className="pressable flex-1 inline-flex items-center justify-center rounded-lg bg-ink px-3.5 py-2 text-xs font-bold text-white hover:bg-brand"
                    >
                      Use template
                    </Link>
                    <button
                      type="button"
                      onClick={() => setShowBackId(isBack ? null : tpl.id)}
                      aria-label={
                        isBack
                          ? `Show front of ${tpl.name}`
                          : `Show QR back of ${tpl.name}`
                      }
                      className="pressable inline-flex items-center gap-1 rounded-lg border border-line bg-surface-muted px-3 py-2 text-xs font-semibold text-ink hover:bg-line/70"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {isBack ? "Front" : "Back"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
