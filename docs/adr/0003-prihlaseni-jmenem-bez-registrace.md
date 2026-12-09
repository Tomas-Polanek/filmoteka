# ADR 0003: Přihlášení jménem a heslem, účty zakládá správce

- **Stav:** přijato
- **Datum:** 2026-11-23 (migrace 0005, zpětně zapsáno 2026-12-09)

## Kontext

Aplikaci používá pár známých lidí. Nechceme sbírat e-maily, posílat potvrzovací maily (limity free tieru)
ani řešit veřejnou registraci a spam. Rodinné sdílení deníků (migrace 0004) bylo v migraci 0005 zrušeno.

## Rozhodnutí

- Přihlášení **uživatelským jménem a heslem** přes Supabase Auth. Interně se jméno mapuje na e-mail
  `<jméno>@users.filmoteka.app`, který se nikde neukazuje a nikam se neposílá.
- **Veřejná registrace je vypnutá** („Allow new users to sign up“ = off). Účty zakládá, maže a hesla
  nastavuje **správce** (`profiles.role = 'admin'`) přes Edge Function `admin`.
- Zapomenuté heslo nastaví správce; poslední správce si ho nastaví v SQL Editoru.
- Tabulka `public.profiles` drží jméno, roli a nastavení; vzniká triggerem při založení uživatele.

## Zvažované možnosti

| Možnost | Pro | Proti |
|---|---|---|
| E-mail + heslo, veřejná registrace | standard, reset hesla e-mailem | sbírání e-mailů, spam, limity e-mailů zdarma |
| Magic link / OAuth (Google, Apple) | bez hesel | závislost na e-mailu nebo cizím účtu, složitější nastavení |
| **Jméno + heslo, účty od správce** | jednoduché, soukromé, nic se neposílá | ruční zakládání účtů a reset hesla správcem |

## Důsledky

- Správce vidí seznam účtů, ale ne jejich deníky (RLS, [ADR 0002](0002-supabase-postgres-s-rls.md)).
- Pro testery je potřeba účet od správce; zpětná vazba testerů je proto jen pro přihlášené.
- Kdyby se aplikace otevírala veřejnosti, toto ADR se nahradí (registrace, reset hesla e-mailem).
