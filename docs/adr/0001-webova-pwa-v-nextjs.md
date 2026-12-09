# ADR 0001: Webová PWA v Next.js místo nativní iOS aplikace

- **Stav:** přijato
- **Datum:** 2026-11-24 (verze 0.5.0, zpětně zapsáno 2026-12-09)

## Kontext

Filmotéka začala 22. 11. 2026 jako nativní aplikace ve SwiftUI. Nativní iOS aplikace bez placeného Apple
Developer účtu ale na iPhonu po 7 dnech vyprší, potřebuje Mac a Xcode pro každou změnu a nejde otevřít na
počítači. Uživatelů je pár, hlavně na iPhonu, a vše musí běžet zdarma.

## Rozhodnutí

Aplikaci jsme přepsali na **Next.js (App Router) + React + TypeScript** jako **PWA**. Na iPhonu se přidá na plochu
ze Safari a běží na celou obrazovku. Hosting je **Vercel Hobby** s automatickým nasazením z `main`, záložně
Raspberry Pi s Tailscale Funnel.

## Zvažované možnosti

| Možnost | Pro | Proti |
|---|---|---|
| SwiftUI (nativní) | nejlepší iOS dojem, offline | vyprší po 7 dnech bez placeného účtu, jen iOS, vyžaduje Mac |
| React Native / Expo | jeden kód pro iOS i Android | stejný problém s podpisem pro iOS, složitější build |
| **Next.js PWA** | zdarma, bez App Storu a bez vypršení, funguje i na počítači, nasazení `git push` | omezení PWA na iOS (notifikace, offline), méně „nativní“ |

## Důsledky

- Jedna kódová základna pro iPhone i počítač (responzivní rozložení se sidebarem).
- Data i logika oprávnění zůstaly v Supabase ([ADR 0002](0002-supabase-postgres-s-rls.md)), takže přepis
  se týkal jen UI. Migrace databáze se neměnily.
- Aplikace je dnes **tlustý klient**: stránka je `"use client"`, data čte prohlížeč přímo ze Supabase.
  Jestli to změnit, řeší [ADR 0005](0005-tenky-klient-v-nextjs.md).
