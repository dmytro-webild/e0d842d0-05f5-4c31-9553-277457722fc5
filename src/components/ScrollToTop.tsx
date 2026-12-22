import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useLenis } from "lenis/react";

export default function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const lenis = useLenis();

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      if (lenis) {
        lenis.scrollTo(0, { immediate: true });
      }
    } else {
      const el = document.querySelector(hash);
      if (el) {
        if (lenis) {
          lenis.scrollTo(el as HTMLElement, { immediate: true });
        } else {
          el.scrollIntoView({ behavior: "smooth" });
        }
      }
    }
  }, [pathname, hash, lenis]);

  return null;
}
