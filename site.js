"use strict";
const CFG = window.CFG, rawSb = supabase.createClient(CFG.url, CFG.key);
/* sections placed inside the Hidden Room are rendered from data the room received after the password check */
const HIDDEN = { on: false, unlocked: false, data: {}, items: [] };
function fakeFrom(tbl) {
  let rows = (HIDDEN.data[tbl] || []).slice(), single = false;
  const q = new Proxy({}, { get: (o, k) => {
    if (k === "then") return (res, rej) => Promise.resolve({ data: single ? (rows[0] || null) : rows, error: null }).then(res, rej);
    if (k === "eq") return (f, v) => { rows = rows.filter(r => r[f] === v); return q; };
    if (k === "maybeSingle" || k === "single") return () => { single = true; return q; };
    if (k === "limit") return n => { rows = rows.slice(0, n); return q; };
    return () => q;
  } });
  return q;
}
const sb = new Proxy(rawSb, { get(t, k) { if (k === "from") return tbl => (HIDDEN.on && HIDDEN.data[tbl] !== undefined) ? fakeFrom(tbl) : t.from(tbl); const v = t[k]; return typeof v === "function" ? v.bind(t) : v; } });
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
const fdl = d => d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";
const fdt = d => d ? new Date(d).toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" }) : "";
const fdFull = d => { const x = new Date(d); return x.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) + " at " + x.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).toLowerCase(); };
const readMin = t => Math.max(1, Math.ceil(String(t || "").trim().split(/\s+/).filter(Boolean).length / 200));
const enc = encodeURIComponent;
const paras = t => String(t || "").split(/\n{2,}/).map(p => p.trim()).filter(Boolean).map(p => h("p", null, p));
const q = async p => { const { data, error } = await p; if (error) throw error; return data; };
const J = a => Array.isArray(a) ? a : [];
const S = { sections: [], styles: {}, brand: {}, hero: {}, contact: {}, guest: {}, ui: {}, footer: null, anim: {}, cursor: {}, intro: {}, audio: {}, notfound: {}, timeline: {}, hiddenroom: {}, design: "editorial" };
const sec = k => S.sections.find(s => s.key === k) || { key: k, label: k, blurb: "" };
const vis = () => S.sections.filter(s => s.visible && !s.in_hidden).sort((a, b) => a.sort_order - b.sort_order);
const titleOf = k => (CFG.sections.find(s => s.key === k) || {}).title || k;
const failBox = () => h("div", { class: "err" }, "Couldn’t load this part. ", h("br"), h("button", { onclick: () => route() }, "Try again"));
const empty = t => h("p", { class: "empty" }, t);
const cleanHref = u => { u = String(u || "").trim(); if (/^(#\/|https?:\/\/|mailto:|tel:)/i.test(u)) return u; if (/^[\w.-]+\.[a-z]{2,}/i.test(u)) return "https://" + u; return ""; };

/* ---------- platform icons ---------- */
const ICO = {
  phone: ["#1f7a4d", '<path fill="#fff" d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>'],
  email: ["#b23a3a", '<path fill="#fff" d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>'],
  website: ["#2f3a42", '<circle cx="12" cy="12" r="9" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" fill="none" stroke="#fff" stroke-width="1.6"/>'],
  facebook: ["#1877f2", '<path fill="#fff" d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.1H7.7v3h2.6V21z"/>'],
  instagram: ["#c13584", '<rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="12" cy="12" r="4" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="17.2" cy="6.8" r="1.1" fill="#fff"/>'],
  linkedin: ["#0a66c2", '<rect x="3.5" y="9" width="3.4" height="11.5" fill="#fff"/><circle cx="5.2" cy="5.3" r="2" fill="#fff"/><path fill="#fff" d="M10 9h3.2v1.6c.6-1 1.8-1.9 3.6-1.9 3.4 0 4.2 2.2 4.2 5.2v6.6h-3.4v-5.8c0-1.4 0-3.1-1.9-3.1s-2.2 1.5-2.2 3v5.9H10z"/>'],
  x: ["#111", '<path d="M5 4l14 16M19 4L5 20" stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none"/>'],
  youtube: ["#e62117", '<rect x="3" y="6.5" width="18" height="11" rx="3.2" fill="#fff"/><path d="M10.2 9.4v5.2l4.6-2.6z" fill="#e62117"/>'],
  whatsapp: ["#25d366", '<path d="M12 3.5a8.5 8.5 0 00-7.3 12.9L3.5 20.5l4.2-1.1A8.5 8.5 0 1012 3.5z" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/><path fill="#fff" d="M9.2 8.4c.3-.3.7-.3.9.1l.7 1.5c.1.3 0 .5-.2.7l-.4.5c.6 1.2 1.6 2.1 2.8 2.7l.5-.5c.2-.2.5-.3.7-.1l1.5.7c.3.2.4.5.2.9-.4.9-1.4 1.3-2.4 1-2.6-.8-4.4-2.6-5.1-5.1-.2-.8.1-1.6.8-2.1z"/>'],
  telegram: ["#229ed9", '<path fill="#fff" d="M4 11.6l15.5-6c.7-.3 1.3.2 1.1 1.2l-2.6 12.2c-.2.9-.7 1.1-1.5.7l-4-2.9-1.9 1.9c-.2.2-.4.4-.8.4l.3-4.1 7.4-6.7c.3-.3-.1-.4-.5-.2l-9.1 5.7-3.9-1.2c-.9-.3-.9-.9.2-1.3z"/>']
};
const iconEl = type => { const [bg, g] = ICO[type] || ICO.website; const d = h("span", { class: "ico", "aria-hidden": "true" }); d.innerHTML = '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="24" fill="' + bg + '"/><g transform="translate(12 12)">' + g + '</g></svg>'; return d; };
const linkHref = l => l.type === "phone" ? "tel:" + String(l.url || "").replace(/[^\d+]/g, "") : l.type === "email" ? "mailto:" + String(l.url || "").trim() : cleanHref(l.url);
const platName = t => (CFG.socials.find(s => s[0] === t) || [t, t])[1];
const socialLinks = (withText) => J(S.contact.links).filter(l => l.url).map(l => { const href = linkHref(l); if (!href) return null; return h("a", { class: "soc", href, target: /^https?:/.test(href) ? "_blank" : null, rel: "noopener", title: platName(l.type) }, iconEl(l.type), withText ? h("span", null, h("b", null, l.label || platName(l.type)), (l.type === "phone" || l.type === "email") && h("small", null, l.url)) : h("span", { class: "sr" }, l.label || platName(l.type))); }).filter(Boolean);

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
  flip() { flipSound(); },
  open() { noise(.9, { type: "lowpass", f: 650, sweep: .35, g: .34 }); tone(65, .7, .1, "triangle"); noise(.2, { type: "highpass", f: 3000, g: .08, when: .6 }); },
  scratch() { for (let i = 0; i < 7; i++) noise(.06, { type: "highpass", f: 3500 + i * 150, g: .09, when: i * .07 }); },
  thud() { tone(55, .7, .14, "triangle"); tone(110, .4, .06, "sine", .05); },
  clank() { tone(180, .25, .06, "square"); tone(90, .5, .08, "triangle", .1); noise(.5, { type: "lowpass", f: 300, g: .2, when: .2 }); },
  wrong() { tone(110, .35, .07, "sawtooth"); },
  ding() { tone(660, .5, .05); tone(990, .6, .03, "sine", .08); },
  tick() { tone(1200, .04, .02); }
};
function setSnd() { const b = $("#snd"); if (!b) return; b.textContent = snd ? "Sounds on" : "Sounds off"; b.setAttribute("aria-pressed", String(snd)); }
/* a paper page turn: lift click, a fluttering swish that sweeps from bright to dull, then a soft settle. A real recording can be supplied from the panel. */
function flipSound() {
  if (!snd || reduce) return;
  const url = S.audio && safe(S.audio.flip_url); if (url) { try { const a = new Audio(url); a.volume = .85; a.play().catch(() => {}); } catch (e) {} return; }
  try {
    const a = ctx(), dur = .62, n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) { const t = i / n, env = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.15)), 1.4) * (1 - t * .35), fl = 1 + .4 * Math.sin(2 * Math.PI * 30 * t * dur) * (1 - t); let v = (Math.random() * 2 - 1) * env * fl; if (Math.random() < .004) v += (Math.random() * 2 - 1) * .9 * (1 - t); d[i] = v; }
    const s = a.createBufferSource(), bp = a.createBiquadFilter(), hp = a.createBiquadFilter(), g = a.createGain();
    bp.type = "bandpass"; bp.Q.value = .45; bp.frequency.setValueAtTime(4200, a.currentTime); bp.frequency.exponentialRampToValueAtTime(1100, a.currentTime + dur);
    hp.type = "highpass"; hp.frequency.value = 500; g.gain.value = .5; s.buffer = b; s.connect(bp).connect(hp).connect(g).connect(a.destination); s.start();
    noise(.05, { type: "highpass", f: 5000, g: .18 }); noise(.09, { type: "lowpass", f: 450, g: .22, when: dur - .1 }); tone(95, .12, .05, "sine", dur - .1);
  } catch (e) {}
}

