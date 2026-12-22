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
            className="inline-flex items-center gap-2 font-mono text-xs md:text-sm uppercase tracking-widest text-[#E11D2A] font-semibold"
          >
            <span className="size-2 rounded-full bg-[#E11D2A] animate-pulse" />
            Global Network
          </motion.div>
          
          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: EASE, delay: 0.1 }}
            className="text-[length:var(--text-display)] font-heading leading-tight text-[#0c0c0c] tracking-tight"
          >
            Wherever you drive, <span className="text-[#0c0c0c]">X</span><span className="text-[#E11D2A]">O</span> is there.
          </motion.h1>
        </div>

        {/* Globe Visual & 2 Key Statements */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Globe Visual Container */}
          <motion.div
            initial={reduce ? false : { opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2, ease: EASE, delay: 0.2 }}
            className="lg:col-span-7 relative flex items-center justify-center rounded-[var(--radius-card,1.5rem)] border border-border/60 bg-card p-6 md:p-10 shadow-sm overflow-hidden min-h-[400px] md:min-h-[500px]"
          >
            <DottedGlobe
              markers={[]}
              surfaceColor="var(--card)"
              dotColor="#0c0c0c"
              markerColor="#E11D2A"
              speed={0.7}
              ariaLabel="Global Network Interactive Globe"
              className="w-full max-w-[460px] aspect-square"
            />
          </motion.div>

          {/* 2 Clear Statements & Become Dealer Button */}
          <motion.div
            initial={reduce ? false : { opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1.2, ease: EASE, delay: 0.3 }}
            className="lg:col-span-5 flex flex-col gap-8 justify-center"
          >
            <div className="card bg-card border border-border rounded-[var(--radius-card,1.5rem)] p-8 md:p-10 shadow-lg flex flex-col gap-8">
              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-1">
                  <span className="text-5xl md:text-7xl font-bold font-heading text-[#E11D2A] leading-none">40+</span>
                  <span className="text-xl md:text-2xl font-medium text-[#0c0c0c]">centers worldwide</span>
                </div>

                <div className="w-full h-px bg-border/60" />

                <div className="flex flex-col gap-1">
                  <span className="text-5xl md:text-7xl font-bold font-heading text-[#E11D2A] leading-none">2</span>
                  <span className="text-xl md:text-2xl font-medium text-[#0c0c0c]">centers in Iraq</span>
                </div>
              </div>

              {/* Action Button: Become an XO dealer */}
              <div className="pt-2 flex flex-col gap-4">
                <a
                  href="#contact"
                  className="btn-primary w-full justify-center h-12 rounded-full text-sm font-medium"
                >
                  <span className="btn-label">Become an <span className="text-[#0c0c0c]">X</span><span className="text-[#E11D2A]">O</span> dealer</span>
                  <div className="btn-arrow" aria-hidden="true" />
                </a>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Contact Section */}
        <div id="contact" className="mt-8 pt-12 border-t border-border/60">
          <div className="card bg-card border border-border/80 rounded-[var(--radius-card,1.5rem)] p-8 md:p-12 shadow-lg flex flex-col gap-6 max-w-3xl mx-auto">
            <div className="flex flex-col gap-3">
              <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#E11D2A] font-semibold">
                <span className="size-2 rounded-full bg-[#E11D2A]" />
                Become an <span className="tracking-normal font-bold"><span className="text-[#0c0c0c]">X</span><span className="text-[#E11D2A]">O</span></span> Dealer
              </div>
              <h3 className="text-2xl md:text-3xl font-heading text-[#0c0c0c]">Get in touch</h3>
              <p className="text-[#0c0c0c] text-sm md:text-base leading-relaxed">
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
                  className="w-full h-11 px-4 rounded-full bg-background border border-border text-[#0c0c0c] placeholder:text-[#0c0c0c] placeholder:opacity-100 text-sm focus:outline-none focus:border-[#E11D2A] transition-colors"
                />
                <input
                  type="email"
                  name="email"
                  required
                  placeholder="Your Email Address"
                  className="w-full h-11 px-4 rounded-full bg-background border border-border text-[#0c0c0c] placeholder:text-[#0c0c0c] placeholder:opacity-100 text-sm focus:outline-none focus:border-[#E11D2A] transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  name="location"
                  required
                  placeholder="City / Country"
                  className="w-full h-11 px-4 rounded-full bg-background border border-border text-[#0c0c0c] placeholder:text-[#0c0c0c] placeholder:opacity-100 text-sm focus:outline-none focus:border-[#E11D2A] transition-colors"
                />
                <select
                  name="type"
                  required
                  defaultValue=""
                  className="w-full h-11 px-4 rounded-full bg-background border border-border text-[#0c0c0c] text-sm focus:outline-none focus:border-[#E11D2A] transition-colors cursor-pointer"
                >
                  <option value="" disabled className="text-[#0c0c0c]">Partner Type</option>
                  <option value="dealer" className="text-[#0c0c0c]">Dealer</option>
                  <option value="installer" className="text-[#0c0c0c]">Installer</option>
                  <option value="distributor" className="text-[#0c0c0c]">Distributor</option>
                  <option value="other" className="text-[#0c0c0c]">Other Inquiry</option>
                </select>
              </div>

              <textarea
                name="message"
                required
                rows={4}
                placeholder="Tell us about your business and location..."
                className="w-full p-4 rounded-2xl bg-background border border-border text-[#0c0c0c] placeholder:text-[#0c0c0c] placeholder:opacity-100 text-sm focus:outline-none focus:border-[#E11D2A] transition-colors resize-none"
              />

              <div className="flex flex-col md:flex-row items-center justify-between gap-4 mt-2">
                <p className="text-xs font-mono text-[#0c0c0c]">
                  Email us directly at: <a href="mailto:info@infoxoppf.com" className="text-[#E11D2A] hover:underline font-semibold transition-colors">info@infoxoppf.com</a>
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
                <p className="text-xs text-[#E11D2A] font-mono mt-1">
                  ✓ Thank you. We received your message and will get back to you shortly.
                </p>
              )}
              {form.failed && (
                <p className="text-xs text-[#E11D2A] font-mono mt-1">
                  Unable to send request. Please try again or email info@infoxoppf.com directly.
                </p>
              )}
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}