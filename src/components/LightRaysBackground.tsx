"use client";

import { useEffect, useRef } from "react";

const VERTEX_SHADER = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// Volumetric top-center cinema Spotlight rays (React Bits Light Rays - Spotlight preset),
// tinted dynamically with Filmoteka's --accent color and warm projector ivory-gold core.
const FRAGMENT_SHADER = `
precision highp float;

varying vec2 v_uv;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_mouse;
uniform vec3 u_accent;
uniform float u_dark;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float spotlightBeam(vec2 dir, vec2 axis, float freqA, float freqB, float speed, float spread, float dist) {
  float cosA = dot(dir, axis);
  float cone = pow(max(cosA, 0.0), spread);
  float angle = atan(dir.x, dir.y);
  float w1 = 0.5 + 0.5 * sin(angle * freqA + u_time * speed);
  float w2 = 0.5 + 0.5 * cos(angle * freqB - u_time * (speed * 0.72) + 1.3);
  float shafts = pow(w1 * 0.55 + w2 * 0.45, 1.9);
  float reach = exp(-dist * 0.95) * smoothstep(2.1, 0.02, dist);
  return cone * (0.34 + 0.66 * shafts) * reach;
}

void main() {
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 uv = vec2(v_uv.x, 1.0 - v_uv.y);

  // Top-center cinema projector spotlight origin.
  vec2 origin = vec2(0.5, -0.07);
  vec2 delta = (uv - origin) * vec2(aspect, 1.0);
  float dist = length(delta);
  vec2 dir = delta / max(dist, 0.0001);

  // Spotlight aims straight down and gently leans toward the cursor.
  vec2 target = vec2(mix(0.5, u_mouse.x, 0.24), mix(0.85, max(u_mouse.y, 0.45), 0.14));
  vec2 axis = normalize((target - origin) * vec2(aspect, 1.0));

  // Focused theatrical spotlight cone + wider ambient outer rays.
  float mainBeam = spotlightBeam(dir, axis, 18.0, 31.0, 0.48, 4.2, dist);
  float fineRays = spotlightBeam(dir, axis, 29.0, 47.0, -0.34, 6.0, dist);
  float wideHalo = spotlightBeam(dir, axis, 10.0, 17.0, 0.22, 1.85, dist);

  // Soft projector dust haze drifting slowly down the beam.
  float haze = noise(vec2(atan(dir.x, dir.y) * 5.0, dist * 2.4 - u_time * 0.16));
  float rays = (mainBeam * 0.58 + fineRays * 0.34 + wideHalo * 0.28) * (0.82 + 0.34 * haze);

  // Warm cinema projector source glow near the top center.
  float sourceGlow = exp(-dist * 2.8) * 0.42;
  float strength = clamp(rays + sourceGlow, 0.0, 1.0);

  // Cinema color blend: active Filmoteka --accent color + warm golden-ivory projector core.
  vec3 warmCinema = vec3(1.0, 0.89, 0.72);
  vec3 coreTint = mix(u_accent, warmCinema, smoothstep(0.18, 0.88, strength));
  vec3 beamColor = mix(u_accent * 0.92 + vec3(0.08, 0.06, 0.12), coreTint, 0.62);

  // Adapt intensity cleanly for dark cinema theme vs light Liquid Glass theme.
  float alpha = u_dark > 0.5
    ? clamp(strength * 0.72, 0.0, 0.78)
    : clamp(strength * 0.32, 0.0, 0.36);

  gl_FragColor = vec4(beamColor * alpha, alpha);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function parseHexColor(input: string): [number, number, number] {
  const cleaned = input.trim().replace(/^#/, "");
  if (cleaned.length === 3) {
    const r = parseInt(cleaned[0] + cleaned[0], 16) / 255;
    const g = parseInt(cleaned[1] + cleaned[1], 16) / 255;
    const b = parseInt(cleaned[2] + cleaned[2], 16) / 255;
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return [r, g, b];
  }
  if (cleaned.length === 6) {
    const r = parseInt(cleaned.slice(0, 2), 16) / 255;
    const g = parseInt(cleaned.slice(2, 4), 16) / 255;
    const b = parseInt(cleaned.slice(4, 6), 16) / 255;
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return [r, g, b];
  }
  return [0.0, 0.478, 1.0]; // Default Filmoteka Apple Blue (#007aff)
}

function readThemeState(): { accent: [number, number, number]; dark: boolean } {
  const root = document.documentElement;
  const accentHex = getComputedStyle(root).getPropertyValue("--accent");
  const explicitTheme = root.getAttribute("data-theme");
  const dark =
    explicitTheme === "dark" ||
    (explicitTheme !== "light" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);
  return { accent: parseHexColor(accentHex), dark };
}

/**
 * Cinema Spotlight Light Rays WebGL background for Filmoteka.
 * Automatically tracks Filmoteka's --accent color and Dark/Light theme,
 * leans subtly toward the cursor, pauses when hidden, and respects reduced motion.
 */
export function LightRaysBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      powerPreference: "low-power",
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(program, "a_pos");
    const resLoc = gl.getUniformLocation(program, "u_resolution");
    const timeLoc = gl.getUniformLocation(program, "u_time");
    const mouseLoc = gl.getUniformLocation(program, "u_mouse");
    const accentLoc = gl.getUniformLocation(program, "u_accent");
    const darkLoc = gl.getUniformLocation(program, "u_dark");

    gl.useProgram(program);
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId: number | null = null;
    let targetMouseX = 0.5;
    let targetMouseY = 0.65;
    let mouseX = targetMouseX;
    let mouseY = targetMouseY;
    let theme = readThemeState();
    const startTime = performance.now();

    const syncTheme = () => {
      theme = readThemeState();
      gl.uniform3f(accentLoc, theme.accent[0], theme.accent[1], theme.accent[2]);
      gl.uniform1f(darkLoc, theme.dark ? 1.0 : 0.0);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.floor(window.innerWidth * dpr));
      const h = Math.max(1, Math.floor(window.innerHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(resLoc, w, h);
    };

    const render = (now: number) => {
      mouseX += (targetMouseX - mouseX) * 0.05;
      mouseY += (targetMouseY - mouseY) * 0.05;
      const elapsed = reducedMotion ? 1.4 : (now - startTime) * 0.001;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(timeLoc, elapsed);
      gl.uniform2f(mouseLoc, mouseX, mouseY);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const tick = (now: number) => {
      if (!document.hidden) render(now);
      rafId = window.requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      targetMouseX = e.clientX / Math.max(window.innerWidth, 1);
      targetMouseY = e.clientY / Math.max(window.innerHeight, 1);
      if (reducedMotion) render(performance.now());
    };

    const onResize = () => {
      resize();
      render(performance.now());
    };

    const mql = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    const onSchemeChange = () => {
      syncTheme();
      render(performance.now());
    };
    mql?.addEventListener("change", onSchemeChange);

    const observer = new MutationObserver(() => {
      syncTheme();
      render(performance.now());
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["style", "data-theme"] });

    resize();
    syncTheme();
    render(startTime);

    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      mql?.removeEventListener("change", onSchemeChange);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return <canvas ref={canvasRef} className="light-rays-bg" aria-hidden="true" />;
}
