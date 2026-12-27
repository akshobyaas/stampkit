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
      className="relative z-10 mx-auto w-full max-w-md border-2 border-ink bg-surface p-6 sm:p-8 text-center"
    >
      <p className="text-[11px] font-semibold text-ink/70">
        Free to start · No app required
      </p>
      <h2 className="mt-1.5 font-poster text-3xl sm:text-4xl uppercase leading-[0.95] tracking-tight text-ink">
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
          placeholder="YOUR SHOP NAME"
          maxLength={60}
          className="w-full border-2 border-ink bg-surface px-4 py-3 text-center text-xs font-bold uppercase tracking-wider text-ink placeholder:text-ink/45 focus:border-brand focus:outline-none"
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
                className={`pressable border-2 border-ink py-2 text-[11px] font-bold uppercase tracking-wider ${
                  active
                    ? "bg-brand text-surface"
                    : "bg-surface text-ink hover:bg-background active:bg-brand active:text-surface"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <button
          type="submit"
          className="pressable w-full border-2 border-ink bg-ink py-3.5 text-xs font-extrabold uppercase tracking-[0.14em] text-surface hover:bg-brand"
        >
          Open card studio
        </button>
      </div>
    </form>
  );
}
