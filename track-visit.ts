import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const clip = (v: unknown, n: number) => (typeof v === "string" && v ? v.slice(0, n) : null);

// Best-effort parsing of the User-Agent. Browsers do not reveal an exact device model;
// Android Chrome can share a model through client hints, iPhone/iPad never do.
function parse(ua: string) {
  const s = ua || "";
  let os = "Unknown", osv: string | null = null;
  let m: RegExpMatchArray | null;
  if ((m = s.match(/Windows NT ([\d.]+)/))) { os = "Windows"; osv = ({ "10.0": "10/11", "6.3": "8.1", "6.2": "8", "6.1": "7" } as Record<string, string>)[m[1]] || m[1]; }
  else if ((m = s.match(/Android ([\d.]+)/))) { os = "Android"; osv = m[1]; }
  else if ((m = s.match(/(?:iPhone|CPU) OS ([\d_]+)/)) && /iPhone|iPad|iPod/.test(s)) { os = /iPad/.test(s) ? "iPadOS" : "iOS"; osv = m[1].replace(/_/g, "."); }
  else if ((m = s.match(/Mac OS X ([\d_]+)/))) { os = "macOS"; osv = m[1].replace(/_/g, "."); }
  else if (/CrOS/.test(s)) os = "ChromeOS";
  else if (/Linux/.test(s)) os = "Linux";
  let browser = "Unknown";
  if ((m = s.match(/Edg\/([\d.]+)/))) browser = "Edge " + m[1].split(".")[0];
  else if ((m = s.match(/OPR\/([\d.]+)/))) browser = "Opera " + m[1].split(".")[0];
  else if ((m = s.match(/SamsungBrowser\/([\d.]+)/))) browser = "Samsung Internet " + m[1].split(".")[0];
  else if ((m = s.match(/(?:Chrome|CriOS)\/([\d.]+)/))) browser = "Chrome " + m[1].split(".")[0];
  else if ((m = s.match(/(?:Firefox|FxiOS)\/([\d.]+)/))) browser = "Firefox " + m[1].split(".")[0];
  else if ((m = s.match(/Version\/([\d.]+).*Safari/))) browser = "Safari " + m[1].split(".")[0];
  const device = /iPad|Tablet/.test(s) || (/Android/.test(s) && !/Mobile/.test(s)) ? "Tablet" : /Mobi|iPhone|iPod|Android/.test(s) ? "Mobile" : /bot|crawl|spider/i.test(s) ? "Bot" : "Desktop";
  const model = (s.match(/Android [\d.]+; ([^;)]+)/) || [])[1] || null; // Android UA often carries the model
  return { os, osv, browser, device, model };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });
  let b: any;
  try { b = await req.json(); } catch { return new Response("Bad request", { status: 400, headers: cors }); }

  const ua = req.headers.get("user-agent") ?? "";
  const p = parse(ua);
  const hint = clip(b.model, 60); // client-hint model (Android Chrome), if the browser shared it
  const utm = b.utm && typeof b.utm === "object" ? Object.fromEntries(Object.entries(b.utm).slice(0, 6).map(([k, v]) => [String(k).slice(0, 20), String(v).slice(0, 80)])) : null;
  const row = {
    path: clip(b.path, 200),
    referrer: clip(b.referrer, 300),
    user_agent: clip(ua, 300),
    language: clip(b.language, 20),
    screen: clip(b.screen, 20),
    timezone: clip(b.timezone, 60),
    session_id: clip(b.session, 40),
    // location comes from network headers when the host provides them; the IP address itself is never stored
    country: clip(req.headers.get("cf-ipcountry"), 8),
    region: clip(req.headers.get("cf-region"), 60),
    city: clip(req.headers.get("cf-ipcity"), 60),
    os: p.os, os_version: p.osv, browser: p.browser, device_type: p.device,
    device_model: hint || (p.model ? p.model.trim().slice(0, 60) : null),
    utm,
  };

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  const since = new Date(Date.now() - 60_000).toISOString();
  const { count } = await sb.from("visits").select("id", { count: "exact", head: true }).gte("created_at", since);
  if ((count ?? 0) > 100) return new Response("Too many requests", { status: 429, headers: cors });

  const { error } = await sb.from("visits").insert(row);
  if (error) return new Response("Could not record visit", { status: 500, headers: cors });

  const hook = Deno.env.get("DISCORD_WEBHOOK_URL");
  if (hook) {
    const where = [row.city, row.region, row.country].filter(Boolean).join(", ") || (row.timezone ? row.timezone + " (time zone)" : "Unknown");
    const fields = [
      { name: "Page", value: row.path || "/", inline: true },
      { name: "Device", value: [row.device_type, row.device_model].filter(Boolean).join(" \u00b7 "), inline: true },
      { name: "System", value: `${row.os}${row.os_version ? " " + row.os_version : ""} \u00b7 ${row.browser}`, inline: true },
      { name: "Location", value: where, inline: false },
      { name: "Referrer", value: row.referrer || "Direct or unknown", inline: false },
      { name: "Language / screen", value: `${row.language ?? "?"} \u00b7 ${row.screen ?? "?"}`, inline: true },
    ];
    await fetch(hook, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "Al Mubin Universe", allowed_mentions: { parse: [] }, embeds: [{ title: "New visitor", color: 0xffffff, fields, timestamp: new Date().toISOString() }] }),
    }).catch(() => {});
  }

  return new Response(JSON.stringify({ ok: true }), { headers: { ...cors, "Content-Type": "application/json" } });
});
