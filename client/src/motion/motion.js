import React, { useEffect } from "react";
import { motion } from "framer-motion";
import { useLocation } from "react-router-dom";
import "./motion.css";

export const EASE = [0.22, 1, 0.36, 1]; // smooth "ease-out-quint"

/* Fade + slight rise when a page (or admin section) mounts */
export function PageFade({ children, className, style }) {
  return (
    <motion.div
      className={className}
      style={style}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.45, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/* Elements revealed on scroll, on every page.
   Home has its own reveal system, so it is not listed here. */
const REVEAL_SELECTORS = [
  // checkout / order history / about (shared "au-" styles)
  ".au-card", ".au-summary", ".au-stat", ".au-quote", ".au-values > *", ".au-steps > *",
  ".oh-card", ".order-card",
  // contact
  ".cu-header", ".cu-cards > *", ".cu-form-wrap",
  // profile
  ".au-profile .card.left", ".au-profile .card.right",
  // admin dashboard (MUI cards & papers inside the content area)
  "[data-m-admin] .MuiCard-root", "[data-m-admin] .MuiPaper-outlined", "[data-m-admin] .MuiTableContainer-root",
].join(",");

/* Scroll-to-top on navigation + reveal-on-scroll + navbar scroll state */
export function useSiteMotion() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => document.body.classList.toggle("m-scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("m-in"); io.unobserve(e.target); }
      }),
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    const scan = () => {
      document.querySelectorAll(REVEAL_SELECTORS).forEach((el) => {
        // skip About's own reveal and checkout steps (animated by CSS on step change)
        if (el.dataset.mReveal || el.classList.contains("reveal-child") || el.closest(".au-panel")) return;
        el.dataset.mReveal = "1";
        // stagger siblings: delay grows with position in its parent (capped)
        const idx = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
        el.style.setProperty("--m-delay", `${Math.min(idx, 8) * 60}ms`);
        el.classList.add("m-reveal");
        // already on screen: show it right away (don't depend on the observer firing)
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) {
          setTimeout(() => el.classList.add("m-in"), 20);
        } else {
          io.observe(el);
        }
      });
    };

    scan();
    // content often arrives after an API call: watch for new nodes
    let t = 0;
    const mo = new MutationObserver(() => {
      clearTimeout(t);
      t = setTimeout(scan, 30);
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { mo.disconnect(); io.disconnect(); clearTimeout(t); };
  }, [pathname]);
}

export function SiteMotion() {
  useSiteMotion();
  return null;
}

/* Animated number that counts up when it mounts / changes */
export function CountUp({ value, duration = 900, format = (n) => Math.round(n).toLocaleString() }) {
  const [n, setN] = React.useState(0);
  useEffect(() => {
    const target = Number(value) || 0;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(target); return; }
    let raf, start;
    const from = 0;
    const tick = (t) => {
      if (!start) start = t;
      const p = Math.min((t - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      setN(from + (target - from) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <>{format(n)}</>;
}
