import { Outlet } from "react-router-dom";
import NavbarStudioWordmark from "@/components/navbars/NavbarStudioWordmark";

export default function Layout() {
  return (
    <div className="relative isolate min-h-svh flex flex-col text-[#0c0c0c]">
      <header data-webild-section="Header">
        <NavbarStudioWordmark
          brand="XO"
          brandMark=""
          brandEnd="CAR DETAILS"
          href="/#hero"
        />
      </header>
      <main className="flex-grow">
        <Outlet />
      </main>
      <footer data-webild-section="Footer" className="border-t border-border/40 bg-card py-8 text-center text-xs text-[#0c0c0c] font-mono">
        <div className="w-[var(--container)] mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <p>© <span className="font-bold">X<span className="text-[#E11D2A]">O</span> CAR DETAILS</span> · Multi-layer paint protection film · Up to 15-year warranty · <a href="mailto:info@infoxoppf.com" className="text-[#E11D2A] hover:underline transition-colors font-semibold">info@infoxoppf.com</a></p>
          <div className="flex items-center gap-6">
            <a href="/#hero" className="text-[#0c0c0c] hover:text-[#E11D2A] transition-colors font-medium">Home</a>
            <a href="/network" className="text-[#0c0c0c] hover:text-[#E11D2A] transition-colors font-medium">Global Network</a>
            <a href="mailto:info@infoxoppf.com" className="text-[#0c0c0c] hover:text-[#E11D2A] transition-colors font-medium">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
