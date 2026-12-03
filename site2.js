"use strict";
/* Loaded after site.js. Adds: three website designs, Hidden Room 2, Collection, My Favourites, Timeline. */

/* =====================================================================
   DESIGNS — Editorial (site.js), Bento (tile mosaic), Cinema (full-screen scenes)
   ===================================================================== */
const _buildEditorial = buildHome;
buildHome = function () {
  $$(".dotnav").forEach(e => e.remove());
  if (S.design === "bento") buildBento(); else if (S.design === "cinema") buildCinema(); else _buildEditorial();
};

const SPANS = [[5, 2], [7, 2], [4, 1], [4, 1], [4, 1], [6, 1], [6, 1], [4, 1], [4, 1], [4, 1], [6, 1], [6, 1]];
const tileIO = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; tileIO.unobserve(e.target); e.target.classList.add("in");
  const k = e.target.dataset.key, b = $(".tb", e.target);
  Promise.resolve().then(() => (TILE[k] || TILE._)(b, sec(k))).then(() => applyTE(e.target)).catch(err => console.error(err));
}), { rootMargin: "120px" });

function buildBento() {
  const box = $("#sections"); box.replaceChildren(); const list = vis(), grid = h("div", { class: "bento" });
  list.forEach((s, i) => {
    const [c, r] = SPANS[i % SPANS.length];
    grid.append(h("a", { class: "tile" + (S.anim.off && S.anim.off[s.key] ? " noanim" : ""), href: "#/" + s.key, "data-key": s.key, style: "--c:" + c + ";--r:" + r },
      h("div", { class: "th" }, h("span", { class: "tn" }, String(i + 1).padStart(2, "0")), h("h2", { "data-te": "sec." + s.key + ".title" }, titleOf(s.key)), h("p", { "data-te": "sec." + s.key + ".desc" }, s.blurb || "")),
      h("div", { class: "tb" }), h("span", { class: "go", "aria-hidden": "true" }, "↗")));
  });
  box.append(grid); $$(".tile", grid).forEach(t => tileIO.observe(t));
}
const TILE = {
  async _() {},
  async about(b) { const p = await q(sb.from("profile").select("name,bio,photo_url").eq("id", 1).maybeSingle()); if (!p) return; const t = p.bio || ""; b.replaceChildren(h("div", { class: "tabout" }, pic(p.photo_url, p.name) || h("div"), h("p", null, t.slice(0, 150) + (t.length > 150 ? "…" : "")))); },
  async travel(b) { const r = await q(sb.from("travel_places").select("id,title,place,cover_url").order("sort_order").limit(3)); b.replaceChildren(h("div", { class: "tthumbs" }, r.map(x => h("figure", null, pic(x.cover_url, x.title) || h("div", { class: "ph0" }), h("figcaption", null, x.place || x.title))))); },
  async achievements(b) { const r = await q(sb.from("achievements").select("title,achieved_on").order("sort_order").limit(3)); b.replaceChildren(h("div", { class: "tlist" }, r.map(x => h("div", null, h("b", null, x.title), x.achieved_on ? h("small", null, x.achieved_on.slice(0, 4)) : null)))); },
  async memories(b) { const r = await q(sb.from("memories").select("title,image_url").order("sort_order").limit(3)); b.replaceChildren(h("div", { class: "tthumbs" }, r.map(x => h("figure", null, pic(x.image_url, x.title) || h("div", { class: "ph0" }), h("figcaption", null, x.title))))); },
  async journal(b) { const r = await q(sb.from("journal_posts").select("title,published_at").order("published_at", { ascending: false }).limit(3)); b.replaceChildren(h("div", { class: "tlist" }, r.map(x => h("div", null, h("b", null, x.title), h("small", null, fdt(x.published_at)))))); },
  async companies(b) { const r = await q(sb.from("companies").select("name,status").order("priority", { ascending: false }).limit(4)); b.replaceChildren(h("div", { class: "tlist" }, r.map(x => h("div", null, h("b", null, x.name), h("small", null, x.status))))); },
  async guestbook(b) { const r = await q(sb.from("guestbook_entries").select("name,message").order("created_at", { ascending: false }).limit(1)); b.replaceChildren(h("p", { style: "font:400 15px/1.7 var(--pen)" }, r[0] ? "“" + r[0].message.slice(0, 110) + "” — " + r[0].name : "Be the first to sign the book.")); },
  async capsule(b) { const r = await q(sb.from("time_capsules").select("title,opens_at").order("opens_at")); const nx = r.find(x => new Date(x.opens_at) > new Date()); b.replaceChildren(h("p", { class: "tbig" }, nx ? Math.max(0, Math.ceil((new Date(nx.opens_at) - Date.now()) / 864e5)) + " days" : r.length + " sealed"), h("small", null, nx ? "until “" + nx.title + "” opens" : "letters waiting")); },
  async contact(b) { const l = J(S.contact.links).filter(x => x.url).slice(0, 6); b.replaceChildren(l.length ? h("div", { class: "socrow" }, l.map(x => iconEl(x.type))) : h("p", null, "Say hello")); },
  async collection(b) { const r = await q(sb.from("collection_items").select("name,cover_url").order("sort_order").limit(3)); b.replaceChildren(h("div", { class: "tthumbs" }, r.map(x => h("figure", null, pic(x.cover_url, x.name) || h("div", { class: "ph0" }), h("figcaption", null, x.name))))); },
  async favourites(b) { const r = await q(sb.from("favourite_categories").select("name").order("sort_order").limit(5)); b.replaceChildren(h("div", { class: "tlist" }, r.map(x => h("div", null, h("b", null, x.name))))); },
  async timeline(b) { const r = await q(sb.from("timeline_entries").select("year").order("year")); const ys = [...new Set(r.map(x => x.year))]; b.replaceChildren(h("p", { class: "tbig" }, ys.length ? ys[0] + " → " + ys[ys.length - 1] : "—")); }
};

