"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function HomeMotion({ children }: { children: React.ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // 1. Crisp hero lockup entrance (safe initial opacity so SSR never flashes blank)
        const heroTl = gsap.timeline({
          defaults: { ease: "power3.out", duration: 0.65 },
        });

        heroTl
          .from("[data-gsap='hero-word']", {
            y: 18,
            opacity: 0.85,
            stagger: 0.06,
            clearProps: "transform",
          })
          .from(
            "[data-gsap='hero-ribbon']",
            {
              x: -28,
              opacity: 0.9,
              duration: 0.7,
              clearProps: "transform",
            },
            "-=0.5"
          )
          .from(
            "[data-gsap='hero-mascot']",
            {
              y: 22,
              scale: 0.93,
              opacity: 0.9,
              duration: 0.6,
              ease: "back.out(1.4)",
              stagger: 0.07,
              clearProps: "transform",
            },
            "-=0.45"
          );

        // 2. Subtle scroll-linked parallax depth on hero mascots
        gsap.to("[data-gsap='hero-mascot-wrap-0']", {
          y: -14,
          ease: "none",
          scrollTrigger: {
            trigger: "[data-gsap='hero-section']",
            start: "top top",
            end: "bottom top",
            scrub: 0.8,
          },
        });
        gsap.to("[data-gsap='hero-mascot-wrap-1']", {
          y: -26,
          ease: "none",
          scrollTrigger: {
            trigger: "[data-gsap='hero-section']",
            start: "top top",
            end: "bottom top",
            scrub: 0.8,
          },
        });
        gsap.to("[data-gsap='hero-mascot-wrap-2']", {
          y: -18,
          ease: "none",
          scrollTrigger: {
            trigger: "[data-gsap='hero-section']",
            start: "top top",
            end: "bottom top",
            scrub: 0.8,
          },
        });

        // 3. Printer mascot gentle glide + stacked feature titles reveal once
        gsap.fromTo(
          "[data-gsap='printer-mascot']",
          { y: 20, rotation: -5 },
          {
            y: -12,
            rotation: 0,
            ease: "none",
            scrollTrigger: {
              trigger: "[data-gsap='features-section']",
              start: "top 85%",
              end: "bottom 20%",
              scrub: 0.8,
            },
          }
        );

        gsap.from("[data-gsap='feature-item']", {
          y: 16,
          opacity: 0.25,
          duration: 0.45,
          ease: "power2.out",
          stagger: 0.055,
          clearProps: "transform",
          scrollTrigger: {
            trigger: "[data-gsap='features-list']",
            start: "top 85%",
            once: true,
          },
        });

        // 4. Peeking smartphone mascot leans gently toward the starter box
        gsap.fromTo(
          "[data-gsap='starter-mascot']",
          { x: 22, y: 12, rotation: 8 },
          {
            x: 0,
            y: 0,
            rotation: 6,
            ease: "none",
            scrollTrigger: {
              trigger: "[data-gsap='starter-section']",
              start: "top 88%",
              end: "center 55%",
              scrub: 0.8,
            },
          }
        );

        // 5. Subtle tactile wave stagger on the bottom 4 mascots
        gsap.from("[data-gsap='bottom-mascot']", {
          y: 22,
          scale: 0.94,
          duration: 0.55,
          ease: "back.out(1.3)",
          stagger: 0.07,
          clearProps: "transform",
          scrollTrigger: {
            trigger: "[data-gsap='bottom-mascots']",
            start: "top 92%",
            once: true,
          },
        });
      });

      return () => mm.revert();
    },
    { scope: rootRef }
  );

  return (
    <div ref={rootRef} className="flex-1">
      {children}
    </div>
  );
}
