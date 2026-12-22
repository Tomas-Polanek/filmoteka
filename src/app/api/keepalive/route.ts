import { NextRequest, NextResponse } from "next/server";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  // Bez CRON_SECRET na Vercelu cron běží dál; jakmile proměnná existuje, Vercel ji posílá sám.
  const secret = process.env.CRON_SECRET?.trim();
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: "Neoprávněný přístup." }, { status: 401 });
  }

  try {
    // Funkci health() zakládá migrace 0005_health.sql Knihotéky, databáze je společná.
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/health`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
      },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok || (await res.json()) !== true) throw new Error(`health(): HTTP ${res.status}`);
    return NextResponse.json({ ok: true, timestamp: new Date().toISOString() });
  } catch (e) {
    console.error("keepalive:", e);
    return NextResponse.json({ ok: false, error: "Databáze neodpověděla." }, { status: 502 });
  }
}
