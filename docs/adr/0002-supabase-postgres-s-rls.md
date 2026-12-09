# ADR 0002: Supabase (Postgres) a oprávnění přes Row Level Security

- **Stav:** přijato
- **Datum:** 2026-11-22 (zpětně zapsáno 2026-12-09)

## Kontext

Deník je soukromý: každý uživatel smí vidět jen svá zhlédnutí, ani správce ne. Potřebujeme databázi,
přihlašování a malé serverové funkce zdarma a bez vlastního backendu, který by se musel provozovat.

## Rozhodnutí

**Supabase Free**: Postgres, Supabase Auth a Edge Functions. Oprávnění vynucuje **Row Level Security**
přímo v databázi (`auth.uid() = user_id`), ne kód aplikace. Klient volá PostgREST (`/rest/v1/...`) s tokenem
přihlášeného uživatele. Schéma je ve verzovaných migracích `supabase/migrations/NNNN_*.sql` a izolaci dat
hlídají testy nad PGlite (`npm run test:db`).

Operace, které RLS nestačí, běží jako:
- `security definer` SQL funkce s vlastní kontrolou (`integration_add_viewings` ověřuje token Jellyfinu),
- Edge Function se service role klíčem (`admin` pro správu účtů).

## Zvažované možnosti

| Možnost | Pro | Proti |
|---|---|---|
| **Supabase** | Postgres + Auth + funkce zdarma, RLS, SQL migrace | Free projekt se po 7 dnech nečinnosti uspí, limity free tieru |
| Firebase | realtime, jednoduché SDK | NoSQL, pravidla méně čitelná než SQL, vendor lock-in |
| Vlastní backend + DB | plná kontrola | provoz, zabezpečení a hosting navíc |

## Důsledky

- Bezpečnost nezávisí na klientovi: i kdyby někdo volal API ručně, RLS ho pustí jen k jeho datům.
  Proto může být klient „tlustý“ a mluvit s databází napřímo.
- Každá nová tabulka musí mít RLS a test v `supabase/test/` (např. `feedback` v migraci 0008).
- Proti uspání projektu běží Vercel Cron na `/api/keepalive` každé 4 dny.
- Migrace se dnes aplikují ručně v SQL Editoru (README, krok 1).
