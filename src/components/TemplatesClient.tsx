"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { RotateCcwIcon, SearchIcon } from "@uv-foundry/icons-react";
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
      <div className="mb-6 flex flex-col gap-4 border-y-2 border-ink/15 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-ink/70" aria-live="polite">
            Showing {filtered.length} of {CARD_TEMPLATES.length} templates
          </p>

          <div className="relative w-full sm:w-80 shrink-0">
            <SearchIcon corner="sharp" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/55" />
            <label htmlFor="template-search" className="sr-only">
              Search templates
            </label>
            <input
              id="template-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by business or reward"
              className="w-full border-2 border-ink bg-surface py-2 pl-9 pr-3 text-xs font-semibold text-ink placeholder:text-ink/45 focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter templates by category">
          {(["All", ...BUSINESS_CATEGORIES] as const).map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(cat)}
                className={`pressable border px-2.5 py-1.5 text-xs font-bold ${
                  active
                    ? "border-ink bg-ink text-surface"
                    : "border-ink/25 bg-surface text-ink hover:border-ink hover:bg-background"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="border-2 border-dashed border-ink/35 bg-surface p-12 text-center">
          <p className="font-poster text-xl text-ink">
            No templates match &ldquo;{query}&rdquo;
          </p>
          <p className="mt-1 text-sm text-ink/70">
            Clear the filter or start with a blank custom card.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCategory("All");
                setQuery("");
              }}
              className="pressable border-2 border-ink bg-surface px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-ink hover:bg-background"
            >
              Reset filters
            </button>
            <Link
              href="/builder"
              className="pressable border-2 border-ink bg-brand px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-surface hover:bg-ink"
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
                className="flex flex-col border-2 border-ink bg-surface p-4 transition-transform duration-200 hover:-translate-y-0.5"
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
                      <h2 className="font-poster text-lg leading-tight tracking-tight text-ink">
                        {tpl.name}
                      </h2>
                      <p className="mt-0.5 text-xs font-bold uppercase tracking-wider text-ink/60">
                        {tpl.category}
                      </p>
                    </div>
                    <span className="border border-ink/25 bg-background px-2 py-0.5 font-mono text-xs font-bold text-ink shrink-0">
                      {tpl.design.programType === "points"
                        ? `${tpl.design.targetPoints || 100} pts`
                        : tpl.design.programType === "punch"
                          ? `${tpl.design.stampsRequired} sessions`
                          : `${tpl.design.stampsRequired} stamps`}
                    </span>
                  </div>

                  <p className="mt-2.5 flex-1 text-xs leading-relaxed text-ink/75">
                    {tpl.description}
                  </p>

                  <div className="mt-4 flex items-center gap-2 pt-3 border-t border-ink/15">
                    <Link
                      href={`/builder?template=${tpl.id}`}
                      className="pressable flex-1 inline-flex items-center justify-center border-2 border-ink bg-brand px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider text-surface hover:bg-ink"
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
                      className="pressable inline-flex items-center gap-1 border-2 border-ink bg-surface px-3 py-2 text-xs font-extrabold uppercase tracking-wider text-ink hover:bg-ink hover:text-surface"
                    >
                      <RotateCcwIcon corner="sharp" size={14} />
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