function buildCinema() {
  const box = $("#sections"); box.replaceChildren(); const list = vis();
  list.forEach((s, i) => box.append(h("section", { class: "panel" + (S.anim.off && S.anim.off[s.key] ? " noanim" : ""), id: "s-" + s.key, "data-key": s.key },
    h("div", { class: "pl" }, h("span", { class: "pn" }, String(i + 1).padStart(2, "0")), h("h2", { "data-te": "sec." + s.key + ".title" }, titleOf(s.key)), h("p", { class: "pb", "data-te": "sec." + s.key + ".desc" }, s.blurb || ""),
      s.key === "guestbook" ? null : h("a", { class: "go", href: "#/" + s.key, "data-te": "sec." + s.key + ".more" }, "Enter", h("span", { "aria-hidden": "true" }, "→"))),
    h("div", { class: "hs-body pr" }))));
  $$(".panel", box).forEach(p => lazy.observe(p));
  const dots = h("nav", { class: "dotnav", "aria-label": "Sections" }, list.map(s => h("a", { href: "#s-" + s.key, "aria-label": s.label, onclick: e => { e.preventDefault(); const t = $("#s-" + s.key); if (t) t.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); } }, h("span", null, s.label))));
  $("#home").append(dots);
  const io2 = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) $$("a", dots).forEach((a, k) => a.classList.toggle("on", !!list[k] && "s-" + list[k].key === e.target.id)); }), { threshold: .5 });
  $$(".panel", box).forEach(p => io2.observe(p)); typo(box);
}

/* =====================================================================
   HIDDEN ROOM 2 — a door that really opens, then wings for the sections placed inside
   ===================================================================== */
const HR_TABLE = { travel: "travel_places", achievements: "achievements", memories: "memories", journal: "journal_posts", companies: "companies", capsule: "time_capsules", collection: "collection_items", favourites: "favourite_items", timeline: "timeline_entries" };
const HSFX = {
  spin() { for (let i = 0; i < 9; i++) tone(820 + i * 35, .035, .03, "square", i * .11); },
  bolts() { [0, .16, .32].forEach(t => { tone(130, .2, .09, "square", t); noise(.14, { type: "lowpass", f: 900, g: .22, when: t }); }); },
  creak() { noise(1.3, { f: 380, sweep: 2.4, q: 6, g: .1 }); tone(46, 1.1, .05, "sawtooth"); },
  boom() { SFX.thud(); noise(.8, { type: "lowpass", f: 220, g: .25 }); }
};
const RING = '<svg viewBox="0 0 128 128" aria-hidden="true"><circle cx="64" cy="70" r="38" fill="none" stroke="#c9a24a" stroke-width="10"/><circle cx="64" cy="22" r="14" fill="#c9a24a" stroke="#6b5420" stroke-width="3"/></svg>';

