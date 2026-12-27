"use client";

import { useMemo } from "react";
import {
  type CustomerCard,
  type PublicProgram,
  type StampEvent,
} from "@/lib/types";
import { getProgramGoal, getProgramUnitNoun } from "@/lib/utils";

interface ProgramAnalyticsProps {
  program: PublicProgram;
  cards: CustomerCard[];
  events: StampEvent[];
}

export function ProgramAnalytics({
  program,
  cards,
  events,
}: ProgramAnalyticsProps) {
  const goal = getProgramGoal(program);
  const unitPlural = getProgramUnitNoun(program.programType, true);

  const metrics = useMemo(() => {
    const activeMembers = cards.filter(
      (c) => c.isClaimed !== false || c.lifetimeStamps > 0
    );
    const repeatCount = activeMembers.filter(
      (c) => c.lifetimeStamps >= 2 || c.rewardsRedeemed > 0
    ).length;
    const repeatRate =
      activeMembers.length > 0
        ? Math.round((repeatCount / activeMembers.length) * 100)
        : 0;

    const oneAwayCount =
      program.programType === "points"
        ? activeMembers.filter(
            (c) => c.stamps > 0 && c.stamps < goal && goal - c.stamps <= 10
          ).length
        : activeMembers.filter((c) => c.stamps === goal - 1).length;

    // Peak day & hour across real stamp/redeem events
    const dayHourCounts = new Map<string, number>();
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    for (const ev of events) {
      if (ev.type !== "stamp" && ev.type !== "redeem") continue;
      const d = new Date(ev.createdAt);
      const key = `${d.getDay()}-${d.getHours()}`;
      dayHourCounts.set(key, (dayHourCounts.get(key) || 0) + 1);
    }
    let peakLabel = "—";
    let peakMax = 0;
    for (const [key, count] of dayHourCounts.entries()) {
      if (count > peakMax) {
        peakMax = count;
        const [dayIdx, hrStr] = key.split("-");
        const hr = Number(hrStr);
        const hr12 = hr % 12 === 0 ? 12 : hr % 12;
        const suffix = hr < 12 ? "AM" : "PM";
        peakLabel = `${days[Number(dayIdx)]} · ${hr12} ${suffix}`;
      }
    }

    const avgProgress =
      activeMembers.length > 0
        ? Math.round(
            (activeMembers.reduce(
              (sum, c) => sum + Math.min(1, c.stamps / Math.max(1, goal)),
              0
            ) /
              activeMembers.length) *
              100
          )
        : 0;

    const printedCards = cards.filter((c) => c.source === "print");
    const claimedPrintCount = printedCards.filter(
      (c) => c.isClaimed !== false
    ).length;
    const claimRate =
      printedCards.length > 0
        ? Math.round((claimedPrintCount / printedCards.length) * 100)
        : null;

    // 14-day bucketed activity chart
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const buckets: {
      key: string;
      label: string;
      shortDate: string;
      stamps: number;
      redeems: number;
      joins: number;
    }[] = [];

    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      buckets.push({
        key,
        label: d.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        shortDate: String(d.getDate()),
        stamps: 0,
        redeems: 0,
        joins: 0,
      });
    }

    const byKey = new Map(buckets.map((b) => [b.key, b]));
    let total14DayStamps = 0;
    let total14DayRedeems = 0;

    for (const ev of events) {
      const d = new Date(ev.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const bucket = byKey.get(key);
      if (!bucket) continue;
      if (ev.type === "stamp") {
        bucket.stamps += Math.max(0, ev.delta);
        total14DayStamps += Math.max(0, ev.delta);
      } else if (ev.type === "redeem") {
        bucket.redeems += 1;
        total14DayRedeems += 1;
      } else if (ev.type === "join" || ev.type === "claim") {
        bucket.joins += 1;
      }
    }

    const maxBar = Math.max(
      1,
      ...buckets.map((b) => b.stamps + b.redeems + b.joins)
    );

    return {
      activeCount: activeMembers.length,
      repeatCount,
      repeatRate,
      oneAwayCount,
      peakLabel,
      avgProgress,
      printedTotal: printedCards.length,
      claimedPrintCount,
      claimRate,
      buckets,
      maxBar,
      total14DayStamps,
      total14DayRedeems,
    };
  }, [cards, events, goal, program.programType]);

  return (
    <section
      aria-label="Program analytics"
      className="rounded-2xl border border-line bg-surface p-6"
    >
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-base font-extrabold text-ink">
            14-day activity &amp; retention
          </h2>
          <p className="text-xs text-ink-muted">
            {metrics.total14DayStamps} {unitPlural} issued and{" "}
            {metrics.total14DayRedeems} reward
            {metrics.total14DayRedeems === 1 ? "" : "s"} redeemed in the last 14
            days
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-brand" />
            {program.programType === "points"
              ? "Points"
              : program.programType === "punch"
                ? "Check-ins"
                : "Stamps"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-ink" />
            {program.programType === "punch" ? "Renewals" : "Redeems"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-ink/25" />
            Joins / claims
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
        {/* Bar Chart */}
        <div className="lg:col-span-8">
          <div className="flex h-36 items-end justify-between gap-1.5 border-b border-line pb-2 px-1">
            {metrics.buckets.map((b) => {
              const total = b.stamps + b.redeems + b.joins;
              const stampsH = (b.stamps / metrics.maxBar) * 100;
              const redeemH = (b.redeems / metrics.maxBar) * 100;
              const joinH = (b.joins / metrics.maxBar) * 100;
              const titleText = `${b.label}: ${b.stamps} ${unitPlural}, ${b.redeems} redeem(s), ${b.joins} join/claim(s)`;
              return (
                <div
                  key={b.key}
                  className="group relative flex h-full flex-1 flex-col items-center justify-end"
                  title={titleText}
                >
                  {total > 0 ? (
                    <div className="flex w-full max-w-[26px] flex-col-reverse overflow-hidden rounded-t-sm">
                      {b.stamps > 0 && (
                        <div
                          className="w-full bg-brand transition-[height] duration-200"
                          style={{ height: `${Math.max(8, stampsH * 1.1)}px` }}
                        />
                      )}
                      {b.redeems > 0 && (
                        <div
                          className="w-full bg-ink transition-[height] duration-200"
                          style={{ height: `${Math.max(8, redeemH * 1.1)}px` }}
                        />
                      )}
                      {b.joins > 0 && (
                        <div
                          className="w-full bg-ink/25 transition-[height] duration-200"
                          style={{ height: `${Math.max(6, joinH * 1.1)}px` }}
                        />
                      )}
                    </div>
                  ) : (
                    <div className="h-[3px] w-full max-w-[26px] rounded-full bg-surface-muted" />
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-1.5 flex items-center justify-between px-1 font-mono text-[10px] text-ink-muted">
            {metrics.buckets.map((b, idx) => (
              <span
                key={b.key}
                className="flex-1 text-center"
              >
                {idx % 2 === 0 || idx === metrics.buckets.length - 1
                  ? b.shortDate
                  : ""}
              </span>
            ))}
          </div>
        </div>

        {/* Paired Retention Rates */}
        <dl className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-3 border-t border-line pt-4 lg:border-t-0 lg:border-l lg:pl-6 lg:pt-0">
          <div>
            <dt className="text-[11px] font-medium text-ink-muted">
              Repeat member rate
            </dt>
            <dd className="flex items-baseline gap-2">
              <span className="text-xl font-extrabold text-ink tabular-nums">
                {metrics.repeatRate}%
              </span>
              <span className="text-[11px] text-ink-muted">
                {metrics.repeatCount} of {metrics.activeCount}
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium text-ink-muted">
              Avg progress to reward
            </dt>
            <dd className="flex items-baseline gap-2">
              <span className="text-xl font-extrabold text-ink tabular-nums">
                {metrics.avgProgress}%
              </span>
              <span className="text-[11px] text-ink-muted">
                of {goal} {unitPlural}
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium text-ink-muted">
              {program.programType === "points"
                ? "Almost at reward"
                : "One stamp away"}
            </dt>
            <dd className="flex items-baseline gap-2">
              <span className="text-xl font-extrabold text-brand tabular-nums">
                {metrics.oneAwayCount}
              </span>
              <span className="text-[11px] text-ink-muted">
                ready to nudge
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium text-ink-muted">
              Most active time
            </dt>
            <dd className="text-base font-extrabold text-ink">
              {metrics.peakLabel}
            </dd>
          </div>
          {metrics.claimRate !== null && (
            <div className="col-span-2 lg:col-span-1">
              <dt className="text-[11px] font-medium text-ink-muted">
                Printed batch claim rate
              </dt>
              <dd className="flex items-baseline gap-2">
                <span className="text-xl font-extrabold text-success tabular-nums">
                  {metrics.claimRate}%
                </span>
                <span className="text-[11px] text-ink-muted">
                  {metrics.claimedPrintCount} of {metrics.printedTotal} cards
                </span>
              </dd>
            </div>
          )}
        </dl>
      </div>
    </section>
  );
}
