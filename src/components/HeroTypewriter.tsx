"use client";

import React, { useEffect, useState } from "react";

const WORDS = [
  "record",
  "dossier",
  "entity",
  "vendor",
  "company",
  "claim",
  "history",
];

export function HeroTypewriter() {
  const [wordIndex, setWordIndex] = useState(0);
  const [displayed, setDisplayed] = useState(WORDS[0]);
  const [phase, setPhase] = useState<"pausing" | "deleting" | "typing">("pausing");
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;

    const currentWord = WORDS[wordIndex];
    let timeout: ReturnType<typeof setTimeout>;

    if (phase === "pausing") {
      timeout = setTimeout(() => {
        setPhase("deleting");
      }, 3600);
    } else if (phase === "deleting") {
      if (displayed.length > 0) {
        timeout = setTimeout(() => {
          setDisplayed(currentWord.slice(0, displayed.length - 1));
        }, 85);
      } else {
        timeout = setTimeout(() => {
          setWordIndex((prev) => (prev + 1) % WORDS.length);
          setPhase("typing");
        }, 450);
      }
    } else if (phase === "typing") {
      if (displayed.length < currentWord.length) {
        timeout = setTimeout(() => {
          setDisplayed(currentWord.slice(0, displayed.length + 1));
        }, 145);
      } else {
        setPhase("pausing");
      }
    }

    return () => clearTimeout(timeout);
  }, [displayed, phase, wordIndex, reducedMotion]);

  return (
    <span
      className="font-serif italic font-normal bg-brand-champagne text-ink border border-brand-gold/40 px-3.5 sm:px-5 py-0.5 rounded-[12px] inline-flex items-baseline align-baseline min-w-[1.8ch]"
      aria-live="polite"
      aria-atomic="true"
    >
      <span>{reducedMotion ? WORDS[0] : displayed || "\u00A0"}</span>
      {!reducedMotion && (
        <span
          aria-hidden="true"
          className="inline-block w-[2px] h-[0.78em] bg-brand-gold ml-1 translate-y-[0.04em] rounded-full animate-caret-blink"
        />
      )}
    </span>
  );
}

