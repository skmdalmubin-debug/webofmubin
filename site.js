"use strict";
const CFG = window.CFG, sb = supabase.createClient(CFG.url, CFG.key);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
const dev = () => innerWidth < 761 ? "mobile" : innerWidth < 1101 ? "tablet" : "desktop";
const h = (t, p, ...k) => {
  const e = document.createElement(t);
  for (const [a, v] of Object.entries(p || {})) {
    if (a === "class") e.className = v;
    else if (a.startsWith("on")) e.addEventListener(a.slice(2), v);
    else if (v != null && v !== false) e.setAttribute(a, v === true ? "" : v);
  }
  k.flat(2).forEach(c => { if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c)); });
  return e;
};
const safe = u => /^https?:\/\//i.test(u || "") ? u : "";
const pic = (u, alt = "", wrap) => { const s = safe(u); if (!s) return null; const i = h("img", { src: s, alt, loading: "lazy", decoding: "async" }); return wrap ? h("div", { class: wrap + " imgrv" }, i) : i; };
const fd = (d, o = { year: "numeric", month: "short", day: "numeric" }) => d ? new Date(d).toLocaleDateString("en", { ...o, timeZone: "UTC" }) : "";
const fdt = d => d ? new Date(d).toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" }) : "";
const paras = t => String(t || "").split(/\n{2,}/).map(p => p.trim()).filter(Boolean).map(p => h("p", null, p));
const q = async p => { const { data, error } = await p; if (error) throw error; return data; };
const J = a => Array.isArray(a) ? a : [];
const S = { sections: [], styles: {}, brand: {}, hero: {} };
const sec = k => S.sections.find(s => s.key === k) || { key: k, label: k, blurb: "" };
const vis = () => S.sections.filter(s => s.visible).sort((a, b) => a.sort_order - b.sort_order);
const titleOf = k => (CFG.sections.find(s => s.key === k) || {}).title || k;
const failBox = () => h("div", { class: "err" }, "Couldn’t load this part. ", h("br"), h("button", { onclick: () => route() }, "Try again"));
const empty = t => h("p", { class: "empty" }, t);

/* ---------- sound ---------- */
let snd = localStorage.getItem("snd") !== "0", ac;
const ctx = () => { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); return ac; };
function noise(dur, { type = "bandpass", f = 2000, q: Q = 1, g = .2, sweep = 0, when = 0 } = {}) {
  if (!snd || reduce) return;
  try {
    const a = ctx(), n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.6);
    const s = a.createBufferSource(), fl = a.createBiquadFilter(), gn = a.createGain(), t0 = a.currentTime + when;
    fl.type = type; fl.frequency.setValueAtTime(f, t0); if (sweep) fl.frequency.exponentialRampToValueAtTime(Math.max(80, f * sweep), t0 + dur);
    fl.Q.value = Q; gn.gain.value = g; s.buffer = b; s.connect(fl).connect(gn).connect(a.destination); s.start(t0);
  } catch (e) {}
}
function tone(f, d, g = .05, type = "sine", when = 0) {
  if (!snd || reduce) return;
  try { const a = ctx(), o = a.createOscillator(), v = a.createGain(), t0 = a.currentTime + when; o.type = type; o.frequency.value = f; v.gain.setValueAtTime(g, t0); v.gain.exponentialRampToValueAtTime(.0001, t0 + d); o.connect(v).connect(a.destination); o.start(t0); o.stop(t0 + d); } catch (e) {}
}
const SFX = {
  flip() { noise(.36, { f: 1400, sweep: 2.6, q: .8, g: .24 }); noise(.14, { type: "highpass", f: 4200, g: .07, when: .2 }); },
  open() { noise(.8, { type: "lowpass", f: 600, sweep: .4, g: .32 }); tone(70, .6, .09, "triangle"); },
  scratch() { for (let i = 0; i < 6; i++) noise(.06, { type: "highpass", f: 3500, g: .09, when: i * .07 }); },
  thud() { tone(55, .7, .14, "triangle"); tone(110, .4, .06, "sine", .05); },
  clank() { tone(180, .25, .06, "square"); tone(90, .5, .08, "triangle", .1); noise(.5, { type: "lowpass", f: 300, g: .2, when: .2 }); },
  wrong() { tone(110, .35, .07, "sawtooth"); },
  ding() { tone(660, .5, .05); tone(990, .6, .03, "sine", .08); }
};
const sndBtn = () => $("#snd");
function setSnd() { sndBtn().textContent = snd ? "Sound on" : "Sound off"; sndBtn().setAttribute("aria-pressed", snd); }

