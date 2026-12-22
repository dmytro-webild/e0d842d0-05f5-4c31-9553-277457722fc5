import { Outlet } from "react-router-dom";
import NavbarStudioWordmark from "@/components/navbars/NavbarStudioWordmark";

export default function Layout() {
  return (
    <div className="relative isolate min-h-svh flex flex-col text-foreground">
      <header data-webild-section="Header">
        <NavbarStudioWordmark
          brand="XO"
          brandMark=""
          brandEnd="PPF"
          href="/#hero"
        />
      </header>
      <main className="flex-grow">
        <Outlet />
      </main>
      <footer data-webild-section="Footer" className="border-t border-border/40 bg-card py-8 text-center text-xs text-muted-foreground font-mono">
        <div className="w-[var(--container)] mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <p>© XO PPF · Multi-layer paint protection film · Up to 15-year warranty · <a href="mailto:info@xocar.com" className="text-foreground hover:text-accent transition-colors">info@xocar.com</a></p>
          <div className="flex items-center gap-6">
            <a href="/#hero" className="hover:text-foreground transition-colors">Home</a>
            <a href="/network" className="hover:text-foreground transition-colors">Global Network</a>
            <a href="mailto:info@xocar.com" className="hover:text-foreground transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
