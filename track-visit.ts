import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const clip = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : null);

// Best-effort guess from the User-Agent string only. Browsers do not reveal an exact device model.
function describe(ua: string | null) {
  const s = ua ?? "";
  const os = /Windows/i.test(s) ? "Windows" : /Android/i.test(s) ? "Android" : /iPhone|iPad|iOS/i.test(s) ? "iOS/iPadOS" : /Mac OS X/i.test(s) ? "macOS" : /Linux/i.test(s) ? "Linux" : "Unknown OS";
  const br = /Edg\//.test(s) ? "Edge" : /OPR\//.test(s) ? "Opera" : /Chrome\//.test(s) ? "Chrome" : /Firefox\//.test(s) ? "Firefox" : /Safari\//.test(s) ? "Safari" : "Unknown browser";
  const kind = /Mobi|iPhone|Android.*Mobile/i.test(s) ? "Mobile" : /iPad|Tablet|Android/i.test(s) ? "Tablet" : "Desktop";
  return { os, br, kind };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });
  let b: any;
  try { b = await req.json(); } catch { return new Response("Bad request", { status: 400, headers: cors }); }

  const row = {
    path: clip(b.path, 200),
    referrer: clip(b.referrer, 300),
    user_agent: clip(req.headers.get("user-agent"), 300),
    language: clip(b.language, 20),
    screen: clip(b.screen, 20),
    timezone: clip(b.timezone, 60),
  };

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // simple flood guard
  const since = new Date(Date.now() - 60_000).toISOString();
  const { count } = await sb.from("visits").select("id", { count: "exact", head: true }).gte("created_at", since);
  if ((count ?? 0) > 100) return new Response("Too many requests", { status: 429, headers: cors });

  const { error } = await sb.from("visits").insert(row);
  if (error) return new Response("Could not record visit", { status: 500, headers: cors });

  const hook = Deno.env.get("DISCORD_WEBHOOK_URL");
  if (hook) {
    const d = describe(row.user_agent);
    const fields = [
      { name: "Page", value: row.path || "/", inline: true },
      { name: "Device type", value: d.kind, inline: true },
      { name: "System", value: `${d.os} · ${d.br}`, inline: true },
      { name: "Referrer", value: row.referrer || "Direct or unknown", inline: false },
      { name: "Language / time zone", value: `${row.language ?? "?"} · ${row.timezone ?? "?"}`, inline: true },
      { name: "Screen", value: row.screen ?? "?", inline: true },
    ];
    await fetch(hook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "Al Mubin Universe",
        allowed_mentions: { parse: [] },
        embeds: [{ title: "New visitor", color: 0xffffff, fields, timestamp: new Date().toISOString() }],
      }),
    }).catch(() => {});
  }

  return new Response(JSON.stringify({ ok: true }), { headers: { ...cors, "Content-Type": "application/json" } });
});