/* ---------- editable text styles (font / colour / size / position per device) ---------- */
function applyTE(root = document) {
  const d = dev();
  $$("[data-te]", root).forEach(el => {
    const s = S.styles[el.dataset.te]; if (!s) return;
    if (s.font) el.style.fontFamily = "'" + s.font + "',system-ui,sans-serif";
    if (s.color) el.style.color = s.color;
    const sz = s.size && s.size[d]; if (sz) el.style.fontSize = sz + "px";
    const x = (s.x && s.x[d]) || 0, y = (s.y && s.y[d]) || 0;
    el.style.translate = (x || y) ? x + "px " + y + "px" : "";
  });
}
function loadFonts() {
  const used = new Set(); Object.values(S.styles).forEach(s => s && s.font && CFG.fonts.includes(s.font) && used.add(s.font));
  if (!used.size) return;
  const fam = [...used].map(f => "family=" + encodeURIComponent(f).replace(/%20/g, "+")).join("&");
  document.head.append(h("link", { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?" + fam + "&display=swap" }));
}

/* ---------- reveal helpers ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .12 });
const reveal = r => $$(".rv,.imgrv", r).forEach(e => { if (!e.classList.contains("in")) io.observe(e); });
function countUp(el, n) {
  if (reduce) { el.textContent = n; return; }
  const t0 = performance.now(); const f = t => { const p = Math.min(1, (t - t0) / 1200); el.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f);
}
function charReveal(text) {
  const el = h("p", { class: "bio cr" }), spans = [];
  text.split(/(\s+)/).forEach(tok => {
    if (!tok) return;
    if (/^\s+$/.test(tok)) { el.append(tok.includes("\n") ? h("br") : " "); return; }
    const w = h("span", { class: "cw" }); [...tok].forEach(c => { const s = h("span", null, c); spans.push(s); w.append(s); }); el.append(w);
  });
  if (reduce || !spans.length) return el;
  const upd = () => {
    if (!document.body.contains(el)) { removeEventListener("scroll", upd); return; }
    const r = el.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight * .85 - r.top) / (r.height + innerHeight * .4))), n = spans.length;
    spans.forEach((s, i) => { const a = Math.max(0, i / n - .1), b = Math.min(1, i / n + .05); s.style.opacity = .2 + .8 * Math.min(1, Math.max(0, (p - a) / ((b - a) || 1))); });
  };
  spans.forEach(s => s.style.opacity = .2); addEventListener("scroll", upd, { passive: true }); requestAnimationFrame(upd); return el;
}

/* ---------- static art ---------- */
const SEAL = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="22" fill="#b58a2f"/><circle cx="32" cy="32" r="18" fill="none" stroke="#f3dc9a" stroke-width="1.5"/><path d="M32 18l4 8.5 9.3 1.2-6.8 6.4 1.8 9.2L32 38.7 23.7 43.3l1.8-9.2-6.8-6.4 9.3-1.2z" fill="#f3dc9a"/><path d="M20 50l-4 12 8-4 4 6 3-14M44 50l4 12-8-4-4 6-3-14" fill="#8e2b2b"/></svg>';
const WAX = '<svg viewBox="0 0 96 96" aria-hidden="true"><path d="M48 6c9 0 14 6 22 8s14 9 14 18-4 14-4 22 4 14-2 22-14 8-22 10-14-4-22-6-16-8-16-18 4-12 4-22-6-14 0-22 14-8 22-10 12-2 4-2z" fill="#8e2b2b"/><circle cx="48" cy="48" r="28" fill="none" stroke="#b84a4a" stroke-width="2"/><text x="48" y="58" text-anchor="middle" font-size="26" fill="#d97b7b" font-family="Georgia,serif">AM</text></svg>';
const WHEEL = '<svg viewBox="0 0 128 128" aria-hidden="true"><circle cx="64" cy="64" r="58" fill="#59626a" stroke="#20272b" stroke-width="4"/><circle cx="64" cy="64" r="44" fill="none" stroke="#20272b" stroke-width="6"/><g stroke="#20272b" stroke-width="8" stroke-linecap="round"><path d="M64 20v88M20 64h88M33 33l62 62M95 33L33 95"/></g><circle cx="64" cy="64" r="14" fill="#8a949c" stroke="#20272b" stroke-width="4"/></svg>';
const svgEl = (s, c) => { const d = h("div", { class: c }); d.innerHTML = s; return d; };

/* ---------- navigation shell ---------- */
function buildNav() {
  const b = $("#brand"); b.replaceChildren();
  const logo = safe(S.brand.logo_url);
  if (logo) b.append(h("img", { src: logo, alt: S.brand.name || "Al Mubin", style: "height:" + (+S.brand.logo_h || 34) + "px" }));
  else b.append(h("span", { "data-te": "brand.name" }, S.brand.name || "Al Mubin"));
  const r = $("#navr"); r.replaceChildren(h("button", { id: "snd", "aria-pressed": snd, onclick: () => { snd = !snd; localStorage.setItem("snd", snd ? "1" : "0"); setSnd(); SFX.ding(); } }));
  setSnd();
  const c = S.sections.find(s => s.key === "contact" && s.visible);
  if (c) r.append(h("a", { class: "pill", href: "#/contact" }, "Contact"));
  r.append(h("button", { class: "pill dk", id: "menubtn", "aria-expanded": "false", "aria-controls": "menu", "data-te": "menu.button", onclick: () => toggleMenu(true) }, "Menu"));
}
function buildMenu() {
  const m = $("#menu"); m.replaceChildren(h("button", { class: "pill x", onclick: () => toggleMenu(false) }, "Close"), h("a", { href: "#/", "data-te": "menu.item" }, "Home"), ...vis().map(s => h("a", { href: "#/" + s.key, "data-te": "menu.item" }, s.label)));
  $$("a", m).forEach(a => a.addEventListener("click", () => toggleMenu(false)));
}
function toggleMenu(on) { $("#menu").classList.toggle("on", on); $("#menubtn").setAttribute("aria-expanded", on); if (on) $("#menu .x").focus(); }
addEventListener("keydown", e => { if (e.key === "Escape") toggleMenu(false); });

/* ---------- hero (name sits between the background photo and the cut-out of you) ---------- */
function buildHero() {
  const c = S.hero || {}, hero = $("#hero"); hero.replaceChildren(h("div", { class: "fade" }));
  const bg = safe(c.bg_url), fg = safe(c.fg_url);
  if (bg) hero.append(h("img", { class: "hl bg", src: bg, alt: fg ? "" : "Al Mubin", fetchpriority: "high" }));
  const t = h("h1", { class: "title", id: "title", "aria-label": (c.left || "AL") + " " + (c.right || "MUBIN") });
  [[c.left || "AL", "hero.left"], [c.right || "MUBIN", "hero.right"]].forEach(([w, k], wi) => {
    const el = h("span", { class: "w", "data-te": k, "aria-hidden": "true" }); [...w].forEach((ch, i) => el.append(h("span", { style: "--i:" + (i + wi * 3) }, ch))); t.append(el);
  });
  hero.append(t);
  if (fg) hero.append(h("img", { class: "hl fg", src: fg, alt: "Al Mubin" }));
  hero.append(h("div", { class: "shade" }), h("div", { class: "kick-h", "data-te": "hero.kicker" }, c.kicker || ""), h("div", { class: "sub-h", "data-te": "hero.subtitle" }, c.subtitle || ""), h("div", { class: "cue", "aria-hidden": "true" }));
  setHeroVars();
}
function setHeroVars() {
  const t = $("#title"); if (!t) return; const d = (S.hero || {})[dev()] || {};
  t.style.setProperty("--size", d.size || 18); t.style.setProperty("--gap", d.gap || 3); t.style.setProperty("--y", d.y || 0);
}
function scrollHero() {
  if ($("#home").style.display === "none") return;
  const t = $("#title"); if (!t) return; const [w1, w2] = t.children; if (!w1) return;
  const p = Math.min(1, Math.max(0, scrollY / innerHeight)), d = (S.hero || {})[dev()] || {}, tr = reduce ? 0 : (d.travel || 35), dn = reduce ? 0 : p * 26;
  w1.style.transform = "translate(" + (-p * tr) + "vw," + dn + "vh)"; w2.style.transform = "translate(" + (p * tr) + "vw," + dn + "vh)";
  $$(".hl").forEach(i => i.style.transform = "translateY(" + (p * 5) + "vh) scale(" + (1 + p * .05) + ")");
  $("#hero").style.opacity = 1 - Math.max(0, p - .6) * 1.7;
}
addEventListener("scroll", () => requestAnimationFrame(scrollHero), { passive: true });

/* ---------- reusable cards ---------- */
const travelCard = p => h("a", { class: "tcard rv", href: "#/travel/" + encodeURIComponent(p.slug || p.id) },
  h("div", { class: "im" }, pic(p.cover_url, p.place || p.title) || h("div"), h("span", { class: "chip" }, h("span", { "data-te": "travel.place" }, p.place || p.title), h("small", null, fd(p.visited_on, { month: "short", year: "numeric" })))),
  h("div", { class: "tb" }, h("h3", { "data-te": "travel.cardTitle" }, p.title), p.description && h("p", null, p.description), h("span", { class: "sm" }, "See more →")));
const certEl = r => h("article", { class: "cert rv" }, svgEl(SEAL, "seal"), h("div", null,
  h("p", { class: "cy" }, [r.achieved_on ? fd(r.achieved_on, { month: "short", year: "numeric" }) : "", r.category].filter(Boolean).join(" · ")),
  h("h3", { "data-te": "ach.title" }, r.title), r.issuer && h("p", { class: "ci" }, "Awarded by " + r.issuer), r.description && h("p", { class: "cd", "data-te": "ach.text" }, r.description), pic(r.image_url, r.title)));
const NOTE = ["#fff3a8", "#ffd6e0", "#cfe8ff", "#d4f5c9", "#ffe0b5"], ROT = [-2.5, 1.8, -1.2, 2.6, -1.8, 1];
const noteEl = (r, i) => h("article", { class: "note rv", style: "--nc:" + NOTE[i % 5] + ";--r:" + ROT[i % 6] + "deg" },
  safe(r.image_url) && h("div", { class: "ph" }, pic(r.image_url, r.title)), h("time", null, fd(r.memory_date)), h("h3", { "data-te": "memory.text" }, r.title), r.description && h("p", { "data-te": "memory.text" }, r.description));
const companyCard = c => h("a", { class: "ccard rv", href: "#/companies/" + encodeURIComponent(c.slug), style: "--ac:" + (/^#[0-9a-f]{6}$/i.test(c.accent_color) ? c.accent_color : "#1e2429") },
  safe(c.logo_url) && h("div", { class: "lg" }, pic(c.logo_url, c.name + " logo")), h("h3", { "data-te": "company.name" }, c.name), h("p", { "data-te": "company.tagline" }, c.tagline || c.description || ""), h("div", null, h("span", { class: "status" }, c.status)));
const journalRow = r => h("a", { class: "jentry rv", href: "#/journal/" + encodeURIComponent(r.slug) }, h("time", null, fdt(r.published_at)), h("div", null, h("h3", { "data-te": "journal.title" }, r.title), h("p", null, r.excerpt || "")));
const handNote = r => h("div", { class: "note rv", style: "--nc:#f4eedd;--r:" + ROT[(r.message || "").length % 6] + "deg" }, h("p", { style: "font:400 15px/1.8 var(--pen);color:#1f2b4d", "data-te": "guest.msg" }, r.message), h("h3", { style: "text-align:right;margin-top:10px" }, "— " + [r.name, r.location].filter(Boolean).join(", ")));

/* ---------- home previews (each loads when you scroll near it) ---------- */
const PREVIEW = {
  async about(b) {
    const p = await q(sb.from("profile").select("name,headline,bio,photo_url").eq("id", 1).maybeSingle()); if (!p) { b.replaceChildren(empty("Coming soon.")); return; }
    const bio = p.bio || "";
    b.replaceChildren(h("div", { class: "abp" }, pic(p.photo_url, p.name, "abp-im") || h("div"), h("div", null, p.headline && h("p", { class: "lead", "data-te": "about.lead" }, p.headline), charReveal(bio.length > 320 ? bio.slice(0, 320) + "…" : bio))));
  },
  async travel(b) {
    const r = await q(sb.from("travel_places").select("id,title,place,slug,visited_on,cover_url,description").order("sort_order").order("visited_on", { ascending: false }).limit(3));
    b.replaceChildren(r.length ? h("div", { class: "tgrid" }, r.map(travelCard)) : empty("The first trip will appear here."));
  },
  async achievements(b) {
    const r = await q(sb.from("achievements").select("*").order("sort_order").order("achieved_on", { ascending: false }).limit(3));
    if (!r.length) { b.replaceChildren(empty("Nothing here yet.")); return; }
    b.replaceChildren(h("div", null, ...r.map(certEl)));
  },
  async memories(b) {
    const r = await q(sb.from("memories").select("*").order("sort_order").order("memory_date", { ascending: false }).limit(3));
    b.replaceChildren(r.length ? h("div", { class: "board" }, r.map(noteEl)) : empty("No notes pinned yet."));
  },
  async journal(b) {
    const r = await q(sb.from("journal_posts").select("id,title,slug,excerpt,published_at").order("published_at", { ascending: false }).limit(3));
    b.replaceChildren(r.length ? h("div", { class: "jr" }, h("h2", null, "My Journal"), r.map(journalRow)) : empty("No pages written yet."));
  },
  async companies(b) {
    const r = await q(sb.from("companies").select("id,name,slug,logo_url,tagline,description,status,accent_color").order("priority", { ascending: false }).order("sort_order").limit(3));
    b.replaceChildren(r.length ? h("div", { class: "cgrid" }, r.map(companyCard)) : empty("Ventures will appear here."));
  },
  async guestbook(b) {
    const r = await q(sb.from("guestbook_entries").select("name,location,message").order("created_at", { ascending: false }).limit(3));
    b.replaceChildren(r.length ? h("div", { class: "board" }, r.map(handNote)) : empty("Be the first to sign the book."));
  },
  async hidden(b) { b.replaceChildren(h("p", { class: "lead" }, "There is a room behind a steel door. It opens only for people who know the word.")); },
  async capsule(b) {
    const r = await q(sb.from("time_capsules").select("id,title,opens_at").order("opens_at").limit(3));
    b.replaceChildren(r.length ? h("div", { class: "caps" }, r.map(c => h("div", { class: "cap rv" }, svgEl(WAX, "wax"), h("div", null, h("p", { class: "kick" }, new Date(c.opens_at) > new Date() ? "SEALED · OPENS " + fdt(c.opens_at).toUpperCase() : "OPEN"), h("h3", { "data-te": "capsule.title" }, c.title))))) : empty("No capsules sealed yet."));
  },
  async contact(b) { b.replaceChildren(h("p", { class: "lead" }, "Have a project, a question or just want to say hi? Write to me.")); }
};

function buildHome() {
  const box = $("#sections"); box.replaceChildren();
  vis().forEach((s, i) => {
    const el = h("section", { class: "hs", id: "s-" + s.key, "data-key": s.key },
      h("div", { class: "hs-head" }, h("div", null, h("p", { class: "kick", "data-te": "sec." + s.key + ".kick" }, String(i + 1).padStart(2, "0") + " — " + s.label.toUpperCase()), h("h2", { "data-te": "sec." + s.key + ".title" }, titleOf(s.key))), h("p", { class: "blurb", "data-te": "sec." + s.key + ".desc" }, s.blurb || "")),
      h("div", { class: "hs-body" }), h("a", { class: "more", href: "#/" + s.key, "data-te": "sec." + s.key + ".more" }, "See more", h("span", { "aria-hidden": "true" }, "→")));
    box.append(el); lazy.observe(el);
  });
}
const lazy = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; lazy.unobserve(e.target);
  const key = e.target.dataset.key, body = $(".hs-body", e.target); body.replaceChildren(h("div", { class: "skel" }));
  Promise.resolve().then(() => PREVIEW[key] ? PREVIEW[key](body) : null).then(() => { applyTE(e.target); reveal(e.target); })
    .catch(err => { console.error(err); body.replaceChildren(failBox()); });
}), { rootMargin: "250px" });

/* ---------- page helpers ---------- */
const head = (key, label, titleText) => h("header", { class: "pghead" }, h("p", { class: "kick" }, label.toUpperCase()), h("h1", { class: "pt", "data-te": "page." + key + ".title" }, titleText || label), sec(key).blurb && h("p", { class: "intro", "data-te": "page." + key + ".intro" }, sec(key).blurb));
const hasHead = (k, box) => box.append(head(k, sec(k).label));

/* ---------- pages ---------- */
const PAGES = {
  async about(box) {
    hasHead("about", box);
    const p = await q(sb.from("profile").select("*").eq("id", 1).maybeSingle()); if (!p) { box.append(empty("Coming soon.")); return; }
    const facts = J(p.facts).map(f => h("div", null, h("span", { class: "mut" }, f.label || ""), h("span", null, f.value || "")));
    box.append(h("div", { class: "about" }, h("div", { class: "abim" }, pic(p.photo_url, p.name, "rv") || h("div")), h("div", null, p.headline && h("p", { class: "lead", "data-te": "about.lead" }, p.headline), charReveal(p.bio || ""), h("div", { class: "facts" }, facts))));
  },

  async travel(box, arg) {
    if (!arg) {
      hasHead("travel", box);
      const r = await q(sb.from("travel_places").select("id,title,place,slug,visited_on,cover_url,description").order("sort_order").order("visited_on", { ascending: false }));
      box.append(r.length ? h("div", { class: "tgrid" }, r.map(travelCard)) : empty("No trips yet.")); return;
    }
    const isId = /^[0-9a-f-]{36}$/i.test(arg);
    const p = await q(sb.from("travel_places").select("*").eq(isId ? "id" : "slug", arg).maybeSingle());
    if (!p) { box.append(h("h1", { class: "pt" }, "Trip not found")); return; }
    document.title = p.title + " — Al Mubin";
    const photos = await q(sb.from("travel_photos").select("*").eq("place_id", p.id).order("sort_order"));
    box.append(h("div", { class: "thead" }, h("div", null, h("p", { class: "kick" }, [p.place, fd(p.visited_on, { day: "numeric", month: "long", year: "numeric" })].filter(Boolean).join(" · ").toUpperCase()), h("h1", { class: "pt", "data-te": "travel.cardTitle" }, p.title)), p.description && h("p", { class: "lead", "data-te": "travel.caption" }, p.description)));
    if (!photos.length && safe(p.cover_url)) box.append(h("div", { class: "trow" }, h("div", { class: "pic rv" }, pic(p.cover_url, p.title)), h("div")));
    photos.forEach((ph, i) => {
      const pc = h("div", { class: "pic" }, pic(ph.image_url, ph.caption || p.title, "")), px = h("div", { class: "pic rv" }, pic(ph.image_url, ph.caption || p.title));
      const tx = h("div", { class: "tx rv" }, h("span", { class: "no" }, String(i + 1).padStart(2, "0") + " / " + String(photos.length).padStart(2, "0")), h("p", { "data-te": "travel.caption" }, ph.caption || ""));
      box.append(h("section", { class: "trow" }, ...(i % 2 === 0 ? [tx, px] : [px, tx])));
    });
  },

  async achievements(box) {
    hasHead("achievements", box);
    const r = await q(sb.from("achievements").select("*").order("sort_order").order("achieved_on", { ascending: false }));
    if (!r.length) { box.append(empty("Nothing here yet.")); return; }
    const yrs = r.map(x => x.achieved_on && +x.achieved_on.slice(0, 4)).filter(Boolean), span = yrs.length ? Math.max(...yrs) - Math.min(...yrs) + 1 : 0;
    const cats = new Set(r.map(x => x.category).filter(Boolean)).size;
    const st = h("div", { class: "stats" }); [[r.length, "Achievements"], [span, "Years of milestones"], [cats, "Categories"]].filter(x => x[0]).forEach(([n, l]) => { const b = h("b", null, "0"); st.append(h("div", null, b, h("span", null, l))); countUp(b, n); });
    box.append(st);
    const groups = []; r.forEach(x => { const y = x.achieved_on ? x.achieved_on.slice(0, 4) : "—"; const g = groups[groups.length - 1]; if (g && g.y === y) g.items.push(x); else groups.push({ y, items: [x] }); });
    groups.forEach(g => box.append(h("div", { class: "ach" }, h("div", { class: "yr" }, g.y), h("div", null, g.items.map(certEl)))));
  },

  async memories(box) {
    hasHead("memories", box);
    const r = await q(sb.from("memories").select("*").order("sort_order").order("memory_date", { ascending: false }));
    box.append(r.length ? h("div", { class: "board" }, r.map(noteEl)) : empty("No notes pinned yet."));
  },

  async journal(box, arg) {
    if (!arg) {
      hasHead("journal", box);
      const r = await q(sb.from("journal_posts").select("id,title,slug,excerpt,published_at").order("published_at", { ascending: false }));
      box.append(r.length ? h("div", { class: "jr" }, h("h2", null, "My Journal"), r.map(journalRow)) : empty("No pages written yet.")); return;
    }
    const p = await q(sb.from("journal_posts").select("*").eq("slug", arg).maybeSingle());
    if (!p) { box.append(h("h1", { class: "pt" }, "Page not found")); return; }
    document.title = p.title + " — Al Mubin";
    box.append(h("article", { class: "jr jpage" }, h("p", { class: "date" }, fdt(p.published_at)), h("h1", { "data-te": "journal.title" }, p.title),
      safe(p.cover_url) && h("div", { class: "tape" }, pic(p.cover_url, p.title)), h("div", { "data-te": "journal.body" }, paras(p.body))));
  },

  async companies(box, arg) {
    if (!arg) {
      hasHead("companies", box);
      const r = await q(sb.from("companies").select("id,name,slug,logo_url,tagline,description,status,accent_color").order("priority", { ascending: false }).order("sort_order"));
      box.append(r.length ? h("div", { class: "cgrid" }, r.map(companyCard)) : empty("Ventures will appear here.")); return;
    }
    const c = await q(sb.from("companies").select("*").eq("slug", arg).maybeSingle());
    if (!c) { box.append(h("a", { class: "back", href: "#/companies" }, "← Previous page"), h("h1", { class: "pt" }, "Company not found")); return; }
    document.title = c.name + " — Al Mubin"; page.classList.add("bleed");
    const ac = /^#[0-9a-f]{6}$/i.test(c.accent_color) ? c.accent_color : "#1e2429", site = safe(c.website_url);
    const stats = J(c.stats), svc = J(c.services), ms = J(c.milestones), team = J(c.team), gal = J(c.gallery), links = J(c.links);
    const nav = [["overview", "Overview", true], ["services", "Services", svc.length], ["journey", "Journey", ms.length], ["team", "Team", team.length], ["gallery", "Gallery", gal.length], ["contact", "Contact", true]].filter(x => x[2]);
    const go = id => e => { e.preventDefault(); const t = $("#co-" + id); if (t) t.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); };
    const root = h("div", { class: "co", style: "--ac:" + ac });
    root.append(h("nav", { class: "conav", "aria-label": c.name }, h("a", { href: "#/companies" }, "← Previous page"), h("span", { class: "b" }, safe(c.logo_url) && h("img", { src: c.logo_url, alt: "" }), c.name),
      ...nav.map(([id, l]) => h("a", { href: "#/companies/" + arg, onclick: go(id) }, l)), h("span", { class: "sp" }), site && h("a", { href: site, target: "_blank", rel: "noopener" }, "Website ↗")));
    root.append(h("header", { class: "cohero" }, safe(c.cover_url) && h("img", { class: "cv", src: c.cover_url, alt: "" }), safe(c.logo_url) && h("div", { class: "lg" }, pic(c.logo_url, c.name + " logo")),
      h("span", { class: "status", style: "width:fit-content" }, c.status), h("h1", { style: "margin-top:16px", "data-te": "company.name" }, c.name), c.tagline && h("p", { class: "tg", "data-te": "company.tagline" }, c.tagline),
      h("div", { class: "meta" }, c.founded_year && h("span", null, "Founded " + c.founded_year), c.location && h("span", null, c.location)),
      h("div", { style: "display:flex;gap:12px;flex-wrap:wrap" }, site && h("a", { class: "btn", href: site, target: "_blank", rel: "noopener" }, "Visit website ↗"), h("a", { class: "btn gh", href: "#/companies/" + arg, onclick: go("contact") }, "Get in touch"))));
    if (stats.length) { const sb_ = h("div", { class: "costats" }); stats.forEach(s => { const b = h("b", null, s.value || ""); sb_.append(h("div", null, b, h("span", null, s.label || ""))); }); root.append(sb_); }
    root.append(h("section", { class: "cos", id: "co-overview" }, h("div", { class: "cogrid" }, h("div", null, h("h2", null, "About " + c.name), c.description && h("p", { class: "lead" }, c.description)), h("div", null, paras(c.profile)))));
    if (svc.length) root.append(h("section", { class: "cos", id: "co-services" }, h("h2", null, "What we do"), h("div", { class: "svc" }, svc.map(s => h("div", { class: "rv" }, h("h3", null, s.title || ""), h("p", null, s.text || ""))))));
    if (ms.length) root.append(h("section", { class: "cos", id: "co-journey" }, h("h2", null, "The journey"), h("div", { class: "tl" }, ms.map(m => h("div", { class: "rv" }, h("b", null, m.year || ""), h("h3", null, m.title || ""), h("p", null, m.text || ""))))));
    if (team.length) root.append(h("section", { class: "cos", id: "co-team" }, h("h2", null, "The team"), h("div", { class: "team" }, team.map(t => h("div", { class: "rv" }, safe(t.photo) ? pic(t.photo, t.name) : h("div", { style: "aspect-ratio:1;background:#ddd;border-radius:4px;margin-bottom:10px" }), h("b", null, t.name || ""), h("span", null, t.role || ""))))));
    if (gal.length) root.append(h("section", { class: "cos", id: "co-gallery" }, h("h2", null, "Gallery"), h("div", { class: "gal" }, gal.map(g => pic(g.url, "")).filter(Boolean))));
    const cont = sec("contact");
    root.append(h("section", { class: "coend", id: "co-contact" }, h("h2", null, "Let’s build something with " + c.name), h("div", { class: "lk" }, site && h("a", { class: "btn", href: site, target: "_blank", rel: "noopener" }, "Visit " + c.name + " ↗"), cont.visible && h("a", { class: "btn gh", href: "#/contact" }, "Contact me")),
      links.length ? h("div", { class: "lk" }, links.filter(l => safe(l.url)).map(l => h("a", { class: "btn gh", href: l.url, target: "_blank", rel: "noopener" }, l.label || l.url))) : null));
    box.append(root);
  },

  async guestbook(box) {
    hasHead("guestbook", box);
    const stage = h("div", { class: "stage" }); box.append(stage);
    let rows = []; try { rows = await q(sb.from("guestbook_entries").select("name,location,message,created_at").order("created_at", { ascending: false }).limit(60)); } catch (e) { stage.append(failBox()); return; }
    const per = 2, pages = []; for (let i = 0; i < rows.length; i += per) pages.push(rows.slice(i, i + per)); pages.push("sign");
    let cur = 0, busy = false; const note = h("div", { class: "note-s", role: "status" });
    const mk = i => {
      const p = pages[i], el = h("div", { class: "paper gm" });
      if (p === "sign") {
        const f = h("form", { class: "f", onsubmit: async ev => { ev.preventDefault(); const d = Object.fromEntries(new FormData(f)); if (!d.location) delete d.location; b.disabled = true; note.textContent = "Signing…"; SFX.scratch(); const { error } = await sb.from("guestbook_entries").insert(d); b.disabled = false; if (error) { note.textContent = "That didn’t go through. Check the fields and try again."; return; } f.reset(); note.textContent = "Thank you. Your note appears once it is approved."; } },
          h("input", { name: "name", placeholder: "Your name", required: true, maxlength: 60, "aria-label": "Your name" }), h("input", { name: "location", placeholder: "Where from?", maxlength: 60, "aria-label": "Where from" }), h("textarea", { name: "message", placeholder: "Write in the book…", required: true, maxlength: 500, "aria-label": "Message" }));
        const b = h("button", { class: "btn dk" }, "Sign"); f.append(b); el.append(h("h3", null, "Sign the book"), f, note);
      } else if (!p.length) el.append(h("h3", null, "Visitors"), h("p", { class: "msg" }, "Be the first to sign."));
      else el.append(h("h3", null, "Visitors"), ...p.map((e, j) => h("div", { class: "gm" }, h("p", { class: "msg", "data-te": "guest.msg", style: "--d:" + (.3 + j * 1.5) + "s" }, e.message), h("p", { class: "sig" }, "— " + [e.name, e.location].filter(Boolean).join(", ")))));
      el.append(h("div", { style: "margin-top:auto;text-align:center;font:400 12px var(--type);color:#7d6c4a" }, (i + 1) + " / " + pages.length)); applyTE(el); return el;
    };
    const book = h("div", { class: "book" }), under = h("div", { class: "under" }), leaf = h("div", { class: "leaf" }), front = h("div", { class: "face" }), back = h("div", { class: "face bk" });
    leaf.append(front, back);
    const cover = h("button", { class: "cover", "aria-label": "Open the guest book" }, h("div", null, h("b", null, "GUEST BOOK"), h("small", null, "AL MUBIN")));
    book.append(under, leaf, cover); under.append(mk(0)); stage.append(book);
    const prev = h("button", { disabled: true, onclick: () => flip(-1) }, "← Previous"), next = h("button", { onclick: () => flip(1) }, "Next →"), pager = h("div", { class: "pager", style: "visibility:hidden" }, prev, next);
    const upd = () => { prev.disabled = cur === 0; next.disabled = cur === pages.length - 1; };
    async function flip(dir) {
      const to = cur + dir; if (busy || to < 0 || to >= pages.length) return; busy = true; SFX.flip();
      try {
        if (!reduce) {
          if (dir > 0) { under.replaceChildren(mk(to)); front.replaceChildren(mk(cur)); } else { under.replaceChildren(mk(cur)); front.replaceChildren(mk(to)); }
          leaf.style.display = "block";
          const kf = dir > 0 ? [{ transform: "rotateY(0deg)", filter: "brightness(1)" }, { transform: "rotateY(-90deg)", filter: "brightness(.8)" }, { transform: "rotateY(-180deg)", filter: "brightness(1)" }] : [{ transform: "rotateY(-180deg)", filter: "brightness(1)" }, { transform: "rotateY(-90deg)", filter: "brightness(.8)" }, { transform: "rotateY(0deg)", filter: "brightness(1)" }];
          await leaf.animate(kf, { duration: 950, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" }).finished;
        }
        cur = to; under.replaceChildren(mk(cur));
      } catch (e) { cur = to; under.replaceChildren(mk(cur)); }
      leaf.getAnimations().forEach(a => a.cancel()); leaf.style.display = "none"; busy = false; upd();
    }
    cover.onclick = () => { SFX.open(); book.classList.add("open"); pager.style.visibility = "visible"; cover.style.pointerEvents = "none"; cover.tabIndex = -1; };
    box.append(pager);
  },

  async hidden(box) {
    hasHead("hidden", box);
    const note = h("div", { class: "note-s", role: "status" }), inside = h("div", { class: "inside" }), beam = h("div", { class: "beam" });
    const vault = h("div", { class: "vault" }); const tools = h("div", { class: "vtools", hidden: true });
    const form = h("form", { onsubmit: async e => {
      e.preventDefault(); const pw = form.pw.value; note.textContent = "Checking…";
      const { data, error } = await sb.rpc("hidden_room_unlock", { pw }); form.pw.value = "";
      if (error) { note.textContent = /too_many/.test(error.message) ? "Too many attempts. Try again in a little while." : "Something went wrong. Try again."; return; }
      if (data === null) { SFX.wrong(); note.textContent = "That isn’t the word."; if (!reduce) form.animate([{ transform: "translateX(0)" }, { transform: "translateX(-8px)" }, { transform: "translateX(8px)" }, { transform: "translateX(0)" }], { duration: 300 }); return; }
      SFX.clank(); setTimeout(SFX.thud, 900);
      inside.replaceChildren(...(data.length ? data.map(i => h("article", null, h("h3", null, i.title), pic(i.image_url, i.title), h("div", null, paras(i.body)))) : [h("p", { class: "mut" }, "The room is quiet for now.")]));
      vault.classList.add("open"); setTimeout(() => { tools.hidden = false; }, 2600);
    } }, h("input", { name: "pw", type: "password", placeholder: "The word", required: true, autocomplete: "off", "aria-label": "Password" }), h("button", { class: "btn" }, "Turn the wheel"));
    const lock = h("div", { class: "lockbox" }, svgEl(WHEEL, "wheel"), form, note);
    tools.append(h("button", { onclick: e => { vault.classList.toggle("lit"); e.target.textContent = vault.classList.contains("lit") ? "Lights off" : "Lights on"; } }, "Lights on"));
    vault.addEventListener("pointermove", e => { const r = vault.getBoundingClientRect(); vault.style.setProperty("--mx", (e.clientX - r.left) + "px"); vault.style.setProperty("--my", (e.clientY - r.top) + "px"); });
    vault.append(inside, beam, h("div", { class: "dp l" }), h("div", { class: "dp r" }), lock, tools); box.append(vault);
  },

  async capsule(box) {
    hasHead("capsule", box);
    const rows = await q(sb.from("time_capsules").select("id,title,opens_at").order("opens_at"));
    if (!rows.length) { box.append(empty("No capsules have been sealed yet.")); return; }
    const list = h("div", { class: "caps" }); box.append(list);
    const units = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 }; };
    rows.forEach(r => {
      const when = new Date(r.opens_at).toLocaleString("en", { dateStyle: "full", timeStyle: "short" });
      const wax = svgEl(WAX, "wax"), info = h("div"); list.append(h("article", { class: "cap rv" }, wax, info));
      info.append(h("p", { class: "kick" }, "OPENS " + when.toUpperCase()), h("h3", { "data-te": "capsule.title" }, r.title));
      const openIt = async () => {
        wax.style.opacity = ".35";
        try {
          const d = await q(sb.from("time_capsule_contents").select("message,attachments").eq("capsule_id", r.id).maybeSingle());
          const L = h("div", { class: "letter" }, d && d.message ? d.message : "This capsule is open.");
          J(d && d.attachments).forEach(a => { const u = safe(a.url || a); if (u) L.append(/\.pdf($|\?)/i.test(u) ? h("a", { class: "btn dk", style: "margin-top:12px", href: u, target: "_blank", rel: "noopener" }, "Open attachment") : pic(u, r.title)); });
          info.append(L); SFX.ding();
        } catch (e) { info.append(failBox()); }
      };
      if (new Date(r.opens_at) - Date.now() <= 0) { openIt(); return; }
      const cd = h("div", { class: "cd" }); info.append(cd);
      const tick = () => {
        const ms = new Date(r.opens_at) - Date.now();
        if (ms <= 0) { clearInterval(iv); cd.remove(); openIt(); return; }
        const u = units(ms); cd.replaceChildren(...[["d", "days"], ["h", "hours"], ["m", "min"], ["s", "sec"]].map(([k, l]) => h("div", null, h("b", null, String(u[k]).padStart(2, "0")), h("span", null, l))));
      };
      const iv = setInterval(() => { if (!document.body.contains(cd)) { clearInterval(iv); return; } tick(); }, 1000); tick();
    });
  },

  async contact(box) {
    hasHead("contact", box);
    const n = h("div", { class: "note-s", role: "status" });
    const f = h("form", { class: "f", onsubmit: async e => { e.preventDefault(); b.disabled = true; n.textContent = "Sending…"; const { error } = await sb.from("messages").insert(Object.fromEntries(new FormData(f))); b.disabled = false; if (error) { n.textContent = "Your message didn’t send. Check the fields and try again."; return; } f.reset(); SFX.ding(); n.textContent = "Message sent. Thank you."; } },
      h("input", { name: "name", placeholder: "Your name", required: true, maxlength: 80, "aria-label": "Your name" }), h("input", { name: "email", type: "email", placeholder: "Your email", required: true, maxlength: 120, "aria-label": "Your email" }), h("textarea", { name: "message", placeholder: "What would you like to say?", required: true, maxlength: 2000, "aria-label": "Message" }));
    const b = h("button", { class: "btn dk" }, "Send message"); f.append(b, n);
    let email = null; try { const p = await q(sb.from("profile").select("email").eq("id", 1).maybeSingle()); email = p && p.email; } catch (e) {}
    box.append(h("div", { class: "grid2" }, f, h("div", null, h("p", { class: "lead" }, "Write to me and I will reply."), email && h("p", { class: "mut" }, email))));
  }
};

/* ---------- router (never leaves a blank screen) ---------- */
const page = $("#page"), home = $("#home"); let navTimer, lastSection = null;
function parse() { const p = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean); return { name: p[0] || "", arg: p[1] ? decodeURIComponent(p[1]) : null }; }
function showHome() {
  home.style.display = ""; page.style.display = "none"; page.classList.remove("bleed"); document.title = "Al Mubin — Personal Universe";
  const t = lastSection && $("#s-" + lastSection); lastSection = null; if (t) t.scrollIntoView(); else scrollTo(0, 0); scrollHero();
}
function route() {
  page.classList.remove("bleed"); toggleMenu(false);
  const { name, arg } = parse();
  try {
    if (!name) { showHome(); return; }
    const s = S.sections.find(x => x.key === name);
    if (!PAGES[name] || !s || !s.visible) { if (location.hash !== "#/") location.replace("#/"); else showHome(); return; }
    lastSection = name; home.style.display = "none"; page.style.display = "block"; scrollTo(0, 0);
    document.title = s.label + " — Al Mubin";
    const box = h("div", { class: "pg" }); page.replaceChildren(box);
    if (!(name === "companies" && arg)) box.append(h("a", { class: "back", href: arg ? "#/" + name : "#/", "data-te": "back.button" }, "← Previous page"));
    const body = h("div"); box.append(body);
    box.append(h("div", { class: "skel", id: "ld", style: "margin-top:20px" }));
    Promise.resolve().then(() => PAGES[name](body, arg)).catch(e => { console.error(e); body.replaceChildren(failBox()); }).finally(() => { const l = $("#ld"); if (l) l.remove(); applyTE(page); reveal(page); });
  } catch (e) { console.error(e); page.style.display = "block"; home.style.display = "none"; page.replaceChildren(failBox()); }
}
function navigate() {
  clearTimeout(navTimer); const w = $("#wipe");
  if (reduce) { route(); return; }
  w.classList.add("on");
  navTimer = setTimeout(() => { try { route(); } finally { setTimeout(() => w.classList.remove("on"), 120); } }, 380);
  setTimeout(() => w.classList.remove("on"), 3000);
}
addEventListener("hashchange", navigate);
if ("scrollRestoration" in history) history.scrollRestoration = "manual";