/* ---------- owner-editable text styles, image corners, fonts ---------- */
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
  if (S.hero && S.hero.timer && CFG.fonts.includes(S.hero.timer.font)) used.add(S.hero.timer.font);
  if (!used.size) return;
  const fam = [...used].map(f => "family=" + enc(f).replace(/%20/g, "+")).join("&");
  document.head.append(h("link", { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?" + fam + "&display=swap" }));
}
function applyUI() {
  const u = S.ui || {}, r = document.documentElement.style, n = (v, d) => (typeof v === "number" && v >= 0 && v <= 80) ? v : d;
  const des = ["editorial", "bento", "cinema"].includes(u.design) ? u.design : (u.theme === "noir" ? "cinema" : "editorial"); S.design = des; document.documentElement.dataset.design = des;
  r.setProperty("--r-img", n(u.r_img, 12) + "px"); r.setProperty("--r-card", n(u.r_card, 10) + "px"); r.setProperty("--r-about", n(u.r_about, 28) + "px");
}

/* ---------- reveal + blur-in typography ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .12 });
const reveal = r => $$(".rv,.imgrv,.drop", r).forEach(e => { if (!e.classList.contains("in")) io.observe(e); });
let TRANSLATED = (localStorage.getItem("lang") || "original") !== "original";
const TYPO_ALL = "h1,h2,h3,h4,p,li,.kick,.mr,.lead,.blurb,.endline,time,small,.cy,.ci,.cd,.no,.pl,.until,.facts2 b,.stats span,.costats span,.tl b";
const TYPO_SKIP = ".paper,#menu,#nav,.stage,.vault,.tiles,.htimer,.modal,.bio,.msg,.sig,.note,.note2,.env,.cur,#intro,.marq,.hl,.title,.kick-h,.sub-h,.err,.sheet,form,button,a,.frame,.fbox,.nf,#consent,.amb";
/* every text blurs in word by word as it scrolls into view (split lazily, only when it is about to be seen) */
const tyIO = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; tyIO.unobserve(e.target); splitWords(e.target); }), { rootMargin: "0px 0px -4% 0px" });
function splitWords(el) {
  const text = el.textContent; el.setAttribute("aria-label", text); el.textContent = ""; el.classList.remove("tyw"); el.classList.add("typo");
  let n = 0; text.split(/(\s+)/).forEach(tok => { if (!tok) return; if (/^\s+$/.test(tok)) { el.append(" "); return; } el.append(h("span", { class: "wd", "aria-hidden": "true", style: "--i:" + Math.min(n++, 26) }, tok)); });
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("in")));
}
function typo(root = document) {
  if (reduce || TRANSLATED || (S.anim && S.anim.typo === false)) return;
  $$(TYPO_ALL, root).forEach(el => {
    if (el.dataset.ty || el.children.length || !el.textContent.trim() || el.textContent.length > 700 || (el.closest && el.closest(TYPO_SKIP))) return;
    el.dataset.ty = "0"; el.classList.add("tyw"); tyIO.observe(el);
  });
}
function countUp(el, n) {
  if (reduce) { el.textContent = n; return; }
  const t0 = performance.now(); const f = t => { const p = Math.min(1, (t - t0) / 1200); el.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f);
}
function charReveal(text, key) {
  const el = h("p", { class: "bio cr", "data-te": key || null }), spans = [];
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
const LAUREL = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="27" fill="#f3efe2" stroke="#cdbf94" stroke-width="1.5"/><path d="M20 44c-6-6-7-16-2-24M44 44c6-6 7-16 2-24" fill="none" stroke="#9aa88a" stroke-width="2" stroke-linecap="round"/><path d="M32 20l3.2 6.6 7.2.9-5.3 5 1.4 7.1L32 36.2l-6.5 3.4 1.4-7.1-5.3-5 7.2-.9z" fill="#c4a85a"/></svg>';
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="11" width="12" height="9" rx="2" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M8.5 11V8.5a3.5 3.5 0 017 0V11" fill="none" stroke="#fff" stroke-width="1.8"/></svg>';
const WHEEL = '<svg viewBox="0 0 128 128" aria-hidden="true"><circle cx="64" cy="64" r="58" fill="#59626a" stroke="#20272b" stroke-width="4"/><circle cx="64" cy="64" r="44" fill="none" stroke="#20272b" stroke-width="6"/><g stroke="#20272b" stroke-width="8" stroke-linecap="round"><path d="M64 20v88M20 64h88M33 33l62 62M95 33L33 95"/></g><circle cx="64" cy="64" r="14" fill="#8a949c" stroke="#20272b" stroke-width="4"/></svg>';
const svgEl = (s, c) => { const d = h("div", { class: c }); d.innerHTML = s; return d; };
const sealEl = () => { const seal = h("div", { class: "wseal" }); const u = safe(S.brand.seal_url); if (u) seal.append(h("img", { src: u, alt: "" })); else seal.innerHTML = LOCK; return seal; };

/* ---------- top bar, menu ---------- */
/* ---------- language (Google Translate is loaded only when a visitor picks a language) ---------- */
const LANGS = [["original", "Original"], ["en", "English"], ["bn", "বাংলা"], ["ar", "العربية"], ["hi", "हिन्दी"], ["pt", "Português"], ["fr", "Français"], ["es", "Español"]];
function langSelect() {
  const cur = localStorage.getItem("lang") || "original";
  const sel = h("select", { class: "lang", "aria-label": "Language", onchange: e => setLang(e.target.value) }, LANGS.map(([k, n]) => h("option", { value: k }, n)));
  sel.value = cur; return sel;
}
function setLang(l) {
  localStorage.setItem("lang", l); const host = location.hostname, past = "expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
  if (l === "original") { document.cookie = "googtrans=; " + past; document.cookie = "googtrans=; " + past + "; domain=" + host; }
  else { const v = "/en/" + l; document.cookie = "googtrans=" + v + "; path=/"; document.cookie = "googtrans=" + v + "; path=/; domain=" + host; }
  location.reload();
}
function initTranslate() {
  const l = localStorage.getItem("lang"); if (!l || l === "original") return;
  document.documentElement.lang = l; if (l === "ar") document.documentElement.dir = "rtl";
  window.gtInit = () => { try { new google.translate.TranslateElement({ pageLanguage: "en", includedLanguages: "en,bn,ar,hi,pt,fr,es", autoDisplay: false }, "gt"); } catch (e) {} };
  document.head.append(h("script", { src: "https://translate.google.com/translate_a/element.js?cb=gtInit" }));
}

/* ---------- top bar, minimal full-screen menu ---------- */
function goTop() { lastSection = null; if (parse().name) location.hash = "#/"; else scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); }
function buildNav() {
  const b = $("#brand"); b.replaceChildren(); b.onclick = e => { e.preventDefault(); toggleMenu(false); goTop(); };
  const logo = safe(S.brand.logo_url);
  if (logo) b.append(h("img", { src: logo, alt: S.brand.name || "Al Mubin", style: "height:" + (+S.brand.logo_h || 34) + "px" }));
  else b.append(h("span", { "data-te": "brand.name" }, S.brand.name || "Al Mubin"));
  const r = $("#navr"); r.replaceChildren();
  if (S.ui.lang_off !== true) r.append(langSelect());
  if (S.sections.find(s => s.key === "contact" && s.visible)) r.append(h("a", { class: "pill", href: "#/contact" }, "Contact"));
  r.append(h("button", { class: "pill dk", id: "menubtn", "aria-expanded": "false", "aria-controls": "menu", "data-te": "menu.button", onclick: e => toggleMenu(true, e.currentTarget) }, h("span", { class: "bars", "aria-hidden": "true" }, h("i"), h("i")), "Menu"));
}
function buildMenu() {
  const m = $("#menu"), items = [{ k: "", label: "Home" }, ...vis().map(s => ({ k: s.key, label: s.label }))];
  const list = h("div", { class: "ml" }, items.map((it, i) => h("a", { href: "#/" + it.k, style: "--i:" + i, onclick: e => { e.preventDefault(); pickMenu(it.k, e.currentTarget); } }, h("span", { class: "n" }, String(i).padStart(2, "0")), h("span", { class: "mk" }, h("span", { class: "t", "data-te": "menu.item" }, it.label)))));
  const soc = socialLinks(false);
  m.replaceChildren(h("button", { class: "pill x", onclick: () => toggleMenu(false) }, "Close"), h("div", { class: "mblob", "aria-hidden": "true" }), list,
    h("div", { class: "mfoot" }, h("div", { class: "msoc" }, soc), h("div", { class: "mctl" }, h("button", { class: "mini", id: "snd", "aria-pressed": String(snd), onclick: () => { snd = !snd; localStorage.setItem("snd", snd ? "1" : "0"); setSnd(); SFX.ding(); } }, "Sounds on"), h("span", { class: "mh" }, "Esc to close"))));
  setSnd();
}
function pickMenu(k, a) {
  const m = $("#menu"); SFX.tick(); if (a) a.classList.add("picked"); m.classList.add("go");
  setTimeout(() => { toggleMenu(false); if (!k) goTop(); else if (location.hash === "#/" + k) route(); else location.hash = "#/" + k; }, reduce ? 0 : 520);
}
function toggleMenu(on, btn) {
  const m = $("#menu"); if (!m) return;
  if (on) { const bb = btn || $("#menubtn"); if (bb) { const r = bb.getBoundingClientRect(); m.style.setProperty("--ox", (r.left + r.width / 2) + "px"); m.style.setProperty("--oy", (r.top + r.height / 2) + "px"); } }
  m.classList.toggle("on", on);
  if (!on) { m.classList.remove("go"); $$(".picked", m).forEach(a => a.classList.remove("picked")); }
  const b = $("#menubtn"); if (b) b.setAttribute("aria-expanded", String(on));
  if (on) { SFX.tick(); const x = $("#menu .x"); if (x) x.focus(); }
  document.body.classList.toggle("noscroll", on);
}
addEventListener("keydown", e => { if (e.key === "Escape") { toggleMenu(false); $$(".modal").forEach(m => m.remove()); } });

