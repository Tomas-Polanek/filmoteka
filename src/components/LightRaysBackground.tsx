"use client";

import { useEffect, useState } from "react";
import LightRays from "./LightRays";

function readTheme(): { dark: boolean; accent: string } {
  if (typeof window === "undefined") {
    return { dark: true, accent: "#007aff" };
  }
  const root = document.documentElement;
  const explicit = root.getAttribute("data-theme");
  const dark =
    explicit === "dark" ||
    (explicit !== "light" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);
  const accent = getComputedStyle(root).getPropertyValue("--accent").trim() || "#007aff";
  return { dark, accent };
}

/**
 * Cinema Projector Spotlight background powered by React Bits <LightRays />.
 * - Dark mode: warm 35mm tungsten-champagne projector beam (#f5ca82) shining down into
 *   Filmoteka's deep cinema-navy glass (classic teal & amber film grading), with drifting
 *   projector haze, subtle analog grain, real-time hand-in-beam cursor shadows, and click pulses.
 * - Light mode: airy accent-tinted daylight spotlight using LightRays' native lightMode shader.
 */
export function LightRaysBackground() {
  const [theme, setTheme] = useState<{ dark: boolean; accent: string }>({
    dark: true,
    accent: "#007aff",
  });

  useEffect(() => {
    const sync = () => setTheme(readTheme());
    sync();

    const mql = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    mql?.addEventListener("change", sync);

    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["style", "data-theme"] });

    return () => {
      observer.disconnect();
      mql?.removeEventListener("change", sync);
    };
  }, []);

  return (
    <div className="light-rays-bg" aria-hidden="true">
      <LightRays
        raysOrigin="top-center"
        raysColor={theme.dark ? "#ff7b1a" : theme.accent}
        raysSpeed={0.65}
        lightSpread={0.55}
        rayLength={2.9}
        rayDensity={1.15}
        tilt={-4}
        raySharpness={0.32}
        glow={theme.dark ? 0.78 : 0.5}
        haze={theme.dark ? 0.4 : 0.28}
        atmosphere={theme.dark ? 0.35 : 0.75}
        intensity={theme.dark ? 0.96 : 0.75}
        fadeDistance={1.15}
        saturation={1.2}
        followMouse
        mouseInfluence={0.12}
        cursorShadow
        clickPulse
        noiseAmount={theme.dark ? 0.045 : 0.015}
        intro
        lightMode={!theme.dark}
        opacity={theme.dark ? 0.78 : 0.42}
      />
    </div>
  );
}
