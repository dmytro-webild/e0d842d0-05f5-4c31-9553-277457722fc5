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
            Wherever you drive, XO is there.
          </motion.h1>

          <motion.p
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: EASE, delay: 0.2 }}
            className="text-[length:var(--text-body,1.125rem)] text-muted-foreground leading-relaxed max-w-2xl"
          >
            XO manufactures paint protection film in its own factories and distributes to authorized dealers and installation partners worldwide.
          </motion.p>
        </div>

        {/* Main Content: Globe Visual & Locations Card Layout */}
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
            <div className="card bg-card border border-border rounded-[var(--radius-card,1.5rem)] p-8 md:p-10 shadow-lg relative overflow-hidden flex flex-col justify-between min-h-[380px]">
              <div className="flex flex-col gap-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary text-secondary-foreground font-mono text-xs uppercase tracking-wider w-fit border border-border/60">
                  <span className="size-2 rounded-full bg-accent" />
                  Global Distribution
                </div>

                <h3 className="text-2xl md:text-3xl font-heading text-foreground tracking-tight">
                  Locations coming soon
                </h3>

                <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
                  Our network of authorized installation centers, regional distributors, and experience hubs is currently being finalized. Check back soon for local dealer listings.
                </p>
              </div>

              {/* Action Button: Become an XO dealer */}
              <div className="mt-8 pt-6 border-t border-border/60 flex flex-col gap-4">
                <a
                  href="#contact"
                  className="btn-primary w-full justify-center h-12 rounded-full text-sm font-medium"
                >
                  <span className="btn-label">Become an XO dealer</span>
                  <div className="btn-arrow" aria-hidden="true" />
                </a>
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
            <div className="font-mono text-xs uppercase tracking-widest text-accent">01 / Manufacturing</div>
            <h4 className="text-xl font-heading text-foreground">Own Factories</h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Produced in XO state-of-the-art manufacturing facilities under strict ISO 9001:2015 quality standards.
            </p>
          </div>

          <div className="card bg-card/60 border border-border/60 rounded-[var(--radius-card,1.5rem)] p-6 md:p-8 flex flex-col gap-3">
            <div className="font-mono text-xs uppercase tracking-widest text-accent">02 / Distribution</div>
            <h4 className="text-xl font-heading text-foreground">Global Supply</h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Direct factory distribution supplying premium TPU paint protection film to certified dealers worldwide.
            </p>
          </div>

          <div className="card bg-card/60 border border-border/60 rounded-[var(--radius-card,1.5rem)] p-6 md:p-8 flex flex-col gap-3">
            <div className="font-mono text-xs uppercase tracking-widest text-accent">03 / Support</div>
            <h4 className="text-xl font-heading text-foreground">Dealer Program</h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Comprehensive technical training, product warranty support, and marketing assets for official XO partners.
            </p>
          </div>
        </motion.div>

        {/* Contact Section */}
        <div id="contact" className="mt-8 pt-12 border-t border-border/60">
          <div className="card bg-card border border-border/80 rounded-[var(--radius-card,1.5rem)] p-8 md:p-12 shadow-lg flex flex-col gap-6 max-w-3xl mx-auto">
            <div className="flex flex-col gap-3">
              <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-accent font-semibold">
                <span className="size-2 rounded-full bg-accent" />
                Contact XO
              </div>
              <h3 className="text-2xl md:text-3xl font-heading text-foreground">Get in touch</h3>
              <p className="text-muted-foreground text-sm md:text-base leading-relaxed">
                Dealers, installers and partners: tell us where you are and we'll get back to you.
              </p>
            </div>

            <form onSubmit={form.onSubmit} className="flex flex-col gap-4 mt-2">
              {form.honeypot}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  name="name"
                  required
                  placeholder="Your Name"
                  className="w-full h-11 px-4 rounded-full bg-background border border-border text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:border-accent transition-colors"
                />
                <input
                  type="email"
                  name="email"
                  required
                  placeholder="Your Email Address"
                  className="w-full h-11 px-4 rounded-full bg-background border border-border text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:border-accent transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  name="location"
                  required
                  placeholder="City / Country"
                  className="w-full h-11 px-4 rounded-full bg-background border border-border text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:border-accent transition-colors"
                />
                <select
                  name="type"
                  required
                  defaultValue=""
                  className="w-full h-11 px-4 rounded-full bg-background border border-border text-foreground text-sm focus:outline-none focus:border-accent transition-colors cursor-pointer"
                >
                  <option value="" disabled>Partner Type</option>
                  <option value="dealer">Dealer</option>
                  <option value="installer">Installer</option>
                  <option value="distributor">Distributor</option>
                  <option value="other">Other Inquiry</option>
                </select>
              </div>

              <textarea
                name="message"
                required
                rows={4}
                placeholder="Tell us about your business and location..."
                className="w-full p-4 rounded-2xl bg-background border border-border text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:border-accent transition-colors resize-none"
              />

              <div className="flex flex-col md:flex-row items-center justify-between gap-4 mt-2">
                <p className="text-xs font-mono text-muted-foreground">
                  Email us directly at: <a href="mailto:info@xocar.com" className="text-foreground hover:text-accent font-semibold transition-colors">info@xocar.com</a>
                </p>

                <button
                  type="submit"
                  disabled={form.sending}
                  className="btn-primary w-full md:w-auto px-8 h-11 rounded-full text-sm font-medium"
                >
                  <span className="btn-label">
                    {form.sending ? "Sending..." : "Submit Inquiry"}
                  </span>
                  <div className="btn-arrow" aria-hidden="true" />
                </button>
              </div>

              {form.sent && (
                <p className="text-xs text-emerald-600 font-mono mt-1">
                  ✓ Thank you. We received your message and will get back to you shortly.
                </p>
              )}
              {form.failed && (
                <p className="text-xs text-rose-500 font-mono mt-1">
                  Unable to send request. Please try again or email info@xocar.com directly.
                </p>
              )}
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}