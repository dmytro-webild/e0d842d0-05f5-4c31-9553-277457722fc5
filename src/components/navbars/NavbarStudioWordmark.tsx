"use client";

import { useReducedMotion } from "motion/react";
import { useCarDuo } from "@/components/kit/carDuo";
import { Link, useLocation } from "react-router-dom";

export type NavItem = {
  label: string;
  href: string;
};

type NavbarStudioWordmarkProps = {
  brand?: string;
  brandMark?: string;
  brandEnd?: string;
  href?: string;
  navItems?: NavItem[];
  alwaysVisible?: boolean;
};

const DEFAULT_NAV_ITEMS: NavItem[] = [
  { label: "Technology", href: "/#process" },
  { label: "Finishes", href: "/#product" },
  { label: "Quality", href: "/#about" },
  { label: "Global Network", href: "/network" },
];

const NavbarStudioWordmark = ({
  brand = "XO",
  brandMark = "",
  brandEnd = "CAR DETAILS",
  href = "/#hero",
  navItems = DEFAULT_NAV_ITEMS,
  alwaysVisible,
}: NavbarStudioWordmarkProps) => {
  const reduce = useReducedMotion();
  const { lit } = useCarDuo();
  const location = useLocation();

  const isHome = location.pathname === "/";
  const visible = lit || reduce || alwaysVisible || !isHome;

  return (
    <nav
      aria-label="Main"
      className={`fixed inset-x-0 top-0 z-50 transition-opacity duration-[1200ms] ease-[cubic-bezier(0.2,0.7,0.2,1)] bg-background/80 backdrop-blur-md border-b border-border/40 ${
        visible ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
    >
      <div className="flex items-center justify-between px-[var(--gutter)] py-[1.25rem]">
        <a
          href={href}
          className="flex items-center gap-1.5 text-[length:var(--text-wordmark)] font-semibold leading-[normal] tracking-[0.02em] text-[#0c0c0c] [font-family:var(--font-heading)]"
        >
          <span className="text-xl font-bold tracking-tighter text-[#0c0c0c]">
            {brand.charAt(0)}<span className="text-[#E11D2A]">{brand.slice(1) || "O"}</span>
          </span>
          {brandMark && <span className="text-[#0c0c0c]">{brandMark}</span>}
          {brandEnd && <span className="text-xs font-mono uppercase text-[#0c0c0c] font-semibold tracking-widest pl-0.5">{brandEnd}</span>}
        </a>

        {navItems && navItems.length > 0 && (
          <div className="flex items-center gap-6 md:gap-8">
            {navItems.map((item) => {
              const isActive = location.pathname === item.href;
              const isAnchor = item.href.startsWith("#") || item.href.startsWith("/#");

              if (isAnchor) {
                return (
                  <a
                    key={item.label}
                    href={item.href}
                    className="text-xs md:text-sm font-mono uppercase tracking-widest text-[#0c0c0c] hover:text-[#E11D2A] transition-colors"
                  >
                    {item.label}
                  </a>
                );
              }
              return (
                <Link
                  key={item.label}
                  to={item.href}
                  className={`text-xs md:text-sm font-mono uppercase tracking-widest transition-colors ${
                    isActive ? "text-[#E11D2A] font-semibold" : "text-[#0c0c0c] hover:text-[#E11D2A]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </nav>
  );
};

export default NavbarStudioWordmark;