/* ---------- hero: name between photo and cut-out, live 24-hour clock ---------- */
function startClock(el, c) {
  const opt = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }; if (c.secs !== false) opt.second = "2-digit"; let f;
  try { f = new Intl.DateTimeFormat("en-GB", { ...opt, timeZone: c.tz || "Asia/Dhaka" }); } catch (e) { f = new Intl.DateTimeFormat("en-GB", opt); }
  const t = h("b", null, ""); el.replaceChildren(t); const tick = () => { t.textContent = f.format(new Date()); }; tick(); setInterval(() => { if (document.body.contains(el)) tick(); }, 1000);
}
function applyClock() {
  const el = $(".htimer"); if (!el) return; const c = (S.hero && S.hero.timer) || {}, d = dev();
  el.style.fontFamily = c.font ? "'" + c.font + "',system-ui,sans-serif" : ""; el.style.color = c.color || ""; el.style.fontWeight = c.weight || "";
  el.style.fontSize = (c.size && c.size[d]) ? c.size[d] + "px" : ""; el.dataset.pos = c.pos || "top-left";
  const x = (c.x && c.x[d]) || 0, y = (c.y && c.y[d]) || 0; el.style.translate = (x || y) ? x + "px " + y + "px" : "";
}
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
  if (!c.timer || c.timer.on !== false) { const ck = h("div", { class: "htimer", role: "timer", "aria-label": "Current time" }); hero.append(ck); startClock(ck, c.timer || {}); }
  setHeroVars();
}
function setHeroVars() { const t = $("#title"); if (!t) return; const d = (S.hero || {})[dev()] || {}; t.style.setProperty("--size", d.size || 18); t.style.setProperty("--gap", d.gap || 3); t.style.setProperty("--y", d.y || 0); applyClock(); }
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
const travelRow = p => h("a", { class: "trw rv", href: "#/travel/" + enc(p.slug || p.id) },
  h("div", { class: "tl1" }, h("span", { class: "pl", "data-te": "travel.place" }, p.place || ""), h("small", null, fd(p.visited_on, { month: "long", year: "numeric" }))),
  h("div", { class: "tl2" }, h("h3", { "data-te": "travel.cardTitle" }, p.title), p.description && h("p", { "data-te": "travel.desc" }, p.description), h("span", { class: "mr" }, readMin(p.description) + " MIN READ · SEE MORE →")),
  h("div", { class: "th" }, pic(p.cover_url, p.title) || h("div", { class: "ph0" })));
const FR = ["f0", "f1", "f2", "f3"], SW = [-1.2, .9, -.6, 1.4];
const frameEl = (r, i) => h("button", { class: "frame rv " + FR[i % 4], style: "--sw:" + SW[i % 4] + "deg", "aria-label": r.title, onclick: () => openFrame(r) },
  h("span", { class: "wire", "aria-hidden": "true" }), h("span", { class: "nail", "aria-hidden": "true" }),
  h("span", { class: "fr" }, h("span", { class: "mat" }, pic(r.image_url, r.title) || svgEl(LAUREL, "fi")), h("span", { class: "plate" }, h("b", { "data-te": "ach.title" }, r.title), h("small", null, [r.achieved_on ? r.achieved_on.slice(0, 4) : "", r.category].filter(Boolean).join(" · ")))));