PAGES.hidden = async function (box, arg, arg2) {
  if (HIDDEN.unlocked && arg) return hiddenSection(box, arg, arg2);
  const cfg = S.hiddenroom || {};
  box.append(head("hidden", sec("hidden").label, cfg.title || null));
  if (HIDDEN.unlocked) { hiddenHub(box); return; }
  const wood = cfg.door === "wood", loud = cfg.sound !== false, note = h("div", { class: "note-s", role: "status" });
  const room = h("div", { class: "vroom door-" + (wood ? "wood" : "vault") });
  const bolts = () => [1, 2, 3].map(n => h("i", { class: "bolt b" + n }));
  const form = h("form", { onsubmit: async e => {
    e.preventDefault(); const pw = form.pw.value; note.textContent = "Checking…";
    const { data, error } = await sb.rpc("hidden_room_unlock", { pw }); form.pw.value = "";
    if (error) { note.textContent = /too_many/.test(error.message) ? "Too many attempts. Try again in a little while." : "Something went wrong. Try again."; return; }
    if (data === null) { if (loud) SFX.wrong(); note.textContent = "That isn’t the word."; if (!reduce) form.animate([{ transform: "translateX(0)" }, { transform: "translateX(-8px)" }, { transform: "translateX(8px)" }, { transform: "translateX(0)" }], { duration: 300 }); return; }
    HIDDEN.data = data.tables || {}; HIDDEN.items = data.items || []; HIDDEN.unlocked = true; note.textContent = "";
    if (reduce) { route(); return; }
    room.classList.add("turn"); if (loud) HSFX.spin();
    setTimeout(() => { room.classList.add("unbolt"); if (loud) HSFX.bolts(); }, 1100);
    setTimeout(() => { room.classList.add("open"); if (loud) { HSFX.creak(); setTimeout(HSFX.boom, 700); } }, 1900);
    setTimeout(() => route(), 4400);
  } }, h("input", { name: "pw", type: "password", placeholder: "The word", required: true, autocomplete: "off", "aria-label": "Password" }), h("button", { class: "btn" }, wood ? "Knock" : "Turn the wheel"));
  room.append(h("div", { class: "glow" }), h("div", { class: "dleaf l" }, bolts()), h("div", { class: "dleaf r" }, bolts()),
    h("div", { class: "vlock" }, svgEl(wood ? RING : WHEEL, "dwheel"), h("p", null, cfg.hint || "This door opens for invited guests."), form, note));
  box.append(room);
};
function hiddenHub(box) {
  const cfg = S.hiddenroom || {}, wings = S.sections.filter(s => s.visible && s.in_hidden).sort((a, b) => a.sort_order - b.sort_order);
  const count = s => (HIDDEN.data[HR_TABLE[s.key]] || []).length;
  box.append(h("div", { class: "hubroom" }, h("p", { class: "hubwelcome", "data-te": "hidden.welcome" }, cfg.welcome || "You found it. Look around."),
    wings.length ? h("div", { class: "wings" }, wings.map(s => h("a", { class: "wing rv", href: "#/hidden/" + s.key }, h("span", { class: "cnt" }, String(count(s))), h("b", null, s.label), h("small", null, s.blurb || "")))) : h("p", { class: "mut" }, "No sections have been moved into this room yet."),
    HIDDEN.items.length ? h("div", { class: "hnotes" }, HIDDEN.items.map(i => h("article", { class: "rv" }, h("h3", null, i.title), pic(i.image_url, i.title), h("div", null, paras(i.body))))) : null));
}
async function hiddenSection(box, key, arg2) {
  const s = S.sections.find(x => x.key === key && x.visible && x.in_hidden);
  const rb = box.parentNode && box.parentNode.querySelector ? box.parentNode.querySelector(".back") : null; if (rb) rb.setAttribute("href", arg2 ? "#/hidden/" + key : "#/hidden");
  if (!s || !PAGES[key]) { box.append(empty("This wing is not available.")); return; }
  const body = h("div"); box.append(body);
  HIDDEN.on = true; try { await PAGES[key](body, arg2); } finally { HIDDEN.on = false; }
  const keys = new Set(S.sections.filter(x => x.in_hidden).map(x => x.key));
  $$("a", body).forEach(a => { const href = a.getAttribute("href") || "", m = href.match(/^#\/([^/]+)(\/.*)?$/); if (m && keys.has(m[1])) a.setAttribute("href", "#/hidden/" + m[1] + (m[2] || "")); else if (href === "#/") a.setAttribute("href", "#/hidden"); });
}

/* =====================================================================
   COLLECTION — categories (perfumes, watches, coins, banknotes…) and pieces
   ===================================================================== */
const collCard = it => h("a", { class: "ccell rv", href: "#/collection/" + enc(it.slug) }, h("div", { class: "cim" }, pic(it.cover_url, it.name) || h("div", { class: "ph0" })),
  h("div", { class: "cmeta" }, h("small", null, [it.brand, it.year].filter(Boolean).join(" · ")), h("h3", { "data-te": "coll.title" }, it.name)));
PREVIEW.collection = async b => { const r = await q(sb.from("collection_items").select("id,name,slug,brand,year,cover_url").order("sort_order").limit(3)); b.replaceChildren(r.length ? h("div", { class: "cgrid2" }, r.map(collCard)) : empty("The first pieces will appear here.")); };
PAGES.collection = async (box, arg) => {
  if (!arg) {
    hasHead("collection", box);
    const [cats, items] = await Promise.all([q(sb.from("collection_categories").select("*").order("sort_order")), q(sb.from("collection_items").select("*").order("sort_order"))]);
    if (!items.length) { box.append(empty("The cabinet is empty for now.")); return; }
    const tabs = h("div", { class: "ctabs" }), grid = h("div", { class: "cgrid2" }); let cur = "all";
    const draw = () => {
      tabs.replaceChildren(h("button", { class: cur === "all" ? "on" : "", onclick: () => { cur = "all"; draw(); } }, "All (" + items.length + ")"), ...cats.filter(c => items.some(i => i.category_id === c.id)).map(c => h("button", { class: cur === c.id ? "on" : "", onclick: () => { cur = c.id; draw(); } }, c.name + " (" + items.filter(i => i.category_id === c.id).length + ")")));
      grid.replaceChildren(...items.filter(i => cur === "all" || i.category_id === cur).map(collCard)); applyTE(grid); reveal(grid);
    };
    draw(); box.append(tabs, grid); return;
  }
  const it = await q(sb.from("collection_items").select("*").eq("slug", arg).maybeSingle()); if (!it) { box.append(h("h1", { class: "pt" }, "Not found")); return; }
  const cat = await q(sb.from("collection_categories").select("name").eq("id", it.category_id).maybeSingle());
  document.title = it.name + " — Al Mubin";
  const imgs = [it.cover_url, ...J(it.images).map(i => i && i.url)].filter(safe), main = h("div", { class: "cmain" }, imgs[0] ? h("img", { src: imgs[0], alt: it.name }) : null);
  const thumbs = h("div", { class: "cthumbs" }, imgs.length > 1 ? imgs.map((u, i) => h("button", { class: i === 0 ? "on" : "", "aria-label": "Photo " + (i + 1), onclick: e => { main.firstChild.src = u; $$("button", thumbs).forEach(b => b.classList.remove("on")); e.currentTarget.classList.add("on"); } }, h("img", { src: u, alt: "" }))) : null);
  const det = J(it.details).filter(d => d && (d.label || d.value));
  box.append(h("div", { class: "cdetail" }, h("div", null, main, thumbs), h("div", null, h("p", { class: "kick" }, [cat && cat.name, it.year].filter(Boolean).join(" · ").toUpperCase()), h("h1", { class: "pt", "data-te": "coll.title" }, it.name), it.brand && h("p", { class: "lead" }, it.brand), h("div", { class: "jb" }, paras(it.description)),
    det.length ? h("div", { class: "dl" }, det.map(d => h("div", null, h("small", null, d.label || ""), h("b", null, d.value || "")))) : null)));
};

/* =====================================================================
   MY FAVOURITES — a small museum; every hall is dressed for what it holds
   ===================================================================== */
const KIND = { music: "Record room", books: "Library", movies: "Cinema", food: "Dining hall", games: "Arcade", generic: "Gallery" };
const spUrl = u => { const m = String(u || "").match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]+)/); return m ? "https://open.spotify.com/embed/" + m[1] + "/" + m[2] + "?utm_source=generator" : ""; };
const starsEl = r => r == null ? null : h("span", { class: "stars", "aria-label": r + " out of 5", style: "--p:" + (r / 5 * 100) + "%" }, "★★★★★");
const spFrame = emb => h("iframe", { src: emb, title: "Spotify player", height: "152", loading: "lazy", allow: "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture", style: "width:100%;border:0;border-radius:12px" });
function favModal(it, kind) {
  const m = h("div", { class: "modal dim", role: "dialog", "aria-label": it.title }), emb = kind === "music" ? spUrl(it.link_url) : "";
  m.append(h("div", { class: "fbox" }, h("button", { class: "x", "aria-label": "Close", onclick: () => m.remove() }, "✕"), pic(it.image_url, it.title) || h("div"),
    h("div", { class: "fi2" }, h("p", { class: "kick" }, [it.year, KIND[kind]].filter(Boolean).join(" · ").toUpperCase()), h("h2", null, it.title), it.subtitle && h("p", { class: "ci" }, it.subtitle), starsEl(it.rating), it.notes && h("p", { style: "margin-top:10px" }, it.notes),
      emb ? h("div", { style: "margin-top:12px" }, spFrame(emb)) : null, safe(it.link_url) ? h("a", { class: "btn dk", style: "margin-top:12px", href: it.link_url, target: "_blank", rel: "noopener" }, kind === "music" ? "Open in Spotify" : "Open link ↗") : null)));
  m.onclick = e => { if (e.target === m) m.remove(); }; document.body.append(m); applyTE(m);
}
function favItem(it, kind, ctx) {
  const cover = () => pic(it.image_url, it.title) || h("div", { class: "ph0" }), click = () => favModal(it, kind);
  const meta = h("span", { class: "fmeta" }, h("b", { "data-te": "fav.title" }, it.title), it.subtitle && h("small", null, it.subtitle), starsEl(it.rating));
  if (kind === "music") { const btn = h("button", { class: "fi disc rv", "aria-label": "Play " + it.title, onclick: () => ctx.play(btn, it) }, h("span", { class: "sleeve" }, cover()), h("span", { class: "vinyl" }, h("span", { class: "label" }, pic(it.image_url, "")), h("i")), meta); return btn; }
  if (kind === "books") return h("button", { class: "fi book rv", onclick: click }, h("span", { class: "book3d" }, h("span", { class: "cv" }, cover())), meta);
  if (kind === "movies") return h("button", { class: "fi movie rv", onclick: click }, h("span", { class: "poster" }, cover()), meta);
  if (kind === "food") return h("button", { class: "fi food rv", onclick: click }, h("span", { class: "plate2" }, cover()), meta);
  if (kind === "games") return h("button", { class: "fi game rv", onclick: click }, h("span", { class: "cart" }, cover()), meta);
  return h("button", { class: "fi rv", onclick: click }, h("span", { class: "gframe" }, cover()), meta);
}
function hall(c, list) {
  const kind = KIND[c.kind] ? c.kind : "generic", ctx = {}, player = kind === "music" ? h("div", { class: "player" }) : null;
  if (player) { let active = null; ctx.play = (btn, it) => {
    if (active === btn) { btn.classList.remove("on"); active = null; player.replaceChildren(); return; }
    if (active) active.classList.remove("on"); btn.classList.add("on"); active = btn; SFX.tick(); const emb = spUrl(it.link_url);
    if (emb) player.replaceChildren(h("small", null, "Now playing · " + it.title), spFrame(emb)); else if (safe(it.link_url)) window.open(it.link_url, "_blank", "noopener"); else { btn.classList.remove("on"); active = null; favModal(it, "music"); }
  }; }
  return h("section", { class: "hall hall-" + kind, id: "hall-" + c.slug }, h("div", { class: "hallhead" }, h("div", { class: "hplate" }, h("b", null, c.name), h("small", null, KIND[kind])), c.description && h("p", { style: "max-width:42ch;opacity:.8" }, c.description)),
    h("div", { class: "hallgrid" }, list.map(i => favItem(i, kind, ctx))), player);
}
PREVIEW.favourites = async b => {
  const [cats, items] = await Promise.all([q(sb.from("favourite_categories").select("*").order("sort_order")), q(sb.from("favourite_items").select("*").order("sort_order"))]);
  const halls = cats.filter(c => items.some(i => i.category_id === c.id)).slice(0, 4);
  b.replaceChildren(halls.length ? h("div", { class: "fpv" }, halls.map(c => h("a", { class: "fpc rv", href: "#/favourites" }, h("small", null, KIND[c.kind] || "Gallery"), h("b", null, c.name), h("div", null, items.filter(i => i.category_id === c.id).slice(0, 4).map(i => pic(i.image_url, i.title) || h("span", { class: "ph0", style: "width:48px;height:48px;display:block" })))))) : empty("The museum is being hung."));
};
PAGES.favourites = async box => {
  hasHead("favourites", box);
  const [cats, items] = await Promise.all([q(sb.from("favourite_categories").select("*").order("sort_order")), q(sb.from("favourite_items").select("*").order("sort_order"))]);
  const halls = cats.filter(c => items.some(i => i.category_id === c.id));
  if (!halls.length) { box.append(empty("The museum is being hung. Check back soon.")); return; }
  box.append(h("nav", { class: "favnav", "aria-label": "Halls" }, halls.map(c => h("a", { href: "#/favourites", onclick: e => { e.preventDefault(); const t = $("#hall-" + c.slug); if (t) t.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); } }, c.name))),
    h("div", { class: "halls" }, halls.map(c => hall(c, items.filter(i => i.category_id === c.id)))));
};

