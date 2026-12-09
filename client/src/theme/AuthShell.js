import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";
import { gsap, useGSAP } from "../motion/smooth";
import Logo, { LanternMark } from "./Logo";
import "../styles/Auth.css";

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Split layout shared by login, register and the email flows */
export default function AuthShell({ title, lead, aside = "The light's on. Come in.", children, footer, wide = false }) {
  const root = useRef(null);

  useGSAP(() => {
    if (reduceMotion()) return;
    gsap.timeline({ defaults: { ease: "power3.out" } })
      .from(".qa-aside-lantern", { y: -50, rotate: -12, opacity: 0, duration: 1.1, ease: "elastic.out(1, 0.55)", transformOrigin: "50% 0%" })
      .from(".qa-aside-glow", { scale: 0.3, opacity: 0, duration: 1 }, "-=0.8")
      .from(".qa-aside-text", { y: 20, opacity: 0, duration: 0.7 }, "-=0.6")
      .from(".qa-main > *", { y: 24, opacity: 0, duration: 0.7, stagger: 0.06 }, 0.1);
    gsap.to(".qa-aside-lantern", { rotate: 3, duration: 2.8, ease: "sine.inOut", yoyo: true, repeat: -1, transformOrigin: "50% 0%", delay: 1.2 });
  }, { scope: root });

  return (
    <div className="qa" ref={root}>
      <aside className="qa-aside" aria-hidden="true">
        <div className="qa-aside-glow" />
        <span className="qa-aside-cord" />
        <LanternMark size={140} className="qa-aside-lantern" />
        <p className="qa-aside-text">{aside}</p>
      </aside>

      <main className={`qa-main ${wide ? "qa-main--wide" : ""}`}>
        <Link to="/" className="qa-logo" aria-label="Qandeel home"><Logo size={30} /></Link>
        <header className="qa-head">
          <h1 className="qa-title">{title}</h1>
          {lead && <p className="qa-lead">{lead}</p>}
        </header>
        {children}
        {footer && <div className="qa-foot">{footer}</div>}
      </main>
    </div>
  );
}

/* Labelled input with optional show/hide toggle, hint and error */
export function AuthField({ label, name, type = "text", value, onChange, error, hint, state, toggle = false, ...rest }) {
  const [show, setShow] = useState(false);
  const id = `qa-${name}`;
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div className={`qa-field ${error ? "is-error" : ""} ${state === "ok" ? "is-ok" : ""}`}>
      <label htmlFor={id}>{label}</label>
      <div className="qa-input-wrap">
        <input
          id={id}
          name={name}
          type={toggle ? (show ? "text" : "password") : type}
          value={value}
          onChange={onChange}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          {...rest}
        />
        {toggle && (
          <button type="button" className="qa-eye" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"}>
            {show ? <AiOutlineEyeInvisible /> : <AiOutlineEye />}
          </button>
        )}
      </div>
      {error ? <p className="qa-error" id={`${id}-err`}>{error}</p> : hint ? <p className={`qa-hint ${state === "ok" ? "is-ok" : ""}`} id={`${id}-hint`}>{hint}</p> : null}
    </div>
  );
}

export function AuthBanner({ variant = "ok", children }) {
  return <div className={`qa-banner qa-banner--${variant}`} role={variant === "err" ? "alert" : "status"}>{children}</div>;
}