function openFrame(r) {
  const m = h("div", { class: "modal dim", role: "dialog", "aria-label": r.title });
  const box = h("div", { class: "fbox" }, h("button", { class: "x", "aria-label": "Close", onclick: () => m.remove() }, "✕"), pic(r.image_url, r.title) || svgEl(LAUREL, "fi big"),
    h("div", { class: "fi2" }, h("p", { class: "kick" }, [r.achieved_on ? fd(r.achieved_on, { month: "long", year: "numeric" }) : "", r.category].filter(Boolean).join(" · ").toUpperCase()), h("h2", null, r.title), r.issuer && h("p", { class: "ci" }, "Awarded by " + r.issuer), r.description && h("p", { "data-te": "ach.text" }, r.description)));
  m.append(box); m.onclick = e => { if (e.target === m) m.remove(); }; document.body.append(m); SFX.tick(); applyTE(m);
}
const NOTE = ["#fff3a8", "#ffd6e0", "#cfe8ff", "#d4f5c9", "#ffe0b5"], ROT = [-2.5, 1.8, -1.2, 2.6, -1.8, 1];
const noteEl = (r, i) => h("article", { class: "note rv", style: "--nc:" + NOTE[i % 5] + ";--r:" + ROT[i % 6] + "deg" },
  safe(r.image_url) && h("div", { class: "ph" }, pic(r.image_url, r.title)), h("time", null, fd(r.memory_date)), h("h3", { "data-te": "memory.text" }, r.title), r.description && h("p", { "data-te": "memory.text" }, r.description));
const companyCard = c => h("a", { class: "ccard rv", href: "#/companies/" + enc(c.slug), style: "--ac:" + (/^#[0-9a-f]{6}$/i.test(c.accent_color) ? c.accent_color : "#1e2429") },
  safe(c.logo_url) && h("div", { class: "lg" }, pic(c.logo_url, c.name + " logo")), h("h3", { "data-te": "company.name" }, c.name), h("p", { "data-te": "company.tagline" }, c.tagline || c.description || ""), h("div", null, h("span", { class: "status" }, c.status)));
const journalRow = r => h("a", { class: "jrow rv", href: "#/journal/" + enc(r.slug) }, h("time", { "data-te": "journal.date" }, fdl(r.published_at)),
  h("div", null, h("h3", { "data-te": "journal.title" }, r.title), r.excerpt && h("p", { "data-te": "journal.excerpt" }, r.excerpt), h("span", { class: "mr" }, readMin(r.body || r.excerpt) + " MIN READ")));

/* ---------- time capsule cards (sealed envelope with countdown, opened note) ---------- */
function capsuleCard(r, i) {
  const rot = ROT[i % 6] * .45, card = h("article", { class: "cc rv", style: "--r:" + rot + "deg" });
  const units = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 }; };
  const renderNote = async () => {
    card.className = "cc note2 rv in"; card.replaceChildren(h("p", { class: "od" }, "Opened " + fdFull(r.opens_at)), h("h3", { "data-te": "capsule.title" }, r.title));
    try {
      const d = await q(sb.from("time_capsule_contents").select("message,attachments").eq("capsule_id", r.id).maybeSingle());
      const body = h("div", { class: "nb", "data-te": "capsule.note" }, d && d.message ? paras(d.message) : h("p", null, "This capsule is open."));
      J(d && d.attachments).forEach(a => { const u = safe(a.url || a); if (u) body.append(/\.pdf($|\?)/i.test(u) ? h("a", { class: "btn dk", style: "margin-top:12px", href: u, target: "_blank", rel: "noopener" }, "Open attachment") : pic(u, r.title)); });
      card.append(body); applyTE(card); SFX.ding();
    } catch (e) { card.append(failBox()); }
  };
  if (new Date(r.opens_at) - Date.now() <= 0) { renderNote(); return card; }
  card.classList.add("env"); const cd = h("div", { class: "tiles" });
  card.append(h("div", { class: "flap" }), h("div", { class: "sealpos" }, sealEl()), h("p", { class: "to", "data-te": "capsule.title" }, "To: " + r.title), cd, h("p", { class: "until" }, "Sealed until " + fdFull(r.opens_at)));
  const tick = () => {
    const ms = new Date(r.opens_at) - Date.now(); if (ms <= 0) { clearInterval(iv); renderNote(); return; }
    const u = units(ms); cd.replaceChildren(...[["d", "DAYS"], ["h", "HRS"], ["m", "MIN"], ["s", "SEC"]].map(([k, l]) => h("div", { class: "tile" }, h("b", null, String(u[k]).padStart(2, "0")), h("span", null, l))));
  };
  const iv = setInterval(() => { if (!document.body.contains(card)) { clearInterval(iv); return; } tick(); }, 1000); tick();
  return card;
}

/* ---------- contact + consultation booking ---------- */
function consultModal() {
  const c = S.contact.consult || {}, m = h("div", { class: "modal", role: "dialog", "aria-label": "Book a consultation" }), note = h("div", { class: "note-s", role: "status" });
  const f = h("form", { class: "f sheet", onsubmit: async e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(f)); b.disabled = true; note.textContent = "Sending…";
    const message = ["Consultation request", d.phone && "Phone: " + d.phone, d.when && "Preferred time: " + d.when.replace("T", " "), "", d.message].filter(x => x !== false && x != null).join("\n").slice(0, 2000);
    const { error } = await sb.from("messages").insert({ name: d.name, email: d.email, message, topic: "consultation" }); b.disabled = false;
    if (error) { note.textContent = "That didn’t send. Check the fields and try again."; return; } f.reset(); SFX.ding(); note.textContent = "Request sent. I will get back to you.";
  } }, h("h2", { style: "font:800 28px var(--disp);letter-spacing:-.03em" }, c.title || "Book a Consultant"), h("p", { class: "mut" }, c.text || "Tell me what you need and when you are free."),
    h("input", { name: "name", placeholder: "Your name", required: true, maxlength: 80 }), h("input", { name: "email", type: "email", placeholder: "Your email", required: true, maxlength: 120 }), h("input", { name: "phone", placeholder: "Phone (optional)", maxlength: 40 }),
    h("label", { class: "mut", style: "display:grid;gap:4px;font-size:13px" }, "Preferred date and time", h("input", { name: "when", type: "datetime-local" })), h("textarea", { name: "message", placeholder: "What would you like to discuss?", required: true, maxlength: 1200 }));
  const b = h("button", { class: "btn dk" }, c.button || "Send request"); f.append(h("div", { style: "display:flex;gap:10px" }, b, h("button", { type: "button", class: "pill", onclick: () => m.remove() }, "Close")), note);
  m.append(f); m.onclick = e => { if (e.target === m) m.remove(); }; document.body.append(m); $("input", f).focus();
}
const consultBtn = () => { const c = S.contact.consult || {}; return c.on === false ? null : h("button", { class: "btn dk", onclick: consultModal }, c.title || "Book a Consultant"); };

