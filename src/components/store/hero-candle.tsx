"use client";

import { motion, useReducedMotion } from "framer-motion";

import { siteConfig } from "@/lib/config";

/**
 * The landing page's one moment of motion: a candle that lights itself on first load, then
 * flickers softly. Pure SVG: no photography needed, and it scales to any screen.
 * With reduced motion the candle simply appears lit and still.
 */
export function HeroCandle({ className }: { className?: string }) {
  const reduceMotion = useReducedMotion();

  return (
    <svg
      viewBox="0 0 240 380"
      role="img"
      aria-label="A lit amber-glass candle"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id="hc-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F2C47A" stopOpacity="0.55" />
          <stop offset="45%" stopColor="#C49A6C" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#C49A6C" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hc-glass" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="#4A2E1A" />
          <stop offset="50%" stopColor="#6B4326" />
          <stop offset="100%" stopColor="#35200F" />
        </linearGradient>
        <linearGradient id="hc-wax" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#F6DFAE" />
          <stop offset="35%" stopColor="#E8D2A8" />
          <stop offset="100%" stopColor="#CDB287" />
        </linearGradient>
        <linearGradient id="hc-flame" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#FFE9B0" />
          <stop offset="55%" stopColor="#F4B04F" />
          <stop offset="100%" stopColor="#D9822B" />
        </linearGradient>
      </defs>

      {/* Light thrown into the room: rises as the flame catches */}
      <motion.circle
        cx="120"
        cy="96"
        r="150"
        fill="url(#hc-glow)"
        initial={reduceMotion ? false : { opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 2.2, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
        style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
      />

      {/* Table shadow */}
      <ellipse cx="120" cy="358" rx="92" ry="9" fill="#000" opacity="0.35" />

      {/* Jar */}
      <rect x="40" y="186" width="160" height="170" rx="10" fill="url(#hc-glass)" />
      <rect x="48" y="206" width="144" height="142" rx="4" fill="url(#hc-wax)" />
      {/* melt pool */}
      <ellipse cx="120" cy="208" rx="72" ry="5" fill="#F9E7BC" opacity="0.9" />
      {/* glass highlights */}
      <rect x="52" y="192" width="7" height="156" rx="3.5" fill="#fff" opacity="0.14" />
      <rect x="181" y="196" width="3" height="146" rx="1.5" fill="#fff" opacity="0.08" />

      {/* Label */}
      <rect x="72" y="256" width="96" height="58" fill="#FDFBF7" />
      <rect x="76" y="260" width="88" height="50" fill="none" stroke="#2B2623" strokeWidth="0.5" opacity="0.5" />
      <text
        x="120"
        y="283"
        textAnchor="middle"
        fontFamily="var(--font-display), Georgia, serif"
        fontSize="8"
        fontWeight="600"
        fill="#2B2623"
        // Keep long brand names inside the label: only the letter-spacing flexes, never the glyphs.
        textLength={Math.min(82, siteConfig.name.length * 7.4)}
        lengthAdjust="spacing"
      >
        {siteConfig.name.toUpperCase()}
      </text>
      <text x="120" y="298" textAnchor="middle" fontFamily="var(--font-sans), sans-serif" fontSize="4.6" letterSpacing="1.8" fill="#786F66">
        SOY WAX CANDLE
      </text>

      {/* Wood wick */}
      <rect x="117" y="156" width="6" height="52" rx="1" fill="#2B2623" />
      <rect x="117" y="156" width="6" height="7" rx="1" fill="#E0792B" />

      {/* Flame: ignites, then flickers */}
      <motion.g
        initial={reduceMotion ? false : { opacity: 0, scale: 0.15 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.1, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
        style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
      >
        <g className="animate-flicker" style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}>
          <path d="M120 64 C138 96 149 118 136 144 C129 158 111 158 104 144 C91 118 102 96 120 64 Z" fill="url(#hc-flame)" />
          <path d="M120 100 C129 117 132 130 126 142 C123 148 117 148 114 142 C108 130 111 117 120 100 Z" fill="#FFF6D8" opacity="0.92" />
          <ellipse cx="120" cy="150" rx="6" ry="4" fill="#6E86C8" opacity="0.55" />
        </g>
      </motion.g>
    </svg>
  );
}
