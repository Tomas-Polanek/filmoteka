# ADR 0005: Vyhodnocení „tenký klient v Next.js“

- **Stav:** přijato (doporučení: **teď nepřepisovat**, vybrané kroky dělat postupně)
- **Datum:** 2026-12-09

## Otázka

Z poznámek k projektu: *„Vyhodnocení projektu, zda by nebylo lepší udělat tenkého klienta přes React Next.js,
výsledek možná podobný, snazší realizace.“*

Poznámka vznikla v době nativní SwiftUI aplikace. Její první polovinu už vyřešil přepis na Next.js PWA
ve verzi 0.5.0 ([ADR 0001](0001-webova-pwa-v-nextjs.md)): výsledek je opravdu podobný a vývoj i nasazení
jsou výrazně snazší. Zbývá otázka, jestli má být webová aplikace **tenký klient**, tedy jestli data a logiku
přesunout z prohlížeče na server Next.js.

## Současná architektura (0.8.0)

```
Prohlížeč (PWA, React, vše "use client")
 ├── supabase-js ──────────────▶ Supabase PostgREST (viewings, watchlist, titles, profiles,
 │                                integrations, feedback) – oprávnění hlídá RLS
 ├── supabase-js auth ─────────▶ Supabase Auth (session v localStorage)
 ├── /api/tmdb/* ─────▶ Next.js routa (cache) ─▶ Edge Function tmdb ─▶ TMDB
 └── /api/admin ──────▶ Next.js routa ─────────▶ Edge Function admin (service role)
Vercel Cron ─▶ /api/keepalive ─▶ Supabase
Jellyfin skript (Pi) ─▶ Supabase RPC integration_add_viewings
```

- Jediná stránka `src/app/page.tsx` je `"use client"`; přepínání záložek je stav Reactu, ne routy.
- 15 komponent (~4 700 řádků TSX); Supabase se volá přímo z prohlížeče (`supabase.from(...)` v 6 komponentách, v `page.tsx` a v knihovnách `src/lib/`).
- Server Next.js dělá jen 3 tenké proxy routy a hosting statických souborů.
- **Bezpečnost nestojí na klientovi**, ale na RLS v Postgresu ([ADR 0002](0002-supabase-postgres-s-rls.md)).
- Service worker ani offline režim zatím nejsou.

Je to tedy „tlustý“ klient s tenkým serverem, ale s bezpečnou databází: přesně ten model, pro který je
Supabase navržená.

## Co by tenký klient znamenal

| Oblast | Dnes | Tenký klient |
|---|---|---|
| Načtení dat | prohlížeč po načtení JS volá Supabase | React Server Components načtou data na serveru, HTML přijde hotové |
| Zápisy | `supabase.from().insert()` v komponentě | Server Actions / API routy, validace na serveru |
| Přihlášení | session v `localStorage` | session v httpOnly cookie (`@supabase/ssr`), middleware obnovuje token |
| Navigace | záložky ve stavu Reactu | routy `/denik`, `/chci-videt`, `/kalendar`, `/titul/[id]` (sdílitelné odkazy, tlačítko Zpět) |
| Supabase z prohlížeče | ano | ne (jen přes server) |

## Přínosy

- Rychlejší první zobrazení deníku (hlavně na pomalém mobilu): data přijdou v HTML, méně JS.
- Skutečné URL pro záložky a detail titulu (sdílení odkazu, historie prohlížeče).
- Jedno místo pro validaci a business logiku, snazší přidání dalších klientů nebo integrací.
- Token v httpOnly cookie místo `localStorage` (menší dopad případného XSS).

## Náklady a rizika

- **Práce:** auth přes cookies + middleware (~0,5–1 den), přesun čtení do Server Components a zápisů do
  Server Actions v ~10 komponentách (~3–5 dní), routy místo záložek (~1 den), testy a ladění PWA na iPhonu
  (~1 den). **Celkem zhruba 5–8 pracovních dní**, prakticky přepis datové vrstvy celé aplikace.
- Každá interakce jde přes server Next.js: na **Vercel Hobby** víc volání funkcí (limity free tieru)
  a na **Raspberry Pi** vyšší latence a zátěž (dnes Pi jen servíruje statické soubory).
- Interaktivní části (filtry, řazení, kalendář, modaly) zůstanou klientské; „tenkost“ by byla jen částečná.
- Případný budoucí offline režim PWA je s tlustým klientem jednodušší.
- Riziko regresí v UI, které je teď odladěné na iPhonu i počítači.

## Rozhodnutí

**Celý přepis na tenkého klienta teď nedělat.** Pro pár uživatelů, s bezpečností v RLS a free tiery
je dnešní architektura vhodná a přepis by stál ~1–2 týdny práce bez viditelného přínosu pro uživatele.

Místo toho postupně a jen když to přinese konkrétní užitek:
1. **Routy místo záložek** (`/denik`, `/titul/[typ]/[id]` …), zatím stále jako klientské komponenty:
   sdílitelné odkazy a funkční Zpět, malé riziko.
2. **Datovou vrstvu sjednotit v `src/lib/`** (dnes část dotazů žije přímo v komponentách). Usnadní to
   testy i případný pozdější přesun na server.
3. Server Components / Server Actions použít jen pro **nové** části, kde dávají smysl (např. veřejné
   stránky nebo SEO), ne pro existující deník.

## Kdy rozhodnutí přehodnotit

- Aplikace se otevře veřejnosti (registrace, SEO, sdílené veřejné profily).
- Měření ukáže pomalé první načtení deníku na mobilu (např. LCP > 2,5 s).
- Přibude logika, kterou nejde bezpečně vyjádřit v RLS a musela by běžet na serveru.
