"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

function spawnInkRipple(el: HTMLElement, color = "#B81104") {
  const rect = el.getBoundingClientRect();
  const ring = document.createElement("span");
  ring.setAttribute("aria-hidden", "true");
  Object.assign(ring.style, {
    position: "fixed",
    left: `${rect.left + rect.width / 2}px`,
    top: `${rect.top + rect.height * 0.72}px`,
    width: "26px",
    height: "26px",
    marginLeft: "-13px",
    marginTop: "-13px",
    borderRadius: "9999px",
    border: `3px solid ${color}`,
    pointerEvents: "none",
    zIndex: "50",
    opacity: "0.9",
  });
  document.body.appendChild(ring);
  gsap.to(ring, {
    scale: 3.4,
    opacity: 0,
    duration: 0.55,
    ease: "power2.out",
    onComplete: () => ring.remove(),
  });
}

function playMascotAction(el: HTMLElement, role: string) {
  gsap.killTweensOf(el, "y,scale,scaleX,scaleY,rotation");

  if (role === "stamp") {
    // Real rubber-stamp windup -> slam down -> ink ring -> spring back
    const tl = gsap.timeline({ defaults: { overwrite: "auto" } });
    tl.to(el, { y: -20, scale: 1.08, rotation: -4, duration: 0.14, ease: "power2.out" })
      .to(el, {
        y: 8,
        scaleX: 1.1,
        scaleY: 0.84,
        rotation: 0,
        duration: 0.08,
        ease: "power3.in",
        onComplete: () => spawnInkRipple(el, "#B81104"),
      })
      .to(el, {
        y: 0,
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
        duration: 0.42,
        ease: "elastic.out(1.2, 0.45)",
      });
    return;
  }

  if (role === "scanner") {
    // Playful smartphone QR-scan wiggle + flash ring
    const tl = gsap.timeline({ defaults: { overwrite: "auto" } });
    tl.to(el, {
      scale: 1.1,
      y: -12,
      rotation: -10,
      duration: 0.12,
      ease: "power2.out",
      onComplete: () => spawnInkRipple(el, "#141615"),
    })
      .to(el, { rotation: 10, duration: 0.1, ease: "sine.inOut" })
      .to(el, { rotation: -6, duration: 0.09, ease: "sine.inOut" })
      .to(el, {
        rotation: 0,
        scale: 1,
        y: 0,
        duration: 0.35,
        ease: "elastic.out(1, 0.5)",
      });
    return;
  }

  if (role === "printer") {
    // Cute mini-printer feed jiggle
    const tl = gsap.timeline({ defaults: { overwrite: "auto" } });
    tl.to(el, { scaleX: 1.08, scaleY: 0.9, y: 4, duration: 0.09, ease: "power2.in" })
      .to(el, {
        scaleX: 0.95,
        scaleY: 1.08,
        y: -16,
        rotation: -5,
        duration: 0.14,
        ease: "power2.out",
      })
      .to(el, {
        scaleX: 1,
        scaleY: 1,
        y: 0,
        rotation: 0,
        duration: 0.4,
        ease: "back.out(2)",
      });
    return;
  }

  // Default: punch card happy spin-hop
  const tl = gsap.timeline({ defaults: { overwrite: "auto" } });
  tl.to(el, {
    y: -22,
    scale: 1.09,
    rotation: 10,
    duration: 0.18,
    ease: "power2.out",
  }).to(el, {
    y: 0,
    scale: 1,
    rotation: -3,
    duration: 0.42,
    ease: "bounce.out",
  });
}

export function HomeMotion({ children }: { children: React.ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    (_ctx, contextSafe) => {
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

        // 2. Subtle scroll-linked parallax depth on hero mascot wrappers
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
          "[data-gsap='printer-mascot-wrap']",
          { y: 20, rotation: -4 },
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
          "[data-gsap='starter-mascot-wrap']",
          { x: 22, y: 12, rotation: 8 },
          {
            x: 0,
            y: 0,
            rotation: 4,
            ease: "none",
            scrollTrigger: {
              trigger: "[data-gsap='starter-section']",
              start: "top 88%",
              end: "center 55%",
              scrub: 0.8,
            },
          }
        );

        // 5. Subtle wave stagger on bottom 4 mascot wrappers
        gsap.from("[data-gsap='bottom-mascot-wrap']", {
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

        // 6. Click/tap personality actions for every interactive mascot
        const interactiveMascots = gsap.utils.toArray<HTMLElement>(
          "[data-mascot-role]"
        );
        const cleanups: (() => void)[] = [];

        interactiveMascots.forEach((el) => {
          const role = el.getAttribute("data-mascot-role") || "card";
          const onClick = contextSafe!(() => playMascotAction(el, role));
          el.addEventListener("click", onClick);
          cleanups.push(() => el.removeEventListener("click", onClick));
        });

        // 7. Smooth cursor-tracking tilt & drift using gsap.quickTo() (desktop fine pointers only)
        if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
          const trackers = interactiveMascots.map((el) => ({
            el,
            xTo: gsap.quickTo(el, "x", { duration: 0.45, ease: "power3.out" }),
            yTo: gsap.quickTo(el, "y", { duration: 0.45, ease: "power3.out" }),
            rotTo: gsap.quickTo(el, "rotation", {
              duration: 0.45,
              ease: "power3.out",
            }),
          }));

          const onPointerMove = contextSafe!((e: PointerEvent) => {
            const cx = e.clientX;
            const cy = e.clientY;
            for (let i = 0; i < trackers.length; i++) {
              const t = trackers[i];
              const rect = t.el.getBoundingClientRect();
              // Skip off-screen mascots for maximum 60fps efficiency
              if (rect.bottom < -120 || rect.top > window.innerHeight + 120) {
                continue;
              }
              const dx = cx - (rect.left + rect.width / 2);
              const dy = cy - (rect.top + rect.height / 2);
              const dist = Math.hypot(dx, dy) || 1;
              const pull = Math.min(1, 240 / Math.max(dist, 120));
              const maxMove = 10;
              const nx = (dx / Math.max(window.innerWidth * 0.45, 220)) * maxMove * pull;
              const ny = (dy / Math.max(window.innerHeight * 0.45, 220)) * 7 * pull;
              const rot = Math.max(-7, Math.min(7, (dx / 180) * 5 * pull));

              t.xTo(nx);
              t.yTo(ny);
              t.rotTo(rot);
            }
          });

          const onPointerLeave = contextSafe!(() => {
            for (const t of trackers) {
              t.xTo(0);
              t.yTo(0);
              t.rotTo(0);
            }
          });

          window.addEventListener("pointermove", onPointerMove, { passive: true });
          document.addEventListener("mouseleave", onPointerLeave);
          cleanups.push(() => {
            window.removeEventListener("pointermove", onPointerMove);
            document.removeEventListener("mouseleave", onPointerLeave);
          });
        }

        return () => {
          cleanups.forEach((fn) => fn());
        };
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