/* ---------- footer ---------- */
function buildFooter() {
  const f = $("#footer"), v = vis(), logo = safe(S.brand.logo_url);
  const col = (a, b) => h("nav", { "aria-label": "Sections" }, v.slice(a, b).map(s => h("a", { href: "#/" + s.key, "data-te": "footer.links" }, s.label)));
  f.replaceChildren(h("div", { class: "dots", "aria-hidden": "true" }, h("div", { class: "dots__l" })),
    h("div", { class: "sf__in" }, h("div", { class: "sf__top" }, h("h2", { "data-te": "footer.heading" }, "Welcome to the world of " + (S.brand.name || "Al Mubin")), col(0, 4), col(4, 7), col(7, 10)),
      h("a", { class: "sf__brand", href: "#/", "aria-label": "Home", "data-te": "footer.brand" }, logo ? h("img", { src: logo, alt: S.brand.name || "Al Mubin" }) : (S.brand.name || "Al Mubin").toUpperCase()),
      h("div", { class: "sf__legal", "data-te": "footer.legal" }, h("p", null, "© " + new Date().getFullYear() + " " + (S.brand.name || "Al Mubin")), h("span", null, (S.footer && S.footer.text) || "Personal Universe"))));
}

/* ---------- consent-based visit note ---------- */
function track() {
  if (sessionStorage.getItem("tracked")) return; sessionStorage.setItem("tracked", "1");
  fetch(CFG.url + "/functions/v1/track-visit", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", apikey: CFG.key }, body: JSON.stringify({ path: location.pathname + location.hash, referrer: document.referrer, language: navigator.language, screen: screen.width + "x" + screen.height, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }) }).catch(() => {});
}
function consent() {
  const c = localStorage.getItem("consent");
  if (c === "1") track(); else if (c === null) { $("#consent").style.display = "block"; $("#cy").onclick = () => { localStorage.setItem("consent", "1"); $("#consent").style.display = "none"; track(); }; $("#cn").onclick = () => { localStorage.setItem("consent", "0"); $("#consent").style.display = "none"; }; }
}

/* ---------- boot ---------- */
async function boot() {
  try {
    const [sr, st] = await Promise.all([sb.from("sections").select("*").order("sort_order"), sb.from("site_settings").select("key,value")]);
    S.sections = sr.data || []; const m = Object.fromEntries((st.data || []).map(r => [r.key, r.value]));
    S.hero = m.hero || {}; S.brand = m.brand || {}; S.styles = m.styles || {}; S.footer = m.footer || null;
  } catch (e) { console.error(e); }
  if (!S.sections.length) S.sections = CFG.sections.map((s, i) => ({ key: s.key, label: s.label, blurb: "", visible: true, sort_order: i }));
  loadFonts(); buildNav(); buildMenu(); buildHero(); buildHome(); buildFooter(); applyTE();
  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { applyTE(); setHeroVars(); scrollHero(); }, 120); });
  route(); consent();
}
boot().catch(e => { console.error(e); $("#sections").replaceChildren(failBox()); });
