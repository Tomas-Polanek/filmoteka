"use client";

import React, { useEffect, useState } from "react";
import {
  Bookmark,
  Calendar,
  ExternalLink,
  Film,
  Github,
  Lock,
  LogIn,
  Monitor,
  Radio,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { APP_VERSION } from "@/lib/changelog";
import { AuthView } from "@/components/AuthView";

type DeviceMode = "desktop" | "iphone";

interface DemoSlide {
  id: string;
  label: string;
  src: string;
  caption: string;
}

const DESKTOP_SLIDES: DemoSlide[] = [
  {
    id: "denik",
    label: "Deník",
    src: "/demo/desktop-denik.webp",
    caption: "Přehled zhlédnutých filmů a seriálů s vyhledáváním, filtry a rychlým hodnocením.",
  },
  {
    id: "detail",
    label: "Detail titulu",
    src: "/demo/desktop-detail.webp",
    caption: "Plakáty v plné kvalitě, český popis z TMDB, historie všech zhlédnutí, poznámky a místo.",
  },
  {
    id: "chci-videt",
    label: "Chci vidět",
    src: "/demo/desktop-chci-videt.webp",
    caption: "Seznam filmů a seriálů na později připravený k okamžitému zápisu po zhlédnutí.",
  },
  {
    id: "kalendar",
    label: "Kalendář",
    src: "/demo/desktop-kalendar.webp",
    caption: "Měsíční kalendář a časová osa s přehledem, kdy jsi jaký film nebo epizodu viděl.",
  },
];

const IPHONE_SLIDES: DemoSlide[] = [
  {
    id: "denik",
    label: "Deník",
    src: "/demo/iphone-denik.webp",
    caption: "PWA rozhraní pro iPhone se spodní navigací pro pohodlné ovládání jednou rukou.",
  },
  {
    id: "detail",
    label: "Detail",
    src: "/demo/iphone-detail.webp",
    caption: "Detail filmu nebo seriálu včetně hodnocení, místa sledování a poznámek.",
  },
  {
    id: "pridat",
    label: "Přidat",
    src: "/demo/iphone-pridat.webp",
    caption: "Rychlé vyhledávání v TMDB v češtině s automatickým doplněním plakátu a roku.",
  },
  {
    id: "chci-videt",
    label: "Chci vidět",
    src: "/demo/iphone-chci-videt.webp",
    caption: "Watchlist vždy po ruce, když vybíráš film na večer.",
  },
  {
    id: "kalendar",
    label: "Kalendář",
    src: "/demo/iphone-kalendar.webp",
    caption: "Přehled zhlédnutí v kalendáři po dnech i měsících přímo v telefonu.",
  },
];

const FEATURES = [
  {
    icon: Search,
    title: "České vyhledávání z TMDB",
    desc: "Zadej název filmu nebo seriálu a Filmotéka automaticky doplní český název, plakát, rok, žánry i popis.",
  },
  {
    icon: Film,
    title: "Deník zhlédnutí a re-watche",
    desc: "Zapisuj každé zhlédnutí zvlášť — datum, hodnocení, vlastní místa (Kino, Netflix, Doma…) a osobní poznámky.",
  },
  {
    icon: Radio,
    title: "Automatické propojení s Jellyfinem",
    desc: "Dokoukané filmy a epizody z vlastního Jellyfin serveru se samy zapíšou do deníku i s doplněním plakátu.",
  },
  {
    icon: Calendar,
    title: "Kalendář a časová osa",
    desc: "Prohlížej si přehledně v mřížce kalendáře nebo na časové ose, na co ses díval minulý týden i před lety.",
  },
  {
    icon: Bookmark,
    title: "Seznam Chci vidět",
    desc: "Ukládej si tipy na filmy a seriály do vlastního watchlistu a po zhlédnutí je jedním kliknutím přesuň do deníku.",
  },
  {
    icon: Sparkles,
    title: "Liquid Glass PWA pro iPhone i PC",
    desc: "Přidej si aplikaci na plochu iPhonu bez App Storu. Podporuje světlý i tmavý režim a vlastní akcentní barvy.",
  },
];

const GITHUB_URL = "https://github.com/Tomas-Polanek/filmoteka";

export function LandingPage() {
  const [showLogin, setShowLogin] = useState(false);
  const [device, setDevice] = useState<DeviceMode>("desktop");
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("login") === "1") {
        setShowLogin(true);
      }
      if (window.innerWidth < 768) {
        setDevice("iphone");
      }
    }
  }, []);

  useEffect(() => {
    if (!showLogin) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowLogin(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showLogin]);

  const slides = device === "desktop" ? DESKTOP_SLIDES : IPHONE_SLIDES;
  const activeSlide = slides[slideIdx] ?? slides[0];

  function handleDeviceChange(next: DeviceMode) {
    setDevice(next);
    setSlideIdx(0);
  }

  return (
    <div className="landing-page">
      <div className="cinema-ambient-bg" aria-hidden="true">
        <div className="cinema-orb orb-1" />
        <div className="cinema-orb orb-2" />
        <div className="cinema-orb orb-3" />
        <div className="cinema-grid-overlay" />
      </div>

      <header className="landing-header">
        <div className="landing-header-inner">
          <div className="landing-brand">
            <span className="app-icon landing-brand-icon">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icon.svg" alt="Filmotéka" />
            </span>
            <span className="landing-brand-name">Filmotéka</span>
            <span className="landing-version-pill">v{APP_VERSION}</span>
          </div>

          <div className="landing-header-actions">
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="landing-ghost-btn"
            >
              <Github size={16} />
              <span className="landing-hide-sm">GitHub</span>
            </a>
            <button
              type="button"
              className="btn-primary landing-login-btn"
              onClick={() => setShowLogin(true)}
            >
              <LogIn size={16} />
              <span>Přihlásit se</span>
            </button>
          </div>
        </div>
      </header>

      <main className="landing-main">
        <section className="landing-hero">
          <div className="landing-badge">
            <ShieldCheck size={14} />
            <span>Soukromý filmový deník • Open-source (MIT)</span>
          </div>

          <h1 className="landing-title">
            Tvůj osobní deník filmů <span className="landing-title-accent">a seriálů</span>
          </h1>

          <p className="landing-subtitle">
            Rychlá česká PWA aplikace pro evidenci zhlédnutých filmů, seriálů a seznamu Chci vidět
            s vyhledáváním v TMDB, kalendářem i automatickým propojením na Jellyfin.
          </p>

          <div className="landing-cta-row">
            <button
              type="button"
              className="btn-primary landing-cta-primary"
              onClick={() => setShowLogin(true)}
            >
              <LogIn size={18} />
              <span>Přihlásit se do účtu</span>
            </button>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="landing-cta-secondary"
            >
              <Github size={18} />
              <span>Zdrojový kód na GitHubu</span>
              <ExternalLink size={14} />
            </a>
          </div>

          <div className="landing-pills">
            <span>PWA pro iPhone i PC</span>
            <span>TMDB v češtině</span>
            <span>Propojení s Jellyfinem</span>
          </div>
        </section>

        <section className="landing-showcase" aria-label="Ukázka rozhraní">
          <div className="landing-showcase-bar">
            <div className="landing-segmented" role="tablist" aria-label="Zařízení">
              <button
                type="button"
                role="tab"
                aria-selected={device === "desktop"}
                className={device === "desktop" ? "active" : ""}
                onClick={() => handleDeviceChange("desktop")}
              >
                <Monitor size={15} />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={device === "iphone"}
                className={device === "iphone" ? "active" : ""}
                onClick={() => handleDeviceChange("iphone")}
              >
                <Smartphone size={15} />
                <span>iPhone</span>
              </button>
            </div>

            <div className="landing-slide-tabs" role="tablist" aria-label="Obrazovky">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={slideIdx === idx}
                  className={`landing-slide-tab ${slideIdx === idx ? "active" : ""}`}
                  onClick={() => setSlideIdx(idx)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className={`landing-device-stage ${device === "iphone" ? "is-iphone" : "is-desktop"}`}>
            <div className={device === "iphone" ? "landing-phone-frame" : "landing-desktop-frame"}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={`${device}-${activeSlide.id}`}
                src={activeSlide.src}
                alt={`Filmotéka — ${activeSlide.label} (${device})`}
                className="landing-demo-img"
              />
            </div>
            <p className="landing-slide-caption">{activeSlide.caption}</p>
          </div>
        </section>

        <section className="landing-section">
          <div className="landing-section-head">
            <h2>Co všechno Filmotéka umí</h2>
            <p>Navržená pro každodenní používání na telefonu i počítači v Liquid Glass designu.</p>
          </div>

          <div className="landing-bento">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <article key={f.title} className="landing-feature-card">
                  <div className="landing-feature-icon">
                    <Icon size={20} />
                  </div>
                  <h3>{f.title}</h3>
                  <p>{f.desc}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="landing-section">
          <div className="landing-private-card">
            <div className="landing-private-icon">
              <Lock size={22} />
            </div>
            <div className="landing-private-body">
              <h2>Soukromý provoz bez veřejné registrace</h2>
              <p>
                Tato instance slouží pro soukromé použití — <strong>veřejná registrace je vypnutá</strong>{" "}
                a nové účty zakládá výhradně administrátor. Celý projekt je ale open-source pod{" "}
                <strong>MIT licencí</strong>, takže si vlastní Filmotéku zdarma nasadíš během pár
                minut na Vercel a Supabase.
              </p>
              <div className="landing-private-actions">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setShowLogin(true)}
                >
                  <LogIn size={16} />
                  <span>Mám účet — přihlásit se</span>
                </button>
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="landing-cta-secondary"
                >
                  <Github size={16} />
                  <span>Návod k vlastnímu nasazení</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <span>Filmotéka v{APP_VERSION} • MIT License</span>
        <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
          github.com/Tomas-Polanek/filmoteka
        </a>
      </footer>

      {showLogin && <AuthView onClose={() => setShowLogin(false)} />}
    </div>
  );
}