/* ---------- home previews ---------- */
const PREVIEW = {
  async about(b) {
    const p = await q(sb.from("profile").select("name,headline,bio,photo_url").eq("id", 1).maybeSingle()); if (!p) { b.replaceChildren(empty("Coming soon.")); return; }
    const bio = p.bio || "", cut = bio.length > 380;
    b.replaceChildren(h("div", { class: "abt" }, h("div", { class: "abphoto drop" }, pic(p.photo_url, p.name) || h("div")), h("div", { class: "abtxt" }, p.headline && h("p", { class: "lead", "data-te": "about.lead" }, p.headline), charReveal(cut ? bio.slice(0, 380).trim() + "…" : bio, "about.bio"), h("a", { class: "more", href: "#/about" }, "See more", h("span", { "aria-hidden": "true" }, "→")))));
  },
  async travel(b) {
    const r = await q(sb.from("travel_places").select("id,title,place,slug,visited_on,cover_url,description").order("sort_order").order("visited_on", { ascending: false }).limit(3));
    b.replaceChildren(r.length ? h("div", { class: "trows" }, r.map(travelRow)) : empty("The first trip will appear here."));
  },
  async achievements(b) {
    const r = await q(sb.from("achievements").select("*").order("sort_order").order("achieved_on", { ascending: false }).limit(4));
    b.replaceChildren(r.length ? h("div", { class: "wall" }, r.map(frameEl)) : empty("Nothing here yet."));
  },
  async memories(b) {
    const r = await q(sb.from("memories").select("*").order("sort_order").order("memory_date", { ascending: false }).limit(3));
    b.replaceChildren(r.length ? h("div", { class: "board" }, r.map(noteEl)) : empty("No notes pinned yet."));
  },
  async journal(b) {
    const r = await q(sb.from("journal_posts").select("id,title,slug,excerpt,published_at,body").order("published_at", { ascending: false }).limit(3));
    b.replaceChildren(r.length ? h("div", { class: "jlist" }, r.map(journalRow), h("a", { class: "viewall", href: "#/journal" }, "View all ›")) : empty("No pages written yet."));
  },
  async companies(b) {
    const r = await q(sb.from("companies").select("id,name,slug,logo_url,tagline,description,status,accent_color").order("priority", { ascending: false }).order("sort_order").limit(3));
    b.replaceChildren(r.length ? h("div", { class: "cgrid" }, r.map(companyCard)) : empty("Ventures will appear here."));
  },
  async guestbook(b) { const stage = h("div", { class: "stage" }); b.replaceChildren(stage); await buildBook(stage); },
  async hidden(b) { b.replaceChildren(h("p", { class: "lead" }, "There is a room behind a steel door. It opens only for people who know the word.")); },
  async capsule(b) {
    const r = await q(sb.from("time_capsules").select("id,title,opens_at").order("opens_at").limit(3));
    b.replaceChildren(r.length ? h("div", { class: "capgrid" }, r.map(capsuleCard)) : empty("No capsules sealed yet."));
  },
  async contact(b) { const soc = socialLinks(false); b.replaceChildren(h("p", { class: "lead", "data-te": "contact.text" }, "Have a project, a question or just want to say hi? Write to me."), soc.length ? h("div", { class: "socrow" }, soc) : null, h("div", { style: "margin-top:22px" }, consultBtn())); }
};

const marquee = () => { const words = vis().map(s => s.label.toUpperCase()); const row = () => h("div", { class: "mrow", "aria-hidden": "true" }, words.flatMap(w => [h("span", null, w), h("i", null, "✦")])); return h("div", { class: "marq", "aria-hidden": "true" }, h("div", { class: "mt" }, row(), row())); };
function buildHome() {
  const box = $("#sections"); box.replaceChildren(); if (S.anim.marquee !== false && vis().length) box.append(marquee());
  vis().forEach((s, i) => {
    const el = h("section", { class: "hs" + (S.anim.off && S.anim.off[s.key] ? " noanim" : ""), id: "s-" + s.key, "data-key": s.key },
      h("div", { class: "hs-head" }, h("div", null, h("p", { class: "kick", "data-te": "sec." + s.key + ".kick" }, String(i + 1).padStart(2, "0") + " — " + s.label.toUpperCase()), h("h2", { "data-te": "sec." + s.key + ".title" }, titleOf(s.key))), h("p", { class: "blurb", "data-te": "sec." + s.key + ".desc" }, s.blurb || "")),
      h("div", { class: "hs-body" }), s.key === "guestbook" || s.key === "about" ? null : h("a", { class: "more", href: "#/" + s.key, "data-te": "sec." + s.key + ".more" }, "See more", h("span", { "aria-hidden": "true" }, "→")));
    box.append(el); lazy.observe(el);
  });
  typo(box);
}
const lazy = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; lazy.unobserve(e.target);
  const key = e.target.dataset.key, body = $(".hs-body", e.target); body.replaceChildren(h("div", { class: "skel" }));
  Promise.resolve().then(() => PREVIEW[key] ? PREVIEW[key](body) : null).then(() => { applyTE(e.target); typo(e.target); reveal(e.target); })
    .catch(err => { console.error(err); body.replaceChildren(failBox()); });
}), { rootMargin: "250px" });

/* ---------- guest book (used inline on the home page and on its own page) ---------- */
async function buildBook(stage) {
  let rows = []; try { rows = await q(sb.from("guestbook_entries").select("name,location,message,created_at").order("created_at", { ascending: false }).limit(60)); } catch (e) { stage.replaceChildren(failBox()); return; }
  const g = S.guest || {}, per = 2, pages = []; for (let i = 0; i < rows.length; i += per) pages.push(rows.slice(i, i + per)); pages.push("sign");
  let cur = 0, busy = false; const note = h("div", { class: "note-s", role: "status" });
  const mk = i => {
    const p = pages[i], el = h("div", { class: "paper gm" });
    if (p === "sign") {
      const f = h("form", { class: "f", onsubmit: async ev => { ev.preventDefault(); const d = Object.fromEntries(new FormData(f)); if (!d.location) delete d.location; b.disabled = true; note.textContent = "Signing…"; SFX.scratch(); const { error } = await sb.from("guestbook_entries").insert(d); b.disabled = false; if (error) { note.textContent = "That didn’t go through. Check the fields and try again."; return; } f.reset(); note.textContent = "Thank you. Your note will appear after I approve it."; } },
        h("input", { name: "name", placeholder: "Your name", required: true, maxlength: 60, "aria-label": "Your name" }), h("input", { name: "location", placeholder: "Where from?", maxlength: 60, "aria-label": "Where from" }), h("textarea", { name: "message", placeholder: "Write in the book…", required: true, maxlength: 500, "aria-label": "Message" }));
      const b = h("button", { class: "btn dk" }, "Sign"); f.append(b); el.append(h("h3", null, "Leave your message"), f, note);
    } else if (!p.length) el.append(h("h3", null, "Visitors"), h("p", { class: "msg" }, "Be the first to sign."));
    else el.append(h("h3", null, "Visitors"), ...p.map((e, j) => h("div", { class: "gm" }, h("p", { class: "msg", "data-te": "guest.msg", style: "--d:" + (.3 + j * 1.5) + "s" }, e.message), h("p", { class: "sig" }, "— " + [e.name, e.location].filter(Boolean).join(", ")))));
    el.append(h("div", { style: "margin-top:auto;text-align:center;font:400 12px var(--type);color:#7d6c4a" }, "Page " + (i + 1) + " of " + pages.length)); applyTE(el); return el;
  };
  const book = h("div", { class: "book" }), under = h("div", { class: "under" }), leaf = h("div", { class: "leaf" }), front = h("div", { class: "face" }), back = h("div", { class: "face bk" });
  leaf.append(front, back);
  const cover = h("button", { class: "cover", "aria-label": "Open the guest book" }, h("div", null, h("b", { "data-te": "guest.cover" }, g.cover_title || "GUEST BOOK"), h("small", null, g.cover_sub || "AL MUBIN"), h("em", null, "Tap to open")));
  book.append(h("div", { class: "edge" }), under, leaf, cover); under.append(mk(0));
  const prev = h("button", { disabled: true, onclick: () => flip(-1) }, "← Previous"), next = h("button", { onclick: () => flip(1) }, "Next →"), pager = h("div", { class: "pager", style: "visibility:hidden" }, prev, next);
  const upd = () => { prev.disabled = cur === 0; next.disabled = cur === pages.length - 1; };
  async function flip(dir) {
    const to = cur + dir; if (busy || to < 0 || to >= pages.length) return; busy = true; SFX.flip();
    try {
      if (!reduce) {
        if (dir > 0) { under.replaceChildren(mk(to)); front.replaceChildren(mk(cur)); } else { under.replaceChildren(mk(cur)); front.replaceChildren(mk(to)); }
        leaf.style.display = "block";
        const kf = dir > 0 ? [{ transform: "rotateY(0deg) skewY(0deg)", filter: "brightness(1)" }, { transform: "rotateY(-55deg) skewY(1.5deg)", filter: "brightness(.9)" }, { transform: "rotateY(-110deg) skewY(-1deg)", filter: "brightness(.78)" }, { transform: "rotateY(-180deg) skewY(0deg)", filter: "brightness(1)" }]
          : [{ transform: "rotateY(-180deg) skewY(0deg)", filter: "brightness(1)" }, { transform: "rotateY(-110deg) skewY(-1deg)", filter: "brightness(.78)" }, { transform: "rotateY(-55deg) skewY(1.5deg)", filter: "brightness(.9)" }, { transform: "rotateY(0deg) skewY(0deg)", filter: "brightness(1)" }];
        await leaf.animate(kf, { duration: 1050, easing: "cubic-bezier(.45,.05,.3,1)", fill: "forwards" }).finished;
      }
      cur = to; under.replaceChildren(mk(cur));
    } catch (e) { cur = to; under.replaceChildren(mk(cur)); }
    leaf.getAnimations().forEach(a => a.cancel()); leaf.style.display = "none"; busy = false; upd();
  }
  cover.onclick = () => { SFX.open(); book.classList.add("open"); pager.style.visibility = "visible"; cover.style.pointerEvents = "none"; cover.tabIndex = -1; };
  stage.replaceChildren(h("div", { class: "bkw" }, book, pager)); applyTE(stage);
}

