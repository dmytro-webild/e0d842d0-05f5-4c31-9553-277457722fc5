import { motion, useReducedMotion } from "motion/react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { carDuo, pickFor, useCarDuo, type CarPaint } from "@/components/kit/carDuo";

const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

type Swatch = CarPaint & { name: string };

type ProductPaintTurntableProps = {
  label?: string;
  title?: string;
  titleMuted?: string;
  cars?: { items: Swatch[] }[];
  className?: string;
};

const EASE: [number, number, number, number] = [0.2, 0.7, 0.2, 1];

const FINISH_ITEMS: Swatch[] = [
  { name: "Gloss PPF — High clarity & shine", color: "rgb(200, 205, 210)", metalness: 0.85, roughness: 0.05, clearcoat: 1.0, clearcoatRoughness: 0.03, envMapIntensity: 1.8 },
  { name: "Satin Matte PPF — Silky touch finish", color: "rgb(200, 205, 210)", metalness: 0.5, roughness: 0.4, clearcoat: 0.25, clearcoatRoughness: 0.5, envMapIntensity: 0.8 },
  { name: "Matte PPF — Up to 90% matte protection", color: "rgb(200, 205, 210)", metalness: 0.15, roughness: 0.85, clearcoat: 0.0, clearcoatRoughness: 1.0, envMapIntensity: 0.2 },
];

const SPHERE_BACKGROUNDS = [
  "radial-gradient(circle at 35% 30%, #ffffff 0%, rgba(255,255,255,0.7) 20%, rgb(200, 205, 210) 55%, rgb(130, 135, 140) 100%)",
  "radial-gradient(circle at 35% 30%, rgba(255,255,255,0.6) 0%, rgba(255,255,255,0.25) 35%, rgb(200, 205, 210) 70%, rgb(145, 150, 155) 100%)",
  "radial-gradient(circle at 35% 30%, rgba(255,255,255,0.25) 0%, rgb(195, 200, 205) 50%, rgb(155, 160, 165) 100%)",
];

export default function ProductPaintTurntable({
  label = "Finishes",
  title = "Three finishes.",
  titleMuted = "One quality.",
  cars = [
    { items: FINISH_ITEMS },
    { items: FINISH_ITEMS },
  ],
  className,
}: ProductPaintTurntableProps) {
  const reduce = useReducedMotion();
  const { car, swatch } = useCarDuo();
  const items = pickFor(cars, car)?.items ?? [];
  const active = swatch[car] ?? 0;
  const rise = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 26 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.25 },
    transition: { duration: 1, ease: EASE, delay },
  });

  return (
    <section aria-label={label} data-car-copy className={cn("relative h-[200vh]", className)}>
      <div data-car-pose="colourA" aria-hidden="true" className="pointer-events-none absolute left-0 top-[20%] size-px" />
      <div data-car-pose="colourA" aria-hidden="true" className="pointer-events-none absolute left-0 top-[75%] size-px" />
      <div data-car-pose="colourB" aria-hidden="true" className="pointer-events-none absolute left-0 top-full size-px" />
      <div className="sticky top-0 h-svh">
        <div className="mx-auto w-[var(--container)] pt-[12vh] lg:pt-[16vh]">
          <motion.div {...rise(0)} className="flex items-center gap-[0.625rem]">
            <div aria-hidden="true" className="size-[6px] shrink-0 rounded-full bg-[#E11D2A] transition-colors duration-500" />
            <p className="text-[length:var(--text-label)] font-medium leading-[normal] tracking-[0.01em] text-[#0c0c0c]">{label}</p>
          </motion.div>
          <motion.h2 {...rise(0)} className="mb-[1.625rem] mt-[1.375rem] text-[length:var(--text-h1)] text-[#0c0c0c]">
            <div className="block text-[#0c0c0c]">{title}</div>
            {titleMuted && <div className="block text-[#E11D2A]">{titleMuted}</div>}
          </motion.h2>
          <motion.div {...rise(0)} className="mt-[1.875rem] grid gap-[6px]">
            {items.map((item, i) => (
              <button
                key={`${car}-${i}`}
                type="button"
                aria-pressed={active === i}
                onClick={() => carDuo.paint(i, item)}
                className="flex w-fit cursor-pointer items-center gap-[0.875rem] rounded-full border border-transparent py-[6px] pl-[6px] pr-[1.125rem] text-[length:0.8125rem] font-medium text-[#0c0c0c] transition-colors duration-300 hover:text-[#E11D2A] aria-pressed:border-[#E11D2A] aria-pressed:bg-[#E11D2A]/10 aria-pressed:text-[#E11D2A] aria-pressed:font-bold"
              >
                <div
                  aria-hidden="true"
                  className={cn(
                    "size-[28px] shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.18),0_2px_6px_rgba(0,0,0,0.15)] transition-all duration-300",
                    active === i && "ring-2 ring-[#E11D2A] ring-offset-1"
                  )}
                  style={{ background: SPHERE_BACKGROUNDS[i % SPHERE_BACKGROUNDS.length] }}
                />
                <p className="whitespace-nowrap leading-none">{item.name}</p>
              </button>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
