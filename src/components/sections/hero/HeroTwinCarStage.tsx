import { motion, useReducedMotion } from "motion/react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { pickFor, useCarDuo } from "@/components/kit/carDuo";

const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

type HeroCopy = { title: string; titleMuted?: string; description?: string };

type HeroTwinCarStageProps = {
  cars?: HeroCopy[];
  primaryButton?: { text: string; href: string };
  secondaryButton?: { text: string; href: string };
  scrollLabel?: string;
  className?: string;
};

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const SOFT: [number, number, number, number] = [0.2, 0.7, 0.2, 1];

export default function HeroTwinCarStage({
  cars = [
    { title: "INVISIBLE ARMOR", titleMuted: "UP TO 15 YEARS", description: "Multi-layer TPU paint protection film, made in XO factories with premium raw materials and a warranty of up to 15 years." },
    { title: "INVISIBLE ARMOR", titleMuted: "UP TO 15 YEARS", description: "Multi-layer TPU paint protection film, made in XO factories with premium raw materials and a warranty of up to 15 years." },
  ],
  primaryButton = { text: "Find a dealer", href: "/network" },
  secondaryButton = { text: "Explore the film", href: "#process" },
  scrollLabel = "Scroll",
  className,
}: HeroTwinCarStageProps) {
  const reduce = useReducedMotion();
  const { car, lit } = useCarDuo();
  const copy = pickFor(cars, car);
  const shown = lit || !!reduce;

  return (
    <section aria-label={copy ? `${copy.title} ${copy.titleMuted ?? ""}`.trim() : "Hero"} data-car-copy className={cn("relative h-[190vh]", className)}>
      <div data-car-pose="hero" aria-hidden="true" className="pointer-events-none absolute left-0 top-[50vh] size-px" />
      <div data-car-pose="heroOut" aria-hidden="true" className="pointer-events-none absolute left-0 top-[90%] size-px" />
      <div className="sticky top-0 flex h-svh items-end pb-[9vh]">
        <div className="mx-auto flex w-[var(--container)] flex-col items-start gap-[1.375rem] lg:flex-row lg:items-end lg:justify-between lg:gap-[1.875rem]">
          <h1 className="text-[length:var(--text-display)] text-[#0c0c0c]">
            <div className="block overflow-hidden pb-[0.04em]">
              <motion.div initial={reduce ? false : { y: "105%" }} animate={{ y: shown ? "0%" : "105%" }} transition={{ duration: 1.3, ease: EASE }} className="block">
                {copy?.title}
              </motion.div>
            </div>
            {copy?.titleMuted && (
              <div className="block overflow-hidden pb-[0.04em]">
                <motion.div initial={reduce ? false : { y: "105%" }} animate={{ y: shown ? "0%" : "105%" }} transition={{ duration: 1.3, ease: EASE, delay: 0.12 }} className="block text-[#E11D2A]">
                  {copy.titleMuted}
                </motion.div>
              </div>
            )}
          </h1>
          <motion.div initial={reduce ? false : { opacity: 0 }} animate={{ opacity: shown ? 1 : 0 }} transition={{ duration: 1.2, ease: SOFT }} className="grid justify-items-start gap-[1.375rem] lg:justify-items-end lg:text-right">
            {copy?.description && (
              <p className="max-w-[18.125rem] text-[length:var(--text-small)] leading-[1.6] text-[#0c0c0c]">
                Multi-layer TPU paint protection film, made in X<span className="text-[#E11D2A]">O</span> factories with premium raw materials and a warranty of up to 15 years.
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              {primaryButton && (
                <a
                  href={primaryButton.href}
                  className="btn-primary"
                >
                  <p className="btn-label">{primaryButton.text}</p>
                  <div className="btn-arrow" aria-hidden="true" />
                </a>
              )}
              {secondaryButton && (
                <a
                  href={secondaryButton.href}
                  onClick={(e) => {
                    const target = secondaryButton.href.startsWith("#") ? document.querySelector(secondaryButton.href) : null;
                    if (!target || document.documentElement.classList.contains("lenis")) return;
                    e.preventDefault();
                    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
                  }}
                  className="btn-secondary"
                >
                  <p className="btn-label">{secondaryButton.text}</p>
                </a>
              )}
            </div>
          </motion.div>
        </div>
        <motion.div initial={reduce ? false : { opacity: 0 }} animate={{ opacity: shown ? 1 : 0 }} transition={{ duration: 1.2, ease: SOFT }} className="absolute bottom-[calc(3vh+4.875rem)] left-1/2 hidden -translate-x-1/2 justify-items-center gap-[0.625rem] lg:grid">
          <div aria-hidden="true" className="h-[2.5rem] w-px origin-top bg-gradient-to-b from-[#0c0c0c] to-transparent motion-safe:animate-[car-cue_2s_infinite]" />
          <p className="text-[length:0.6875rem] leading-none text-[#0c0c0c]">{scrollLabel}</p>
        </motion.div>
      </div>
    </section>
  );
}
