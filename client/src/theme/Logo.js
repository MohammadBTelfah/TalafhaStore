import React from "react";

/* Qandeel lantern mark: ring, cap, body with an arched lit window, base.
   The window uses currentColor-independent warm fills so it always "glows". */
export function LanternMark({ size = 34, lit = true, className, title = "Qandeel" }) {
  return (
    <svg
      className={className}
      width={size}
      height={size * 1.25}
      viewBox="0 0 40 50"
      role="img"
      aria-label={title}
      fill="none"
    >
      <defs>
        <radialGradient id="q-flame" cx="50%" cy="62%" r="60%">
          <stop offset="0%" stopColor="#FFE3B0" />
          <stop offset="55%" stopColor="#F2A15E" />
          <stop offset="100%" stopColor="#C65D3A" />
        </radialGradient>
      </defs>
      {/* hanging ring */}
      <circle cx="20" cy="4.5" r="3" stroke="currentColor" strokeWidth="2.2" />
      {/* cap */}
      <path d="M11 13.5 L20 7.5 L29 13.5 Z" fill="currentColor" />
      <rect x="9" y="13.5" width="22" height="3.2" rx="1.6" fill="currentColor" />
      {/* body */}
      <path
        d="M10.5 16.7 H29.5 L32 39 H8 Z"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* lit arched window */}
      <path
        className="q-lantern-window"
        d="M15 37 V26 a5 5 0 0 1 10 0 V37 Z"
        fill={lit ? "url(#q-flame)" : "currentColor"}
        opacity={lit ? 1 : 0.25}
      />
      {/* base */}
      <rect x="6" y="39" width="28" height="4" rx="2" fill="currentColor" />
      <rect x="13" y="43" width="14" height="3" rx="1.5" fill="currentColor" />
    </svg>
  );
}

export default function Logo({ size = 30, showWord = true, className = "" }) {
  return (
    <span className={`q-logo ${className}`}>
      <LanternMark size={size} />
      {showWord && <span className="q-logo-word">Qandeel</span>}
    </span>
  );
}
