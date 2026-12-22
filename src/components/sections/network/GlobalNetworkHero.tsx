"use client";

import { motion, useReducedMotion } from "motion/react";
import DottedGlobe from "@/components/showcase/DottedGlobe";
import { useSiteForm } from "@/components/kit/submitForm";

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export default function GlobalNetworkHero() {
  const reduce = useReducedMotion();
  const form = useSiteForm();

  return (
    <section aria-label="Global Network" className="relative pt-32 pb-24 md:pt-40 md:pb-32 min-h-svh flex flex-col justify-center">
      <div className="w-[var(--container)] mx-auto px-4 md:px-8 flex flex-col gap-12">
        {/* Header Title Section */}
        <div className="flex flex-col gap-4 max-w-3xl">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE }}
            className="inline-flex items-center gap-2 font-mono text-xs md:text-sm uppercase tracking-widest text-accent font-semibold"
          >
            <span className="size-2 rounded-full bg-accent animate-pulse" />
            Global Network
          </motion.div>
          
          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: EASE, delay: 0.1 }}
            className="text-[length:var(--text-display)] font-heading leading-tight text-foreground tracking-tight"
          >
            Worldwide Expansion
          </motion.h1>

          <motion.p
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: EASE, delay: 0.2 }}
            className="text-[length:var(--text-body,1.125rem)] text-muted-foreground leading-relaxed max-w-2xl"
          >
            Establishing our official engineering hubs, experience centers, and service networks for high-performance automotive clients globally.
          </motion.p>
        </div>

        {/* Main Content: Globe Visual & Card Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Globe Visual Container */}
          <motion.div
            initial={reduce ? false : { opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2, ease: EASE, delay: 0.2 }}
            className="lg:col-span-7 relative flex items-center justify-center rounded-[var(--radius-card,1.5rem)] border border-border/60 bg-card/50 p-6 md:p-10 shadow-sm backdrop-blur-sm overflow-hidden min-h-[420px] md:min-h-[520px]"
          >
            <div className="absolute inset-0 bg-gradient-to-tr from-accent/5 via-transparent to-transparent pointer-events-none" />
            
            {/* Interactive Dotted Globe with NO pins */}
            <DottedGlobe
              markers={[]}
              surfaceColor="var(--card)"
              dotColor="var(--foreground)"
              markerColor="var(--accent)"
              speed={0.7}
              ariaLabel="Global Network Interactive Globe"
              className="w-full max-w-[480px] aspect-square"
            />

            <div className="absolute bottom-4 left-6 flex items-center gap-2 font-mono text-[0.75rem] text-muted-foreground bg-background/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-border/50">
              <svg className="w-3.5 h-3.5 text-accent animate-spin" style={{ animationDuration: "8s" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <circle cx="12" cy="12" r="10" strokeWidth="1.5" strokeDasharray="4 4" />
              </svg>
              Interactive Globe • Drag to rotate
            </div>
          </motion.div>

          {/* Locations Coming Soon Card Layout */}
          <motion.div
            initial={reduce ? false : { opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1.2, ease: EASE, delay: 0.3 }}
            className="lg:col-span-5 flex flex-col gap-6"
          >
            <div className="card bg-card border border-border rounded-[var(--radius-card,1.5rem)] p-8 md:p-10 shadow-lg relative overflow-hidden flex flex-col justify-between min-h-[420px]">
              <div className="flex flex-col gap-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary text-secondary-foreground font-mono text-xs uppercase tracking-wider w-fit border border-border/60">
                  <span className="size-2 rounded-full bg-accent" />
                  Expansion Phase
                </div>

                <h3 className="text-2xl md:text-3xl font-heading text-foreground tracking-tight">
                  Locations coming soon
                </h3>

                <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
                  Our network of luxury showrooms, technical service points, and track facilities is currently being finalized. Check back soon for confirmed venue details and regional launch schedules.
                </p>
              </div>

              {/* Inquiry & Notification Form */}
              <div className="mt-8 pt-6 border-t border-border/60 flex flex-col gap-4">
                <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                  Get notified when regional hubs launch:
                </p>

                <form onSubmit={form.onSubmit} className="flex flex-col gap-3">
                  {form.honeypot}
                  
                  <div className="flex flex-col gap-2">
                    <input
                      type="email"
                      name="email"
                      required
                      placeholder="Enter your email address"
                      className="w-full h-11 px-4 rounded-full bg-background border border-border text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:border-accent transition-colors"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <select
                      name="region"
                      required
                      defaultValue=""
                      className="w-full h-11 px-4 rounded-full bg-background border border-border text-foreground text-sm focus:outline-none focus:border-accent transition-colors cursor-pointer"
                    >
                      <option value="" disabled>Select your region</option>
                      <option value="europe">Europe</option>
                      <option value="north-america">North America</option>
                      <option value="asia-pacific">Asia Pacific</option>
                      <option value="middle-east">Middle East</option>
                      <option value="latin-america">Latin America</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={form.sending}
                    className="btn-primary mt-1 w-full justify-center h-11 rounded-full text-sm font-medium"
                  >
                    <span className="btn-label">
                      {form.sending ? "Submitting..." : "Request Launch Notification"}
                    </span>
                    <div className="btn-arrow" aria-hidden="true" />
                  </button>

                  {form.sent && (
                    <p className="text-xs text-emerald-600 font-mono mt-1">
                      ✓ Thank you. We will notify you when regional locations open.
                    </p>
                  )}
                  {form.failed && (
                    <p className="text-xs text-rose-500 font-mono mt-1">
                      Unable to send request. Please try again.
                    </p>
                  )}
                </form>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Network Pillars Feature Cards */}
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: EASE, delay: 0.4 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4"
        >
          <div className="card bg-card/60 border border-border/60 rounded-[var(--radius-card,1.5rem)] p-6 md:p-8 flex flex-col gap-3">
            <div className="font-mono text-xs uppercase tracking-widest text-accent">01 / Engineering</div>
            <h4 className="text-xl font-heading text-foreground">Technical Hubs</h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Dedicated facilities equipped with advanced telemetry diagnostics, factory-certified technicians, and specialized tooling.
            </p>
          </div>

          <div className="card bg-card/60 border border-border/60 rounded-[var(--radius-card,1.5rem)] p-6 md:p-8 flex flex-col gap-3">
            <div className="font-mono text-xs uppercase tracking-widest text-accent">02 / Experience</div>
            <h4 className="text-xl font-heading text-foreground">Track Centers</h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Private circuit access and driver academy programs designed to unleash full vehicle capability under expert guidance.
            </p>
          </div>

          <div className="card bg-card/60 border border-border/60 rounded-[var(--radius-card,1.5rem)] p-6 md:p-8 flex flex-col gap-3">
            <div className="font-mono text-xs uppercase tracking-widest text-accent">03 / Tailored</div>
            <h4 className="text-xl font-heading text-foreground">Atelier Studios</h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Personalized commissioning suites offering bespoke paint-to-sample consultations, interior trim selection, and custom detailing.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
