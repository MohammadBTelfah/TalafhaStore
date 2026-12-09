import React, { useRef } from "react";
import { Link } from "react-router-dom";
import { FaFacebook, FaInstagram, FaLinkedin, FaGithub } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import { gsap, useGSAP } from "../motion/smooth";
import { LanternMark } from "../theme/Logo";
import "../styles/Footer.css";

const SOCIAL = [
  { icon: <FaInstagram />, label: "Instagram", url: "https://www.instagram.com/M0_TF/" },
  { icon: <FaFacebook />, label: "Facebook", url: "https://www.facebook.com/mohammed.telfah.35/" },
  { icon: <FaXTwitter />, label: "X", url: "https://x.com/m7mdte" },
  { icon: <FaLinkedin />, label: "LinkedIn", url: "https://www.linkedin.com/in/mohammed-telfah-3ba1a7261/" },
  { icon: <FaGithub />, label: "GitHub", url: "https://github.com/MohammadBTelfah" },
];

const COLS = [
  { title: "Shop", links: [{ label: "All products", to: "/products" }, { label: "Your cart", to: "/checkout" }, { label: "Order history", to: "/order-history" }] },
  { title: "Qandeel", links: [{ label: "About us", to: "/about" }, { label: "Contact", to: "/contact" }, { label: "Your profile", to: "/profile" }] },
];

export default function Footer() {
  const root = useRef(null);

  // the giant wordmark rises letter by letter as the footer comes into view
  useGSAP(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.from(".q-foot-big span", {
      yPercent: 100,
      opacity: 0,
      stagger: 0.045,
      duration: 0.9,
      ease: "power4.out",
      scrollTrigger: { trigger: ".q-foot-big", start: "top 95%" },
    });
  }, { scope: root });

  return (
    <footer className="q-foot" ref={root}>
      <div className="q-container">
        <div className="q-foot-top">
          <div className="q-foot-intro">
            <LanternMark size={36} className="q-foot-mark" />
            <p>Electronics, accessories and everyday finds, picked with care and delivered across Jordan.</p>
          </div>

          {COLS.map((c) => (
            <nav key={c.title} className="q-foot-col" aria-label={c.title}>
              <h3>{c.title}</h3>
              <ul>
                {c.links.map((l) => <li key={l.to}><Link to={l.to}>{l.label}</Link></li>)}
              </ul>
            </nav>
          ))}

          <div className="q-foot-col">
            <h3>Follow</h3>
            <ul className="q-foot-social">
              {SOCIAL.map((s) => (
                <li key={s.label}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.label}>{s.icon}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="q-foot-big" aria-hidden="true">
          {"Qandeel".split("").map((ch, i) => <span key={i}>{ch}</span>)}
        </p>

        <div className="q-foot-bottom">
          <span>© {new Date().getFullYear()} Qandeel. All rights reserved.</span>
          <span>Prices in Jordanian dinars (JD).</span>
        </div>
      </div>
    </footer>
  );
}
