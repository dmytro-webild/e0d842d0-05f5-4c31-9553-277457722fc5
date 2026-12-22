import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { pickFor, useCarDuo } from "@/components/kit/carDuo";

const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

type Part = { title: string; titleEnd?: string; description?: string; label?: string };

type FeaturesCarAnatomyProps = {
  ariaLabel?: string;
  cars?: { items: Part[] }[];
  className?: string;
};

const STOPS = ["top-[12%]", "top-[45%]", "top-[78%]"];

const pad = (n: number) => String(n).padStart(2, "0");

const DEFAULT_PARTS: Part[] = [
  {
    title: "Nano Ceramic &",
    titleEnd: "Self-Healing Top Coat",
    label: "Layers 01–03",
    description: "1. Nano Ceramic Top Coat: high gloss, repels water and dirt. 2. Self-Healing Coating: fine scratches disappear with heat and sun. 3. Clear Protective Top Coat: extra scratch resistance and clarity.",
  },
  {
    title: "TPU & PCDL",
    titleEnd: "Core Base Layers",
    label: "Layers 04–05",
    description: "4. TPU Base Layer: flexible, strong, absorbs surface impacts. 5. PCDL Base Layer: reinforces the film's structure for maximum durability.",
  },
  {
    title: "German Adhesive &",
    titleEnd: "Release Film",
    label: "Layers 06–07",
    description: "6. German Adhesive: even, stable adhesion without damaging factory paint. 7. Release Film: protects the adhesive, removed cleanly at installation.",
  },
];

export default function FeaturesCarAnatomy({
  ariaLabel = "7 Layers Structure",
  cars = [
    { items: DEFAULT_PARTS },
    { items: DEFAULT_PARTS },
  ],
  className,
}: FeaturesCarAnatomyProps) {
  const { car } = useCarDuo();
  const items = (pickFor(cars, car)?.items ?? []).slice(0, STOPS.length);

  return (
    <section aria-label={ariaLabel} data-car-copy className={cn("relative h-[330vh]", className)}>
      {items.map((item, i) => (
        <div key={i} data-car-pose={`part${i}`} data-car-label={item.label ?? ""} aria-hidden="true" className={cn("pointer-events-none absolute left-0 size-px", STOPS[i])} />
      ))}
      <div className="sticky top-0 h-svh">
        <div className="relative mx-auto h-full w-[var(--container)]">
          {items.map((item, i) => (
            <div key={i} data-car-part={i} className="absolute bottom-[12vh] left-0 max-w-[27.5rem] pointer-events-none translate-y-[20px] opacity-0 transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.2,0.7,0.2,1)] data-[on]:pointer-events-auto data-[on]:translate-y-0 data-[on]:opacity-100">
              <div className="flex items-center gap-[0.625rem]">
                <div aria-hidden="true" className="size-[6px] shrink-0 rounded-full bg-[#E11D2A] transition-colors duration-500" />
                <p className="text-[length:var(--text-label)] font-medium leading-[normal] tracking-[0.01em] text-[#E11D2A] tabular-nums font-mono">
                  {`${pad(i + 1)} / ${pad(items.length)}`}
                </p>
              </div>
              <h3 className="mb-[1.125rem] mt-[1rem] text-[length:var(--text-h2)] text-[#0c0c0c]">
                <div className="block text-[#0c0c0c]">{item.title}</div>
                {item.titleEnd && <div className="block text-[#E11D2A]">{item.titleEnd}</div>}
              </h3>
              {item.description && <p className="max-w-[23.75rem] text-[length:var(--text-body)] leading-[1.65] text-[#0c0c0c]">{item.description}</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
