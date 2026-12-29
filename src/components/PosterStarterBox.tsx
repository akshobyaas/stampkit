"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { type ProgramType } from "@/lib/types";

export function PosterStarterBox() {
  const router = useRouter();
  const [businessName, setBusinessName] = useState("");
  const [cardType, setCardType] = useState<ProgramType>("stamp");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (businessName.trim()) params.set("name", businessName.trim());
    if (cardType !== "stamp") params.set("type", cardType);
    const qs = params.toString();
    router.push(qs ? `/builder?${qs}` : "/builder");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="relative z-10 mx-auto w-full max-w-md border-2 border-ink border-t-[6px] border-t-brand bg-surface p-6 sm:p-8 text-center"
    >
      <p className="text-xs font-bold text-brand">
        Free to start · No app required
      </p>
      <h2 className="mt-2 font-poster text-2xl sm:text-3xl leading-[1.32] tracking-tight text-ink">
        Build your
        <br />
        loyalty card
      </h2>
      <p className="mt-2.5 text-xs leading-relaxed text-ink/70">
        Type your shop name and pick a card type to open the studio with your
        first draft ready to print or scan.
      </p>

      <div className="mt-5 space-y-3">
        <label htmlFor="poster-shop-name" className="sr-only">
          Business name
        </label>
        <input
          id="poster-shop-name"
          type="text"
          value={businessName}
          onChange={(e) => setBusinessName(e.target.value)}
          placeholder="Your shop name"
          maxLength={60}
          className="w-full border border-ink/35 bg-surface px-4 py-3 text-center text-sm font-semibold text-ink placeholder:text-ink/45 focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
        />

        <div
          className="grid grid-cols-3 gap-2"
          role="group"
          aria-label="Choose card type"
        >
          {(
            [
              ["stamp", "Stamp"],
              ["points", "Points"],
              ["punch", "Punch"],
            ] as const
          ).map(([id, label]) => {
            const active = cardType === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => setCardType(id)}
                className={`pressable border py-2 text-xs font-semibold ${
                  active
                    ? "border-brand bg-brand text-surface"
                    : "border-ink/25 bg-surface text-ink hover:bg-background active:bg-brand active:text-surface"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <button
          type="submit"
          className="pressable w-full bg-brand py-3.5 text-xs font-bold text-surface hover:bg-ink"
        >
          Open card studio
        </button>
      </div>
    </form>
  );
}
