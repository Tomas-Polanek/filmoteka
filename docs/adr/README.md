# Architecture Decision Records (ADR)

Krátké záznamy důležitých architektonických rozhodnutí: proč je Filmotéka postavená tak, jak je.
Formát podle [Michaela Nygarda](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions).

- Nové rozhodnutí = nový soubor `NNNN-nazev.md` podle [šablony](0000-sablona.md), číslo o jedna vyšší než poslední.
- Přijaté ADR se nepřepisují. Když se rozhodnutí změní, vznikne nové ADR a staré dostane stav „nahrazeno ADR NNNN“.

| ADR | Rozhodnutí | Stav |
|---|---|---|
| [0001](0001-webova-pwa-v-nextjs.md) | Webová PWA v Next.js místo nativní iOS aplikace | přijato |
| [0002](0002-supabase-postgres-s-rls.md) | Supabase (Postgres) a oprávnění přes Row Level Security | přijato |
| [0003](0003-prihlaseni-jmenem-bez-registrace.md) | Přihlášení jménem a heslem, účty zakládá správce | přijato |
| [0004](0004-tmdb-pres-edge-function.md) | TMDB jen přes Edge Function a API routu | přijato |
| [0005](0005-tenky-klient-v-nextjs.md) | Vyhodnocení: tenký klient (server-side) v Next.js | přijato (zatím ne) |

API je popsané v [`../openapi.yaml`](../openapi.yaml), v aplikaci na `/api-docs`.