/* =====================================================================
   TIMELINE — a column per year, photos drift past, every photo has its own note.
   Years alternate direction: 1st top→bottom, 2nd bottom→top, and so on. Speed comes from the panel.
   ===================================================================== */
PREVIEW.timeline = async b => {
  const rows = await q(sb.from("timeline_entries").select("*").order("year").order("sort_order"));
  b.replaceChildren(rows.length ? h("div", { class: "fpv" }, rows.slice(-3).map(r => h("figure", { class: "pol rv", style: "width:200px;margin:0 20px 20px 0" }, h("span", { class: "tape" }), pic(r.image_url, r.title || "") || h("div", { class: "ph0" }), h("figcaption", null, h("b", null, String(r.year)), r.note && h("span", { class: "pnote" }, r.note))))) : empty("The timeline is being written."));
};
PAGES.timeline = async box => {
  hasHead("timeline", box);
  const rows = await q(sb.from("timeline_entries").select("*").order("year").order("sort_order"));
  if (!rows.length) { box.append(empty("The timeline is empty for now.")); return; }
  const years = [...new Set(rows.map(r => r.year))].sort((a, b) => a - b), spp = Math.max(2, +(S.timeline && S.timeline.seconds_per_photo) || 6);
  let active = 0; const stage = h("div", { class: "tlw" }), track = h("div", { class: "ytrack" }), tabs = h("div", { class: "ytabs", role: "tablist" }), bar = h("i"), cols = [];
  const card = r => h("figure", { class: "pol" }, h("span", { class: "tape" }), pic(r.image_url, r.title || String(r.year)) || h("div", { class: "ph0" }), h("figcaption", null, r.title && h("b", null, r.title), r.note && h("span", { class: "pnote", "data-te": "tl.note" }, r.note)));
  years.forEach((y, idx) => {
    const items = rows.filter(r => r.year === y), reps = Math.max(1, Math.ceil(6 / items.length)), seq = []; for (let i = 0; i < reps; i++) seq.push(...items);
    const loop = h("div", { class: "loop " + (idx % 2 === 0 ? "down" : "up"), style: "--dur:" + (seq.length * spp) + "s" }, seq.map(card), seq.map(card));
    const col = h("section", { class: "ycol", "aria-label": String(y) }, h("h2", { class: "yy" }, String(y)), h("div", { class: "yview" }, loop)); cols.push(col); track.append(col);
  });
  const place = () => { const c = cols[active]; if (!c || !stage.clientWidth) return; track.style.transform = "translateX(" + (stage.clientWidth / 2 - ((c.offsetLeft || 0) + (c.offsetWidth || 0) / 2)) + "px)"; };
  const set = i => { active = Math.max(0, Math.min(years.length - 1, i)); cols.forEach((c, k) => c.classList.toggle("on", k === active)); $$("button", tabs).forEach((t, k) => { t.classList.toggle("on", k === active); t.setAttribute("aria-selected", String(k === active)); }); bar.style.width = ((active + 1) / years.length * 100) + "%"; place(); };
  years.forEach((y, i) => tabs.append(h("button", { role: "tab", onclick: () => { SFX.tick(); set(i); } }, String(y))));
  const prev = h("button", { class: "pill", onclick: () => { SFX.tick(); set(active - 1); } }, "← Previous"), next = h("button", { class: "pill", onclick: () => { SFX.tick(); set(active + 1); } }, "Next →");
  stage.append(tabs, h("div", { class: "ybar" }, bar), track, h("div", { class: "tlctl" }, prev, next)); box.append(stage);
  set(0); requestAnimationFrame(place); setTimeout(place, 300);
  const onR = () => { if (document.body.contains(stage)) place(); else removeEventListener("resize", onR); }; addEventListener("resize", onR);
};

window.SITE2 = true;