/* ---------- page helpers ---------- */
const head = (key, label, titleText) => h("header", { class: "pghead" }, h("p", { class: "kick" }, label.toUpperCase()), h("h1", { class: "pt", "data-te": "page." + key + ".title" }, titleText || label), sec(key).blurb && h("p", { class: "intro", "data-te": "page." + key + ".intro" }, sec(key).blurb));
const hasHead = (k, box) => box.append(head(k, sec(k).label));

/* ---------- pages ---------- */
const PAGES = {
  async about(box) {
    const p = await q(sb.from("profile").select("*").eq("id", 1).maybeSingle()); if (!p) { hasHead("about", box); box.append(empty("Coming soon.")); return; }
    const facts = J(p.facts).filter(f => f.label || f.value).map(f => h("div", { class: "fc rv" }, h("small", null, f.label || ""), h("b", null, f.value || "")));
    box.append(h("div", { class: "abt full" },
      h("div", { class: "abphoto drop" }, pic(p.photo_url, p.name) || h("div")),
      h("div", { class: "abtxt" }, h("p", { class: "kick" }, "ABOUT"), h("h1", { class: "pt", "data-te": "about.name" }, p.name || "About"), p.headline && h("p", { class: "lead", "data-te": "about.lead" }, p.headline), charReveal(p.bio || "", "about.bio"),
        h("div", { class: "endline" }, "SCROLL DOWN TO REACH THE END"), facts.length ? h("div", { class: "facts2" }, facts) : null)));
  },

  async travel(box, arg) {
    if (!arg) {
      hasHead("travel", box);
      const r = await q(sb.from("travel_places").select("id,title,place,slug,visited_on,cover_url,description").order("sort_order").order("visited_on", { ascending: false }));
      box.append(r.length ? h("div", { class: "trows" }, r.map(travelRow)) : empty("No trips yet.")); return;
    }
    const isId = /^[0-9a-f-]{36}$/i.test(arg);
    const p = await q(sb.from("travel_places").select("*").eq(isId ? "id" : "slug", arg).maybeSingle());
    if (!p) { box.append(h("h1", { class: "pt" }, "Trip not found")); return; }
    document.title = p.title + " — Al Mubin";
    const photos = await q(sb.from("travel_photos").select("*").eq("place_id", p.id).order("sort_order"));
    box.append(h("div", { class: "thead" }, h("div", null, h("p", { class: "kick" }, [p.place, fd(p.visited_on, { day: "numeric", month: "long", year: "numeric" })].filter(Boolean).join(" · ").toUpperCase()), h("h1", { class: "pt", "data-te": "travel.cardTitle" }, p.title)), p.description && h("p", { class: "lead", "data-te": "travel.caption" }, p.description)));
    if (!photos.length && safe(p.cover_url)) box.append(h("div", { class: "trow" }, h("div", { class: "pic rv" }, pic(p.cover_url, p.title)), h("div")));
    photos.forEach((ph, i) => {
      const px = h("div", { class: "pic rv" }, pic(ph.image_url, ph.caption || p.title));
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
    box.append(st, h("div", { class: "wall" }, r.map(frameEl)));
  },

  async memories(box) {
    hasHead("memories", box);
    const r = await q(sb.from("memories").select("*").order("sort_order").order("memory_date", { ascending: false }));
    box.append(r.length ? h("div", { class: "board" }, r.map(noteEl)) : empty("No notes pinned yet."));
  },

  async journal(box, arg) {
    if (!arg) {
      box.append(h("h1", { class: "pt jt", "data-te": "page.journal.title" }, "Journal"));
      const r = await q(sb.from("journal_posts").select("id,title,slug,excerpt,published_at,body").order("published_at", { ascending: false }));
      box.append(r.length ? h("div", { class: "jlist" }, r.map(journalRow)) : empty("No pages written yet.")); return;
    }
    const p = await q(sb.from("journal_posts").select("*").eq("slug", arg).maybeSingle());
    if (!p) { box.append(h("h1", { class: "pt" }, "Page not found")); return; }
    document.title = p.title + " — Al Mubin";
    box.append(h("article", { class: "jart" }, h("p", { class: "kick", "data-te": "journal.date" }, fdl(p.published_at).toUpperCase() + " · " + readMin(p.body) + " MIN READ"), h("h1", { class: "pt", "data-te": "journal.title" }, p.title),
      safe(p.cover_url) && h("div", { class: "cvimg" }, pic(p.cover_url, p.title)), h("div", { class: "jb", "data-te": "journal.body" }, paras(p.body))));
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

  async guestbook(box) { hasHead("guestbook", box); const stage = h("div", { class: "stage" }); box.append(stage); await buildBook(stage); },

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
    box.append(h("div", { class: "capgrid" }, rows.map(capsuleCard)));
  },

  async contact(box) {
    hasHead("contact", box);
    const n = h("div", { class: "note-s", role: "status" });
    const f = h("form", { class: "f", onsubmit: async e => { e.preventDefault(); b.disabled = true; n.textContent = "Sending…"; const { error } = await sb.from("messages").insert(Object.fromEntries(new FormData(f))); b.disabled = false; if (error) { n.textContent = "Your message didn’t send. Check the fields and try again."; return; } f.reset(); SFX.ding(); n.textContent = "Message sent. It will reach me for review. Thank you."; } },
      h("input", { name: "name", placeholder: "Your name", required: true, maxlength: 80, "aria-label": "Your name" }), h("input", { name: "email", type: "email", placeholder: "Your email", required: true, maxlength: 120, "aria-label": "Your email" }), h("textarea", { name: "message", placeholder: "What would you like to say?", required: true, maxlength: 2000, "aria-label": "Message" }));
    const b = h("button", { class: "btn dk" }, "Send message"); f.append(b, n);
    const links = socialLinks(true), cb = consultBtn(), c = S.contact.consult || {};
    box.append(h("div", { class: "grid2" }, f, h("div", { class: "cside" }, h("p", { class: "lead", "data-te": "contact.text" }, "Write to me and I will reply."), links.length ? h("div", { class: "clist" }, links) : null,
      cb ? h("div", { class: "consult" }, h("h3", null, c.title || "Book a Consultant"), h("p", { class: "mut" }, c.text || "Reserve a one-to-one session."), cb) : null)));
  }
};

/* ---------- router (never leaves a blank screen) ---------- */
const page = $("#page"), home = $("#home"); let navTimer, lastSection = null;
function parse() { const p = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean), d = x => { try { return decodeURIComponent(x); } catch (e) { return x; } }; return { name: p[0] || "", arg: p[1] ? d(p[1]) : null, arg2: p[2] ? d(p[2]) : null }; }
function showHome() {
  home.style.display = ""; page.style.display = "none"; page.classList.remove("bleed"); document.title = "Al Mubin — Personal Universe";
  const t = lastSection && $("#s-" + lastSection); lastSection = null; if (t) t.scrollIntoView(); else scrollTo(0, 0); scrollHero();
}
const badPath = () => /^https?:$/.test(location.protocol) && !["/", "/index.html", ""].includes(location.pathname);
function renderNotFound() {
  home.style.display = "none"; page.style.display = "block"; page.classList.remove("bleed"); scrollTo(0, 0); document.title = "Page not found — Al Mubin";
  const n = S.notfound || {}, d = [1, 2, 3].includes(+n.design) ? +n.design : 1, title = n.title || "Page not found", text = n.text || "The page you are looking for has moved, is private, or never existed.", btn = n.button || "Back to home";
  const art = d === 1 ? h("p", { class: "nf4", "aria-hidden": "true" }, "404") : d === 2 ? h("div", { class: "orbit", "aria-hidden": "true" }, h("i"), h("i"), h("i"), h("b", null, "404")) : h("div", { class: "nfnote", "aria-hidden": "true" }, h("span", { class: "tape" }), h("p", { class: "nfh" }, "Oops… nothing here"), h("small", null, "404"));
  page.replaceChildren(h("div", { class: "nf nf" + d }, art, h("h1", { class: "nft" }, title), h("p", { class: "nfp" }, text), h("a", { class: "btn dk", href: "#/" }, btn)));
  applyTE(page); typo(page); reveal(page);
}
function route() {
  page.classList.remove("bleed", "noanim"); toggleMenu(false);
  const { name, arg, arg2 } = parse();
  try {
    if (badPath() || name === "__404") { renderNotFound(); return; }
    if (!name) { showHome(); return; }
    const s = S.sections.find(x => x.key === name);
    if (!PAGES[name] || !s || !s.visible || s.in_hidden) { renderNotFound(); return; }
    lastSection = name; home.style.display = "none"; page.style.display = "block"; scrollTo(0, 0);
    if (S.anim.off && S.anim.off[name]) page.classList.add("noanim");
    document.title = s.label + " — Al Mubin";
    const box = h("div", { class: "pg" }); page.replaceChildren(box);
    if (!(name === "companies" && arg)) box.append(h("a", { class: "back", href: arg ? "#/" + name : "#/", "data-te": "back.button" }, "← Previous page"));
    const body = h("div"); box.append(body);
    box.append(h("div", { class: "skel", id: "ld", style: "margin-top:20px" }));
    Promise.resolve().then(() => PAGES[name](body, arg, arg2)).catch(e => { console.error(e); body.replaceChildren(failBox()); }).finally(() => { const l = $("#ld"); if (l) l.remove(); applyTE(page); typo(page); applyTE(page); reveal(page); });
  } catch (e) { console.error(e); page.style.display = "block"; home.style.display = "none"; page.replaceChildren(failBox()); }
}
function navigate() {
  clearTimeout(navTimer); const w = $("#wipe"), mode = (S.anim && S.anim.transition) || "slices";
  if (reduce || mode === "none") { route(); return; }
  w.classList.toggle("fade", mode === "fade"); w.classList.add("on");
  navTimer = setTimeout(() => { try { route(); } finally { setTimeout(() => w.classList.remove("on"), 140); } }, mode === "fade" ? 380 : 620);
  setTimeout(() => w.classList.remove("on"), 3500);
}
addEventListener("hashchange", navigate);
if ("scrollRestoration" in history) history.scrollRestoration = "manual";

/* ---------- footer (fully editable from the panel) ---------- */
function buildFooter() {
  const f = $("#footer"), v = vis(), logo = safe(S.brand.logo_url), F = S.footer || {}, name = S.brand.name || "Al Mubin";
  const def = v.slice(0, 6).map(s => ({ label: s.label, url: "#/" + s.key })), custom = J(F.cols).flat().filter(l => l && l.url), links = custom.length ? custom : def;
  const brandTxt = F.brand || name.toUpperCase();
  f.replaceChildren(F.show_dots === true ? h("div", { class: "dots", "aria-hidden": "true" }, h("div", { class: "dots__l" })) : null,
    h("div", { class: "sf__in" }, h("div", { class: "sf__top" }, h("h2", { "data-te": "footer.heading" }, F.heading || "Welcome to the world of " + name),
      h("nav", { "aria-label": "Footer links" }, links.map(l => { const href = cleanHref(l.url); return href ? h("a", { href, target: /^https?:/.test(href) ? "_blank" : null, rel: "noopener", "data-te": "footer.links" }, l.label || l.url) : null; }))),
      F.show_brand === false ? null : h("a", { class: "sf__brand", href: "#/", "aria-label": "Home", "data-te": "footer.brand", onclick: e => { e.preventDefault(); goTop(); } }, logo && !F.brand ? h("img", { src: logo, alt: name }) : brandTxt),
      h("div", { class: "sf__legal", "data-te": "footer.legal" }, h("p", null, F.legal || "© " + new Date().getFullYear() + " " + name), F.note ? h("span", null, F.note) : null)));
}

/* ---------- consent-based visit note ---------- */
async function track() {
  if (sessionStorage.getItem("tracked")) return; sessionStorage.setItem("tracked", "1");
  let model = ""; try { const v = await navigator.userAgentData.getHighEntropyValues(["model"]); model = v.model || ""; } catch (e) {}
  let sid = sessionStorage.getItem("sid"); if (!sid) { sid = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); sessionStorage.setItem("sid", sid); }
  const u = new URLSearchParams(location.search), utm = {}; ["utm_source", "utm_medium", "utm_campaign"].forEach(k => { if (u.get(k)) utm[k] = u.get(k); });
  fetch(CFG.url + "/functions/v1/track-visit", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", apikey: CFG.key }, body: JSON.stringify({ path: location.pathname + location.hash, referrer: document.referrer, language: navigator.language, screen: screen.width + "x" + screen.height, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, model, session: sid, utm: Object.keys(utm).length ? utm : null }) }).catch(() => {});
}
function consent() {
  const c = localStorage.getItem("consent");
  if (c === "1") track(); else if (c === null) { $("#consent").style.display = "block"; $("#cy").onclick = () => { localStorage.setItem("consent", "1"); $("#consent").style.display = "none"; track(); }; $("#cn").onclick = () => { localStorage.setItem("consent", "0"); $("#consent").style.display = "none"; }; }
}

/* ---------- animation control, effects, cursor, intro, ambient sound ---------- */
function applyAnim() {
  const a = S.anim || {}, r = document.documentElement.style, sp = Math.min(3, Math.max(.3, +a.speed || 1)), it = a.intensity == null ? 1 : Math.min(2, Math.max(0, +a.intensity));
  r.setProperty("--spd", String(1 / sp)); r.setProperty("--int", String(it)); if (a.off_all) document.documentElement.classList.add("noanim");
}
function initFX() {
  const a = S.anim || {};
  if (a.progress !== false) { const bar = h("div", { id: "prog", "aria-hidden": "true" }); document.body.append(bar); const up = () => { const m = document.documentElement.scrollHeight - innerHeight; bar.style.transform = "scaleX(" + (m > 0 ? Math.min(1, scrollY / m) : 0) + ")"; }; addEventListener("scroll", () => requestAnimationFrame(up), { passive: true }); up(); }
  if (reduce || matchMedia("(pointer:coarse)").matches) return;
  let mag = null, tl = null;
  document.addEventListener("pointermove", e => {
    const t = e.target.closest && e.target.closest(".btn,.pill,.more,.viewall");
    if (a.magnetic !== false && t && !t.dataset.te) { const r = t.getBoundingClientRect(); t.style.translate = (e.clientX - (r.left + r.width / 2)) * .25 + "px " + (e.clientY - (r.top + r.height / 2)) * .35 + "px"; mag = t; } else if (mag) { mag.style.translate = ""; mag = null; }
    const c = e.target.closest && e.target.closest(".ccard,.fc,.consult,.svc div,.soc,.tl div");
    if (a.tilt !== false && c) { const r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5; c.style.transform = "perspective(900px) rotateX(" + (-py * 6) + "deg) rotateY(" + (px * 8) + "deg)"; tl = c; } else if (tl) { tl.style.transform = ""; tl = null; }
  }, { passive: true });
}
function initCursor() {
  const c = S.cursor || {}; if (!c.style || c.style === "none" || reduce || !matchMedia("(pointer:fine)").matches) return;
  const el = h("div", { class: "cur cur-" + c.style, "aria-hidden": "true", style: "--cc:" + (/^#[0-9a-f]{6}$/i.test(c.color) ? c.color : "#ffffff") + ";--cs:" + Math.min(120, Math.max(8, +c.size || 36)) + "px" }, h("span", { class: "curt" }));
  document.body.append(el); document.body.classList.add("hascur"); let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y, on = false;
  addEventListener("pointermove", e => { tx = e.clientX; ty = e.clientY; if (!on) { el.classList.add("on"); on = true; } const t = e.target.closest ? e.target.closest("a,button,[data-cursor],img,input,textarea,select") : null, img = !!t && t.tagName === "IMG";
    el.classList.toggle("hov", !!t && !img); el.classList.toggle("img", img); el.firstChild.textContent = img ? "View" : (t && t.dataset && t.dataset.cursor) || ""; }, { passive: true });
  addEventListener("pointerdown", () => el.classList.add("dn")); addEventListener("pointerup", () => el.classList.remove("dn"));
  document.addEventListener("pointerleave", () => { el.classList.remove("on"); on = false; });
  (function loop() { const k = c.style === "dot" ? 1 : .18; x += (tx - x) * k; y += (ty - y) * k; el.style.transform = "translate3d(" + x + "px," + y + "px,0)"; requestAnimationFrame(loop); })();
}
function runIntro() {
  const el = $("#intro"); if (!el) return; const c = S.intro || {};
  try { localStorage.setItem("introOn", c.on ? "1" : "0"); } catch (e) {}
  if (!c.on || reduce || sessionStorage.getItem("intro")) { el.remove(); document.documentElement.classList.remove("intro-on"); return; }
  sessionStorage.setItem("intro", "1"); const dur = Math.min(8, Math.max(1, +c.duration || 2.4)), ok = x => /^#[0-9a-f]{6}$/i.test(x);
  el.style.background = ok(c.bg) ? c.bg : "#1e2429"; el.style.color = ok(c.color) ? c.color : "#ffffff"; el.classList.add("show");
  el.replaceChildren(safe(c.logo_url) ? h("img", { src: c.logo_url, alt: "", class: "ilogo" }) : null, h("div", { class: "itext", "aria-label": c.text || "AL MUBIN" }, [...(c.text || "AL MUBIN")].map((ch, i) => h("span", { "aria-hidden": "true", style: "--i:" + i }, ch === " " ? "\u00a0" : ch))), c.sub ? h("p", { class: "isub" }, c.sub) : null, h("div", { class: "ibar" }, h("i", { style: "animation-duration:" + dur + "s" })));
  setTimeout(() => { el.classList.add("out"); setTimeout(() => { el.remove(); document.documentElement.classList.remove("intro-on"); }, 900); }, dur * 1000);
}
function initAudio() {
  const a = S.audio || {}; if (!safe(a.url)) return;
  const au = new Audio(a.url); au.loop = true; au.preload = "none"; au.volume = Math.min(1, Math.max(0, a.volume == null ? .35 : +a.volume));
  const btn = h("button", { class: "ambb", "aria-label": "Ambient sound", "aria-pressed": "false", onclick: () => { if (au.paused) au.play().then(() => { btn.classList.add("on"); btn.setAttribute("aria-pressed", "true"); }).catch(() => {}); else { au.pause(); btn.classList.remove("on"); btn.setAttribute("aria-pressed", "false"); } } }, h("span", { class: "eq", "aria-hidden": "true" }, h("i"), h("i"), h("i")), h("span", { class: "lbl" }, a.label || "Ambient"));
  const vol = h("input", { type: "range", min: 0, max: 100, value: Math.round(au.volume * 100), "aria-label": "Volume", oninput: () => { au.volume = vol.value / 100; } });
  document.body.append(h("div", { class: "amb" }, btn, vol));
}

/* ---------- boot (never leaves a blank page) ---------- */
let BOOTED = false;
function showLoadError() {
  if ($("#loaderr")) return; const i = $("#intro"); if (i) i.remove(); document.documentElement.classList.remove("intro-on");
  document.body.append(h("div", { id: "loaderr", role: "alert" }, h("b", null, "The page is having trouble loading. "), h("span", null, "Check your connection and "), h("button", { onclick: () => location.reload() }, "reload")));
}
addEventListener("error", () => { if (!BOOTED) showLoadError(); });
addEventListener("unhandledrejection", () => { if (!BOOTED) setTimeout(() => { if (!BOOTED) showLoadError(); }, 1500); });
setTimeout(() => { if (!BOOTED) showLoadError(); }, 9000);
async function fetchState() {
  const [sr, st] = await Promise.all([sb.from("sections").select("*").order("sort_order"), sb.from("site_settings").select("key,value")]);
  if (sr.error || st.error) throw (sr.error || st.error);
  const m = Object.fromEntries((st.data || []).map(r => [r.key, r.value]));
  return { sections: sr.data || [], hero: m.hero || {}, brand: m.brand || {}, styles: m.styles || {}, footer: m.footer || null, contact: m.contact || {}, guest: m.guest || {}, ui: m.ui || {}, anim: m.anim || {}, cursor: m.cursor || {}, intro: m.intro || {}, audio: m.audio || {}, notfound: m.notfound || {}, timeline: m.timeline || {}, hiddenroom: m.hiddenroom || {} };
}
function buildAll() { applyUI(); applyAnim(); loadFonts(); buildNav(); buildMenu(); buildHero(); buildHome(); buildFooter(); applyTE(); }
const site2Ready = () => new Promise(r => { let n = 0; const t = () => (window.SITE2 || n++ > 150) ? r() : setTimeout(t, 20); t(); });
async function boot() {
  await site2Ready();
  let cache = null; try { cache = JSON.parse(localStorage.getItem("u_state") || "null"); } catch (e) {}
  const fresh = fetchState().then(o => { try { localStorage.setItem("u_state", JSON.stringify(o)); } catch (e) {} return o; });
  fresh.catch(() => {});
  let first = null; try { first = await Promise.race([fresh, new Promise(r => setTimeout(() => r(null), cache ? 900 : 3500))]); } catch (e) { console.error(e); }
  if (first) Object.assign(S, first); else if (cache) Object.assign(S, cache);
  if (!S.sections.length) S.sections = CFG.sections.map((s, i) => ({ key: s.key, label: s.label, blurb: "", visible: true, in_hidden: false, sort_order: i }));
  buildAll(); initFX(); initCursor(); initAudio(); runIntro(); initTranslate();
  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { applyTE(); setHeroVars(); scrollHero(); }, 120); });
  route(); consent(); BOOTED = true;
  if (!first) fresh.then(o => { if (JSON.stringify(o) !== JSON.stringify(cache)) { Object.assign(S, o); buildAll(); route(); } }).catch(() => {});
}
boot().catch(e => { console.error(e); showLoadError(); });
