# ADR 0004: TMDB jen přes Edge Function a API routu

- **Stav:** přijato
- **Datum:** 2026-11-22 (verze 0.3.0, zpětně zapsáno 2026-12-09)

## Kontext

Názvy, plakáty, herci a sezóny pocházejí z TMDB. Klíč k TMDB nesmí být v kódu aplikace, který si kdokoli
stáhne, a proxy nesmí sloužit jako otevřený přístup k TMDB pro cizí lidi.

## Rozhodnutí

Aplikace volá `/api/tmdb/...` (Next.js routa), ta volá Supabase Edge Function `tmdb`, která přidá
`TMDB_TOKEN` (secret v Supabase). Obě vrstvy:
- pouštějí jen přihlášené uživatele (ověření tokenu přes Supabase Auth),
- mají **whitelist** cest (`search/multi`, detail filmu/seriálu, sezóna, filmografie osoby) a parametrů.

Next.js routa navíc drží odpovědi 30 minut v paměti a posílá `Cache-Control: private`, aby je nesdílela CDN.

## Zvažované možnosti

| Možnost | Pro | Proti |
|---|---|---|
| Klíč přímo v aplikaci | nejjednodušší | klíč veřejný, kdokoli ho zneužije |
| Jen Next.js routa s klíčem v env Vercelu | o vrstvu méně | klíč by musel být na Vercelu i na Pi |
| **Edge Function + Next.js routa** | klíč jen v Supabase, stejné chování na Vercelu i Pi, cache blízko uživatele | dvě vrstvy, whitelist ve dvou souborech |

## Důsledky

- Nová TMDB cesta se musí přidat do `ALLOWED_PATHS` v `src/app/api/tmdb/[...path]/route.ts`
  **i** v `supabase/functions/tmdb/index.ts`, a do `docs/openapi.yaml`.
