"use strict";
const CFG = window.CFG, sb = supabase.createClient(CFG.url, CFG.key);
const $ = s => document.querySelector(s), root = $("#root");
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
const toast = (m, bad) => { const t = h("div", { class: "toast" + (bad ? " bad" : ""), role: "status" }, m); document.body.append(t); setTimeout(() => t.remove(), bad ? 5000 : 2600); };
const slug = s => String(s || "").toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").slice(0, 70) || "item-" + Date.now();
const safe = u => /^https?:\/\//i.test(u || "") ? u : "";
const ok = async (p, msg) => { const { error, data } = await p; if (error) { toast(error.message || "Something went wrong", true); return null; } if (msg) toast(msg); return data ?? true; };
const J = a => Array.isArray(a) ? a : [];

/* ---------- auth ---------- */
async function boot() {
  const { data: { session } } = await sb.auth.getSession(); if (!session) return loginView();
  const { data, error } = await sb.rpc("am_i_admin"); if (error || !data) return denied(session); app();
}
function loginView() {
  const n = h("div", { style: "color:var(--mut);min-height:1.4em", role: "status" });
  const f = h("form", { class: "login", onsubmit: async e => { e.preventDefault(); const d = Object.fromEntries(new FormData(f)); n.textContent = "Signing in…"; const { error } = await sb.auth.signInWithPassword(d); if (error) { n.textContent = error.message; return; } boot(); } },
    h("h1", null, "Owner sign in"), h("label", null, "Email", h("input", { name: "email", type: "email", required: true, autocomplete: "username" })), h("label", null, "Password", h("input", { name: "password", type: "password", required: true, autocomplete: "current-password", minlength: 8 })),
    h("button", { class: "btn" }, "Sign in"),
    h("button", { type: "button", class: "btn g", onclick: async () => { const d = Object.fromEntries(new FormData(f)); if (!d.email || !d.password || d.password.length < 8) { n.textContent = "Enter the owner email and a password of 8+ characters, then press this again."; return; } const { error } = await sb.auth.signUp(d); n.textContent = error ? error.message : "Check your inbox and confirm your email, then sign in."; } }, "Create owner account"), n);
  root.replaceChildren(f);
}
function denied(s) { root.replaceChildren(h("div", { class: "login" }, h("h1", null, "No access"), h("p", { style: "color:var(--mut)" }, "Signed in as " + s.user.email + ". This account is not the site owner."), h("button", { class: "btn", onclick: async () => { await sb.auth.signOut(); boot(); } }, "Sign out"))); }

/* ---------- uploads ---------- */
const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/svg+xml": "svg", "application/pdf": "pdf" };
async function upload(file) {
  if (!file) return null; if (file.size > 10485760) { toast("File is over 10 MB", true); return null; }
  const ext = EXT[file.type] || (file.name && file.name.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g, "")) || "bin";
  const path = "uploads/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "." + ext;
  const { error } = await sb.storage.from("media").upload(path, file, { contentType: file.type || undefined, cacheControl: "31536000" });
  if (error) { toast(error.message, true); return null; }
  return sb.storage.from("media").getPublicUrl(path).data.publicUrl;
}
function imageField(input, onChange) {
  const fi = h("input", { type: "file", accept: "image/*", style: "display:none" });
  const prev = h("img", { class: "prv", alt: "", style: safe(input.value) ? "" : "display:none" }); if (safe(input.value)) prev.src = input.value;
  const sync = () => { if (safe(input.value)) { prev.src = input.value; prev.style.display = ""; } else prev.style.display = "none"; if (onChange) onChange(); };
  input.addEventListener("input", sync);
  fi.onchange = async () => { const u = await upload(fi.files[0]); if (u) { input.value = u; sync(); toast("Uploaded"); } };
  return h("div", { style: "display:grid;gap:6px" }, input, h("div", { style: "display:flex;gap:8px;flex-wrap:wrap" }, h("button", { type: "button", class: "btn g", onclick: () => fi.click() }, "Upload image"), h("button", { type: "button", class: "btn g", onclick: () => { input.value = ""; sync(); } }, "Clear")), prev, fi);
}
async function shrink(file, maxW, type, quality) {
  const bmp = await createImageBitmap(file), sc = Math.min(1, maxW / bmp.width), c = document.createElement("canvas");
  c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc); c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, type, quality));
}

/* ---------- section switch (public / private) ---------- */
function secToggle(key, after) {
  const b = h("button", { class: "btn g" }, "…");
  const paint = v => { b.className = "btn " + (v ? "on" : "off"); b.textContent = v ? "● Public — click to make Private" : "○ Private (hidden from the site) — click to make Public"; b.dataset.v = v ? "1" : "0"; };
  sb.from("sections").select("visible").eq("key", key).maybeSingle().then(({ data }) => paint(!data || data.visible));
  b.onclick = async () => { const v = b.dataset.v !== "1"; if (await ok(sb.from("sections").update({ visible: v, updated_at: new Date().toISOString() }).eq("key", key), v ? "Section is now public" : "Section is now private and hidden")) { paint(v); if (after) after(v); } };
  return b;
}
const SEC_OF = { travel_places: "travel", achievements: "achievements", memories: "memories", journal_posts: "journal", companies: "companies", time_capsules: "capsule", hidden_items: "hidden" };

/* ---------- generic CRUD ---------- */
const STATUS = ["idea", "building", "active", "paused", "exited"];
const T = {
  travel_places: { label: "Travel", sort: true, f: [
    { k: "place", l: "Place name (shown on the thumbnail, e.g. Dhaka)", t: "text" }, { k: "title", l: "Trip title", t: "text", req: 1 }, { k: "slug", l: "URL slug (auto if empty)", t: "text" },
    { k: "visited_on", l: "Date", t: "date" }, { k: "description", l: "Short description (thumbnail and top of the trip page)", t: "textarea" }, { k: "cover_url", l: "Thumbnail picture", t: "image" },
    { k: "photos", l: "Photos with descriptions", t: "photos" }, { k: "published", l: "Published", t: "bool" }], title: r => r.title, sub: r => [r.place, r.visited_on].filter(Boolean).join(" · "), thumb: r => r.cover_url, slugFrom: r => r.title || r.place },
  achievements: { label: "Achievements", sort: true, f: [
    { k: "title", l: "Title", t: "text", req: 1 }, { k: "issuer", l: "Awarded by", t: "text" }, { k: "category", l: "Category (Award, Certificate, Milestone…)", t: "text" }, { k: "achieved_on", l: "Date", t: "date" },
    { k: "description", l: "Description", t: "textarea" }, { k: "image_url", l: "Certificate / photo", t: "image" }, { k: "published", l: "Published", t: "bool" }], title: r => r.title, sub: r => [r.category, r.achieved_on].filter(Boolean).join(" · "), thumb: r => r.image_url },
  memories: { label: "Memories", sort: true, f: [
    { k: "title", l: "Title", t: "text", req: 1 }, { k: "memory_date", l: "Date", t: "date" }, { k: "description", l: "Note text", t: "textarea" }, { k: "image_url", l: "Photo", t: "image" }, { k: "published", l: "Published", t: "bool" }], title: r => r.title, sub: r => r.memory_date, thumb: r => r.image_url },
  journal_posts: { label: "Journal", order: ["published_at", false], f: [
    { k: "title", l: "Title", t: "text", req: 1 }, { k: "slug", l: "URL slug (auto if empty)", t: "text" }, { k: "excerpt", l: "Short excerpt", t: "textarea" }, { k: "body", l: "Entry (blank line = new paragraph)", t: "textarea", big: 1 },
    { k: "cover_url", l: "Photo", t: "image" }, { k: "published_at", l: "Date written", t: "datetime" }, { k: "published", l: "Published", t: "bool" }], title: r => r.title, sub: r => (r.published ? "Published" : "Draft") + " · " + (r.published_at || "").slice(0, 10), thumb: r => r.cover_url, slugFrom: r => r.title },
  companies: { label: "Companies", sort: true, f: [
    { k: "name", l: "Company name", t: "text", req: 1 }, { k: "slug", l: "URL slug (auto if empty)", t: "text" }, { k: "tagline", l: "Tagline (one line)", t: "text" },
    { k: "status", l: "Status", t: "select", opts: STATUS }, { k: "priority", l: "Priority (higher shows first)", t: "number" }, { k: "accent_color", l: "Brand colour of its page", t: "color" },
    { k: "founded_year", l: "Founded (year)", t: "number" }, { k: "location", l: "Location", t: "text" }, { k: "logo_url", l: "Logo", t: "image" }, { k: "cover_url", l: "Cover image (top of its page)", t: "image" },
    { k: "description", l: "Short description (overview heading text)", t: "textarea" }, { k: "profile", l: "Detailed profile (blank line = new paragraph)", t: "textarea", big: 1 }, { k: "website_url", l: "Website link (https://…)", t: "text" },
    { k: "stats", l: "Key numbers — one per line: Label | Value", t: "lines", cols: ["label", "value"], hint: "Example: Customers | 2,000+" },
    { k: "services", l: "What it does — one per line: Title | Description", t: "lines", cols: ["title", "text"] },
    { k: "milestones", l: "Journey — one per line: Year | Title | Description", t: "lines", cols: ["year", "title", "text"] },
    { k: "team", l: "Team — one per line: Name | Role | Photo URL", t: "lines", cols: ["name", "role", "photo"] },
    { k: "gallery", l: "Gallery — one image URL per line", t: "lines", cols: ["url"], upload: 1 },
    { k: "links", l: "Other links — one per line: Label | URL", t: "lines", cols: ["label", "url"] }, { k: "published", l: "Published", t: "bool" }],
    title: r => r.name, sub: r => r.status + " · priority " + r.priority, thumb: r => r.logo_url, slugFrom: r => r.name },
  time_capsules: { label: "Time Capsules", order: ["opens_at", true], capsule: 1, f: [
    { k: "title", l: "Title", t: "text", req: 1 }, { k: "opens_at", l: "Opens at (your local time)", t: "datetime", req: 1 },
    { k: "message", l: "Message (hidden until it opens)", t: "textarea", virt: 1, big: 1 }, { k: "attachments", l: "Attachments — one URL per line", t: "lines", cols: ["url"], upload: 1, virt: 1 }, { k: "published", l: "Published", t: "bool" }],
    title: r => r.title, sub: r => "Opens " + new Date(r.opens_at).toLocaleString() },
  hidden_items: { label: "Hidden Room", sort: true, f: [{ k: "title", l: "Title", t: "text", req: 1 }, { k: "body", l: "Content", t: "textarea", big: 1 }, { k: "image_url", l: "Image", t: "image" }], title: r => r.title, sub: () => "", thumb: r => r.image_url }
};
const dt = v => { if (!v) return ""; const d = new Date(v); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
const fmtLines = (arr, cols) => J(arr).map(o => cols.map(c => (o && o[c]) || "").join(" | ")).join("\n");
const parseLines = (txt, cols) => String(txt || "").split("\n").map(s => s.trim()).filter(Boolean).map(s => { const p = s.split("|").map(x => x.trim()); const o = {}; cols.forEach((c, i) => { o[c] = p[i] || ""; }); return o; });

function photosField(initial) {
  let rows = initial.map(p => ({ image_url: p.image_url, caption: p.caption || "" }));
  const box = h("div", { style: "display:grid;gap:10px" }), fi = h("input", { type: "file", accept: "image/*", multiple: true, style: "display:none" });
  const draw = () => {
    box.replaceChildren(...rows.map((r, i) => h("div", { class: "ph" }, h("img", { src: safe(r.image_url), alt: "" }),
      h("div", { style: "display:grid;gap:6px" }, h("span", { class: "lay" }, "Photo " + (i + 1) + " — " + (i % 2 === 0 ? "picture on the RIGHT, text on the LEFT" : "picture on the LEFT, text on the RIGHT")),
        h("textarea", { style: "min-height:64px", placeholder: "Description for this photo", oninput: e => { r.caption = e.target.value; } }, r.caption)),
      h("div", { style: "display:grid;gap:6px" }, h("button", { type: "button", class: "btn g", disabled: i === 0, onclick: () => { [rows[i - 1], rows[i]] = [rows[i], rows[i - 1]]; draw(); } }, "↑"), h("button", { type: "button", class: "btn g", disabled: i === rows.length - 1, onclick: () => { [rows[i + 1], rows[i]] = [rows[i], rows[i + 1]]; draw(); } }, "↓"), h("button", { type: "button", class: "btn d", onclick: () => { rows.splice(i, 1); draw(); } }, "✕"))))); 
    if (!rows.length) box.append(h("p", { class: "hint" }, "No photos yet. Add photos below."));
  };
  fi.onchange = async () => { for (const f of fi.files) { const u = await upload(f); if (u) rows.push({ image_url: u, caption: "" }); draw(); } fi.value = ""; };
  draw();
  const el = h("div", null, box, h("div", { style: "margin-top:10px" }, h("button", { type: "button", class: "btn g", onclick: () => fi.click() }, "+ Add photos (you can pick many)")), fi);
  return { el, get: () => rows.filter(r => safe(r.image_url)) };
}

async function editor(table, row) {
  const cfg = T[table], isNew = !row; row = row || {};
  let photoRows = []; if (cfg.f.some(f => f.t === "photos") && !isNew) photoRows = (await sb.from("travel_photos").select("*").eq("place_id", row.id).order("sort_order")).data || [];
  if (cfg.capsule && !isNew) { const { data } = await sb.from("time_capsule_contents").select("*").eq("capsule_id", row.id).maybeSingle(); row = { ...row, message: (data && data.message) || "", attachments: (data && data.attachments) || [] }; }
  const parts = cfg.f.map(f => {
    const v = row[f.k]; let el, get, node;
    if (f.t === "bool") { el = h("input", { type: "checkbox" }); el.checked = isNew ? true : !!v; get = () => el.checked; node = h("label", { class: "chk" }, el, f.l); }
    else if (f.t === "photos") { const p = photosField(photoRows); get = p.get; node = h("label", null, f.l, p.el); }
    else if (f.t === "lines") {
      el = h("textarea", { placeholder: f.hint || "" }); el.value = fmtLines(v, f.cols); get = () => parseLines(el.value, f.cols);
      const extra = []; if (f.upload) { const fi = h("input", { type: "file", accept: "image/*,application/pdf", multiple: true, style: "display:none" }); fi.onchange = async () => { for (const file of fi.files) { const u = await upload(file); if (u) el.value = (el.value.trim() ? el.value.trim() + "\n" : "") + u; } fi.value = ""; }; extra.push(h("button", { type: "button", class: "btn g", onclick: () => fi.click() }, "Upload files"), fi); }
      node = h("label", null, f.l, el, ...extra, f.hint && h("span", { class: "hint" }, f.hint));
    } else {
      if (f.t === "textarea") { el = h("textarea", f.big ? { style: "min-height:220px" } : {}); el.value = v == null ? "" : v; }
      else if (f.t === "select") { el = h("select", null, ...f.opts.map(o => h("option", { value: o }, o))); el.value = v || f.opts[0]; }
      else if (f.t === "color") { el = h("input", { type: "color" }); el.value = v || "#1e2429"; }
      else { el = h("input", { type: f.t === "datetime" ? "datetime-local" : f.t === "image" ? "text" : f.t, step: f.t === "number" ? "any" : null, placeholder: f.t === "image" ? "https://… or upload" : null }); el.value = v == null ? (f.k === "priority" ? 0 : "") : f.t === "datetime" ? dt(v) : v; if (isNew && f.k === "published_at") el.value = dt(new Date()); }
      if (f.req) el.required = true;
      get = () => { let x = el.value.trim(); if (f.t === "color" || f.t === "select") return x; if (x === "") return null; if (f.t === "number") return Number(x); if (f.t === "datetime") return new Date(x).toISOString(); return x; };
      node = h("label", null, f.l + (f.req ? " *" : ""), f.t === "image" ? imageField(el) : el);
    }
    return { f, get, node };
  });
  const m = h("div", { class: "modal" });
  const form = h("form", { class: "sheet", onsubmit: async e => {
    e.preventDefault(); btn.disabled = true;
    const p = {}, virt = {}; let photos = null;
    parts.forEach(({ f, get }) => { const x = get(); if (f.t === "photos") photos = x; else (f.virt ? virt : p)[f.k] = x; });
    if (cfg.slugFrom) p.slug = p.slug ? slug(p.slug) : slug(cfg.slugFrom(p));
    if (table === "companies" && !/^#[0-9a-f]{6}$/i.test(p.accent_color || "")) p.accent_color = "#1e2429";
    let id = row.id, res;
    if (isNew) { res = await ok(sb.from(table).insert(p).select("id").single()); id = res && res.id; } else res = await ok(sb.from(table).update(p).eq("id", id));
    if (res && cfg.capsule) res = await ok(sb.from("time_capsule_contents").upsert({ capsule_id: id, message: virt.message, attachments: J(virt.attachments).filter(a => safe(a.url)) }));
    if (res && photos) {
      res = await ok(sb.from("travel_photos").delete().eq("place_id", id));
      if (res && photos.length) res = await ok(sb.from("travel_photos").insert(photos.map((x, i) => ({ place_id: id, image_url: x.image_url, caption: x.caption || null, sort_order: i }))));
    }
    btn.disabled = false; if (res) { toast("Saved"); m.remove(); list(table); }
  } }, h("h2", { style: "margin:0" }, (isNew ? "New " : "Edit ") + cfg.label.replace(/s$/, "")), parts.map(p => p.node));
  const btn = h("button", { class: "btn" }, "Save");
  form.append(h("div", { style: "display:flex;gap:10px" }, btn, h("button", { type: "button", class: "btn g", onclick: () => m.remove() }, "Cancel"))); m.append(form);
  m.onclick = ev => { if (ev.target === m) m.remove(); }; document.body.append(m); const first = form.querySelector("input,textarea"); if (first) first.focus();
}

async function list(table) {
  const cfg = T[table], box = h("div");
  main(h("div", { class: "top" }, h("h2", { style: "margin:0" }, cfg.label), h("div", { class: "acts" }, SEC_OF[table] ? secToggle(SEC_OF[table]) : null, h("button", { class: "btn", onclick: () => editor(table) }, "+ Add new"))), box);
  box.append("Loading…");
  let qy = sb.from(table).select("*"); qy = cfg.sort ? qy.order("sort_order").order("created_at", { ascending: false }) : qy.order(cfg.order[0], { ascending: cfg.order[1] });
  const { data, error } = await qy; if (error) { box.replaceChildren(h("div", { class: "item" }, error.message)); return; }
  box.replaceChildren(...(data.length ? data.map((r, i) => {
    const im = cfg.thumb && safe(cfg.thumb(r));
    return h("div", { class: "item" }, im ? h("img", { src: im, alt: "" }) : null, h("div", { class: "t" }, cfg.title(r), h("br"), h("small", null, cfg.sub ? cfg.sub(r) : "")),
      "published" in r ? h("button", { class: "btn " + (r.published ? "on" : "off"), title: "Show or hide this item", onclick: async () => { if (await ok(sb.from(table).update({ published: !r.published }).eq("id", r.id), r.published ? "Hidden" : "Published")) list(table); } }, r.published ? "Public" : "Private") : null,
      cfg.sort ? [h("button", { class: "btn g", "aria-label": "Move up", disabled: i === 0, onclick: () => move(table, data, i, -1) }, "↑"), h("button", { class: "btn g", "aria-label": "Move down", disabled: i === data.length - 1, onclick: () => move(table, data, i, 1) }, "↓")] : null,
      h("button", { class: "btn g", onclick: () => editor(table, r) }, "Edit"), h("button", { class: "btn d", onclick: async () => { if (!confirm("Delete “" + cfg.title(r) + "”?")) return; if (await ok(sb.from(table).delete().eq("id", r.id), "Deleted")) list(table); } }, "Delete"));
  }) : [h("p", { style: "color:var(--mut)" }, "Nothing here yet. Add the first one.")]));
}
async function move(table, rows, i, d) {
  const ids = rows.map(r => r.id); const [x] = ids.splice(i, 1); ids.splice(i + d, 0, x);
  const res = await Promise.all(ids.map((id, ix) => sb.from(table).update({ sort_order: ix }).eq("id", id))); if (res.some(r => r.error)) toast("Couldn’t reorder", true); list(table);
}

/* ---------- views ---------- */
async function dashboard() {
  const names = [["travel_places", "Trips"], ["achievements", "Achievements"], ["memories", "Memories"], ["journal_posts", "Journal entries"], ["companies", "Companies"], ["guestbook_entries", "Guest notes"], ["messages", "Messages"], ["visits", "Visits"]];
  const box = h("div", { class: "cards" }); main(h("h2", null, "Dashboard"), box);
  const cs = await Promise.all(names.map(([t]) => sb.from(t).select("*", { count: "exact", head: true })));
  names.forEach(([, l], i) => box.append(h("div", { class: "stat" }, h("b", null, cs[i].count ?? "–"), h("div", null, l))));
  const pend = await sb.from("guestbook_entries").select("*", { count: "exact", head: true }).eq("status", "pending"), unread = await sb.from("messages").select("*", { count: "exact", head: true }).eq("is_read", false);
  box.append(h("div", { class: "stat" }, h("b", null, pend.count ?? "–"), h("div", null, "Guest notes to approve")), h("div", { class: "stat" }, h("b", null, unread.count ?? "–"), h("div", null, "Unread messages")));
}

async function sections() {
  const { data, error } = await sb.from("sections").select("*").order("sort_order"); if (error) return main(h("h2", null, "Sections"), error.message);
  const rows = data.map(r => ({ ...r })), box = h("div");
  const draw = () => box.replaceChildren(...rows.map((r, i) => h("div", { class: "item", style: "flex-wrap:wrap" },
    h("b", { style: "width:26px;color:var(--mut)" }, String(i + 1)),
    h("div", { style: "flex:1;min-width:200px;display:grid;gap:6px" }, h("input", { value: r.label, "aria-label": "Section name", oninput: e => { r.label = e.target.value; } }), h("input", { value: r.blurb || "", placeholder: "Short description shown on the site", "aria-label": "Description", oninput: e => { r.blurb = e.target.value; } })),
    h("button", { class: "btn " + (r.visible ? "on" : "off"), onclick: () => { r.visible = !r.visible; draw(); } }, r.visible ? "● Public" : "○ Private"),
    h("button", { class: "btn g", disabled: i === 0, "aria-label": "Move up", onclick: () => { [rows[i - 1], rows[i]] = [rows[i], rows[i - 1]]; draw(); } }, "↑"), h("button", { class: "btn g", disabled: i === rows.length - 1, "aria-label": "Move down", onclick: () => { [rows[i + 1], rows[i]] = [rows[i], rows[i + 1]]; draw(); } }, "↓"))));
  draw();
  main(h("h2", null, "Sections"), h("p", { class: "hint", style: "margin-bottom:14px" }, "Choose which sections appear and in what order. A private section disappears from the website (menu, home page and its own page) and its data is hidden by the database too."), box,
    h("button", { class: "btn", style: "margin-top:14px", onclick: async () => { const res = await Promise.all(rows.map((r, i) => sb.from("sections").update({ label: r.label, blurb: r.blurb || null, visible: r.visible, sort_order: i, updated_at: new Date().toISOString() }).eq("key", r.key))); if (res.some(x => x.error)) toast(res.find(x => x.error).error.message, true); else toast("Sections saved"); } }, "Save sections"));
}

async function hero() {
  const { data } = await sb.from("site_settings").select("value").eq("key", "hero").maybeSingle(); const v = (data && data.value) || {}, ins = {};
  const txt = (k, l) => { const i = h("input", { value: v[k] || "" }); ins[k] = i; return h("label", null, l, i); };
  const msg = h("p", { class: "hint", role: "status", style: "min-height:1.4em" });
  const tOn = h("input", { type: "checkbox" }); tOn.checked = !(v.timer && v.timer.on === false); const tTz = h("input", { value: (v.timer && v.timer.tz) || "Asia/Dhaka", list: "tzs" });
  const zones = ["Asia/Dhaka", "Asia/Kolkata", "Asia/Dubai", "Asia/Riyadh", "Asia/Karachi", "Asia/Singapore", "Asia/Tokyo", "Europe/London", "Europe/Paris", "Europe/Istanbul", "America/New_York", "America/Chicago", "America/Los_Angeles", "America/Sao_Paulo", "Australia/Sydney", "UTC"];
  const bg = h("input", { value: v.bg_url || "", placeholder: "https://…" }), fg = h("input", { value: v.fg_url || "", placeholder: "https://… (transparent PNG/WebP of you)" }); ins.bg_url = bg; ins.fg_url = fg;
  const dev = d => h("div", { class: "item", style: "display:grid;grid-template-columns:90px repeat(4,1fr);gap:10px" }, h("b", { style: "text-transform:capitalize" }, d), ...[["size", "Size (vw)"], ["y", "Vertical offset (vh)"], ["gap", "Gap (vw)"], ["travel", "Scroll travel (vw)"]].map(([k, l]) => { const i = h("input", { type: "number", step: "any", value: v[d] && v[d][k] != null ? v[d][k] : "" }); ins[d + "." + k] = i; return h("label", null, l, i); }));
  const aiIn = h("input", { type: "file", accept: "image/*", style: "display:none" }), fgIn = h("input", { type: "file", accept: "image/png,image/webp", style: "display:none" });
  aiIn.onchange = async () => {
    const file = aiIn.files[0]; if (!file) return;
    try {
      msg.textContent = "Resizing and uploading the photo…"; const small = await shrink(file, 2200, "image/jpeg", .9); const bgUrl = await upload(small); if (!bgUrl) throw new Error("upload failed");
      msg.textContent = "AI is finding you in the photo. The first run downloads the model and can take a minute or two…";
      const mod = await import("https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm");
      const cut = await mod.removeBackground(small, { output: { format: "image/png" } });
      msg.textContent = "Saving the cut-out…"; const webp = await new Promise(async r => { const b = await createImageBitmap(cut), c = document.createElement("canvas"); c.width = b.width; c.height = b.height; c.getContext("2d").drawImage(b, 0, 0); c.toBlob(r, "image/webp", .92); });
      const fgUrl = await upload(webp); if (!fgUrl) throw new Error("cut-out upload failed");
      bg.value = bgUrl; fg.value = fgUrl; bg.dispatchEvent(new Event("input")); fg.dispatchEvent(new Event("input")); msg.textContent = "Done. Press “Save hero” to publish it."; toast("Cut-out ready");
    } catch (e) { console.error(e); msg.textContent = "The AI cut-out did not work (" + (e.message || e) + "). Upload the background photo and a transparent cut-out (PNG/WebP) yourself using the two buttons below."; toast("AI cut-out failed", true); }
    aiIn.value = "";
  };
  fgIn.onchange = async () => { const u = await upload(fgIn.files[0]); if (u) { fg.value = u; fg.dispatchEvent(new Event("input")); toast("Cut-out uploaded"); } fgIn.value = ""; };
  const fr = h("iframe", { src: "index.html", title: "Preview" }), frame = h("div", { class: "frame", style: "width:min(100%,1100px)" }, fr);
  const save = async () => {
    const out = { left: ins.left.value, right: ins.right.value, kicker: ins.kicker.value, subtitle: ins.subtitle.value, bg_url: bg.value.trim(), fg_url: fg.value.trim(), timer: { on: tOn.checked, tz: tTz.value.trim() || "Asia/Dhaka" } };
    for (const d of ["desktop", "tablet", "mobile"]) { out[d] = {}; ["size", "y", "gap", "travel"].forEach(k => { const x = ins[d + "." + k].value; out[d][k] = x === "" ? 0 : Number(x); }); }
    if (await ok(sb.from("site_settings").upsert({ key: "hero", value: out, updated_at: new Date().toISOString() }), "Hero saved")) fr.src = fr.src;
  };
  main(h("h2", null, "Hero"), h("div", { class: "row2" }, txt("left", "Left word"), txt("right", "Right word"), txt("kicker", "Supporting text"), txt("subtitle", "Subtitle")),
    h("h3", null, "Your photo — the name appears behind you"), h("p", { class: "hint" }, "Use one photo of you with a clear outline. The AI finds you, makes a cut-out, and the site puts AL MUBIN between the photo and the cut-out."),
    h("div", { class: "prev" }, h("button", { class: "btn", onclick: () => aiIn.click() }, "Upload photo + AI cut-out"), h("button", { class: "btn g", onclick: () => fgIn.click() }, "Upload my own cut-out (transparent PNG/WebP)")), aiIn, fgIn, msg,
    h("div", { class: "row2" }, h("label", null, "Background photo", imageField(bg)), h("label", null, "Cut-out of you (layer in front of the name)", imageField(fg))),
    h("h3", null, "Live clock (24-hour)"), h("div", { class: "row2" }, h("label", { class: "chk" }, tOn, "Show the clock in the hero"), h("label", null, "Time zone", tTz)), h("datalist", { id: "tzs" }, zones.map(z => h("option", { value: z }))), h("p", { class: "hint" }, "To move the clock, go to Text & fonts → Hero → “Live 24-hour clock” and set left/right and up/down."),
    h("h3", null, "Layout per device"), dev("desktop"), dev("tablet"), dev("mobile"),
    h("div", { class: "prev" }, h("button", { class: "btn", onclick: save }, "Save hero"), h("button", { class: "btn g", onclick: () => { fr.src = fr.src; } }, "Refresh preview"), ...[["Desktop", "min(100%,1100px)"], ["iPad", "820px"], ["Mobile", "390px"]].map(([l, w]) => h("button", { class: "btn g", onclick: () => { frame.style.width = w; } }, l))), frame);
}

async function branding() {
  const { data } = await sb.from("site_settings").select("value").eq("key", "brand").maybeSingle(); const v = (data && data.value) || {};
  const name = h("input", { value: v.name || "Al Mubin" }), logo = h("input", { value: v.logo_url || "", placeholder: "https://… or upload" }), hh = h("input", { type: "number", min: 16, max: 120, value: v.logo_h || 34 });
  const seal = h("input", { value: v.seal_url || "", placeholder: "https://… or upload" });
  main(h("h2", null, "Logo & name"), h("div", { style: "max-width:560px;display:grid;gap:14px" }, h("label", null, "Site name", name), h("label", null, "Logo (shows in the top bar and the footer; clicking it takes visitors to the top of the home page)", imageField(logo)), h("label", null, "Logo height in the top bar (px)", hh),
    h("label", null, "Time capsule seal logo (replaces the lock on the red wax seal; a round or square PNG with a transparent background works best)", imageField(seal)),
    h("button", { class: "btn", style: "justify-self:start", onclick: () => ok(sb.from("site_settings").upsert({ key: "brand", value: { name: name.value.trim() || "Al Mubin", logo_url: logo.value.trim(), logo_h: Number(hh.value) || 34, seal_url: seal.value.trim() }, updated_at: new Date().toISOString() }), "Saved") }, "Save")));
}

const FONT_LOADED = new Set();
function loadFont(n) { if (!n || FONT_LOADED.has(n)) return; FONT_LOADED.add(n); document.head.append(h("link", { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=" + encodeURIComponent(n).replace(/%20/g, "+") + "&display=swap" })); }
async function textStyles() {
  const { data } = await sb.from("site_settings").select("value").eq("key", "styles").maybeSingle(); const st = (data && data.value) || {}; let dv = "desktop";
  const tabs = h("div", { class: "tabs" }), body = h("div"), get = k => st[k] || (st[k] = {});
  const setN = (k, f, val) => { const s = get(k); s[f] = s[f] || {}; if (val === "" || isNaN(Number(val))) delete s[f][dv]; else s[f][dv] = Number(val); };
  const groups = [...new Set(CFG.textKeys.map(t => t.group))];
  const draw = () => {
    tabs.replaceChildren(...[["desktop", "Desktop"], ["tablet", "iPad"], ["mobile", "Mobile"]].map(([d, l]) => h("button", { class: d === dv ? "on" : "", onclick: () => { dv = d; draw(); } }, l)));
    body.replaceChildren(h("div", { class: "te-h" }, h("span", null, "Text"), h("span", null, "Font"), h("span", null, "Colour"), h("span", null, "Size px"), h("span", null, "Left/right px"), h("span", null, "Up/down px"), h("span")),
      ...groups.map((g, gi) => h("details", { open: gi === 0 }, h("summary", null, g), ...CFG.textKeys.filter(t => t.group === g).map(t => {
        const s = get(t.key); if (s.font) loadFont(s.font);
        const font = h("select", { "aria-label": "Font" }, h("option", { value: "" }, "Default"), ...CFG.fonts.map(f => h("option", { value: f }, f))); font.value = s.font || "";
        const sample = h("div", { class: "sample", style: s.font ? "font-family:'" + s.font + "'" : "" }, "Aa — The quick brown fox");
        font.onchange = () => { s.font = font.value || undefined; if (s.font) { loadFont(s.font); sample.style.fontFamily = "'" + s.font + "'"; } else sample.style.fontFamily = ""; };
        const col = h("input", { type: "color", "aria-label": "Colour", value: s.color || "#15191c", style: s.color ? "" : "opacity:.35" }); col.oninput = () => { s.color = col.value; col.style.opacity = 1; };
        const num = f => { const i = h("input", { type: "number", step: "1", "aria-label": f, value: s[f] && s[f][dv] != null ? s[f][dv] : "", placeholder: "auto" }); i.oninput = () => setN(t.key, f, i.value); return i; };
        return h("div", { class: "te" }, h("span", { class: "lab" }, t.label, h("br"), h("small", null, t.key)), font, col, num("size"), num("x"), num("y"), h("button", { class: "btn g", title: "Reset this text", onclick: () => { delete st[t.key]; draw(); } }, "↺"), sample);
      }))));
  };
  const routes = [["#/", "Home"], ...CFG.sections.map(s => ["#/" + s.key, s.label])];
  const fr = h("iframe", { src: "index.html", title: "Preview" }), frame = h("div", { class: "frame", style: "width:min(100%,1100px)" }, fr);
  const pageSel = h("select", { style: "width:auto", onchange: () => { try { fr.contentWindow.location.hash = pageSel.value; } catch (e) { fr.src = "index.html" + pageSel.value; } } }, ...routes.map(([v, l]) => h("option", { value: v }, l)));
  const save = async () => {
    const out = {}; for (const [k, s] of Object.entries(st)) { const o = {}; if (s.font) o.font = s.font; if (s.color) o.color = s.color; for (const f of ["size", "x", "y"]) { const m = s[f] || {}, c = {}; for (const d of ["desktop", "tablet", "mobile"]) if (m[d] != null && !isNaN(m[d])) c[d] = m[d]; if (Object.keys(c).length) o[f] = c; } if (Object.keys(o).length) out[k] = o; }
    if (await ok(sb.from("site_settings").upsert({ key: "styles", value: out, updated_at: new Date().toISOString() }), "Text styles saved")) fr.contentWindow.location.reload();
  };
  draw();
  main(h("h2", null, "Text & fonts"), h("p", { class: "hint", style: "margin-bottom:12px" }, "Pick a device tab, then set size and position for each text on that device. Font and colour apply everywhere. Leave a box empty to keep the default. Left/right and up/down move the text by that many pixels (negative = left/up)."), tabs, body,
    h("div", { class: "prev" }, h("button", { class: "btn", onclick: save }, "Save all text styles"), h("button", { class: "btn g", onclick: () => fr.contentWindow.location.reload() }, "Refresh preview"), pageSel, ...[["Desktop", "min(100%,1100px)"], ["iPad", "820px"], ["Mobile", "390px"]].map(([l, w]) => h("button", { class: "btn g", onclick: () => { frame.style.width = w; } }, l))), frame);
}

async function profile() {
  const { data } = await sb.from("profile").select("*").eq("id", 1).maybeSingle(); const p = data || {}, ins = {};
  const f = (k, l, type = "text") => { const el = type === "textarea" ? h("textarea", { style: "min-height:180px" }) : h("input"); el.value = p[k] || ""; ins[k] = el; return h("label", null, l, type === "image" ? imageField(el) : el); };
  const facts = h("textarea", { placeholder: "Label: Value (one per line)" }); facts.value = J(p.facts).map(x => (x.label || "") + ": " + (x.value || "")).join("\n");
  main(h("div", { class: "top" }, h("h2", { style: "margin:0" }, "About"), secToggle("about")), h("div", { style: "display:grid;gap:12px;max-width:680px" }, f("name", "Name"), f("tagline", "Tagline"), f("headline", "Headline"), f("bio", "Biography", "textarea"), f("photo_url", "Photo", "image"), f("email", "Public contact email"), h("label", null, "Quick facts (Label: Value, one per line)", facts),
    h("button", { class: "btn", style: "justify-self:start", onclick: async () => { const out = { id: 1, updated_at: new Date().toISOString(), facts: facts.value.split("\n").map(s => s.trim()).filter(Boolean).map(s => { const i = s.indexOf(":"); return i < 0 ? { label: "", value: s } : { label: s.slice(0, i).trim(), value: s.slice(i + 1).trim() }; }) }; for (const k of ["name", "tagline", "headline", "bio", "photo_url", "email"]) out[k] = ins[k].value.trim() || null; if (!out.name) out.name = "Al Mubin"; await ok(sb.from("profile").upsert(out), "Saved"); } }, "Save")));
}

async function guestbook() {
  const box = h("div"); const gt = h("input", { placeholder: "GUEST BOOK" }), gs = h("input", { placeholder: "AL MUBIN" });
  sb.from("site_settings").select("value").eq("key", "guest").maybeSingle().then(({ data }) => { const g = (data && data.value) || {}; gt.value = g.cover_title || ""; gs.value = g.cover_sub || ""; });
  main(h("div", { class: "top" }, h("h2", { style: "margin:0" }, "Guest Book"), secToggle("guestbook")),
    h("div", { class: "item", style: "display:grid;grid-template-columns:1fr 1fr auto;gap:10px;align-items:end" }, h("label", null, "Cover title", gt), h("label", null, "Cover small text", gs), h("button", { class: "btn", onclick: () => ok(sb.from("site_settings").upsert({ key: "guest", value: { cover_title: gt.value.trim(), cover_sub: gs.value.trim() }, updated_at: new Date().toISOString() }), "Cover saved") }, "Save cover")), box);
  const { data, error } = await sb.from("guestbook_entries").select("*").order("created_at", { ascending: false }); if (error) return box.append(error.message);
  const set = async (id, status) => { if (await ok(sb.from("guestbook_entries").update({ status }).eq("id", id))) guestbook(); };
  box.replaceChildren(...(data.length ? data.map(r => h("div", { class: "item" }, h("div", { class: "t", style: "white-space:normal" }, h("b", null, r.name), r.location ? " · " + r.location : "", h("br"), r.message, h("br"), h("small", null, new Date(r.created_at).toLocaleString())), h("span", { class: "badge" }, r.status),
    r.status !== "approved" && h("button", { class: "btn", onclick: () => set(r.id, "approved") }, "Approve"), r.status !== "hidden" && h("button", { class: "btn g", onclick: () => set(r.id, "hidden") }, "Hide"), h("button", { class: "btn d", onclick: async () => { if (confirm("Delete this note?") && await ok(sb.from("guestbook_entries").delete().eq("id", r.id))) guestbook(); } }, "Delete"))) : [h("p", { style: "color:var(--mut)" }, "No guest notes yet.")]));
}
async function messages() {
  const box = h("div"); main(h("div", { class: "top" }, h("h2", { style: "margin:0" }, "Messages"), secToggle("contact")), box);
  const { data, error } = await sb.from("messages").select("*").order("created_at", { ascending: false }); if (error) return box.append(error.message);
  box.replaceChildren(...(data.length ? data.map(r => h("div", { class: "item" }, h("div", { class: "t", style: "white-space:normal" }, h("b", null, r.name), " ", h("a", { href: "mailto:" + r.email, style: "color:var(--mut)" }, r.email), h("br"), r.message, h("br"), h("small", null, new Date(r.created_at).toLocaleString())), r.topic && h("span", { class: "badge" }, r.topic), !r.is_read && h("span", { class: "badge" }, "new"),
    h("button", { class: "btn g", onclick: async () => { if (await ok(sb.from("messages").update({ is_read: !r.is_read }).eq("id", r.id))) messages(); } }, r.is_read ? "Mark unread" : "Mark read"), h("button", { class: "btn d", onclick: async () => { if (confirm("Delete this message?") && await ok(sb.from("messages").delete().eq("id", r.id))) messages(); } }, "Delete"))) : [h("p", { style: "color:var(--mut)" }, "No messages yet.")]));
}
async function visits() {
  const box = h("div"); main(h("h2", null, "Visits"), box);
  const { data, error } = await sb.from("visits").select("*").order("created_at", { ascending: false }).limit(200); if (error) return box.append(error.message);
  box.replaceChildren(h("div", { style: "overflow:auto" }, h("table", null, h("thead", null, h("tr", null, ...["When", "Page", "Referrer", "Language", "Screen", "Browser (user agent)"].map(x => h("th", null, x)))), h("tbody", null, ...data.map(r => h("tr", null, h("td", null, new Date(r.created_at).toLocaleString()), h("td", null, r.path || ""), h("td", null, r.referrer || "Direct"), h("td", null, r.language || ""), h("td", null, r.screen || ""), h("td", { style: "max-width:340px;word-break:break-all;color:var(--mut)" }, r.user_agent || "")))))));
}
async function hiddenPw() {
  const pw = h("input", { type: "password", minlength: 8, autocomplete: "new-password" });
  main(h("div", { class: "top" }, h("h2", { style: "margin:0" }, "Hidden Room password"), secToggle("hidden")), h("div", { style: "max-width:420px;display:grid;gap:12px" }, h("p", { style: "color:var(--mut)" }, "The password is stored as a hash in the database and checked on the server, so it is never in the page code. Add the room’s content from “Hidden Room items”."), h("label", null, "New password (8+ characters)", pw),
    h("button", { class: "btn", style: "justify-self:start", onclick: async () => { if (pw.value.length < 8) return toast("Use at least 8 characters", true); if (await ok(sb.rpc("set_hidden_room_password", { pw: pw.value }), "Password updated")) pw.value = ""; } }, "Set password")));
}
async function media() {
  const box = h("div", { class: "media" }), fi = h("input", { type: "file", accept: "image/*,application/pdf", multiple: true, style: "display:none" });
  fi.onchange = async () => { for (const f of fi.files) await upload(f); media(); };
  main(h("div", { class: "top" }, h("h2", { style: "margin:0" }, "Media"), h("button", { class: "btn", onclick: () => fi.click() }, "Upload files")), fi, box);
  const { data, error } = await sb.storage.from("media").list("uploads", { limit: 200, sortBy: { column: "created_at", order: "desc" } }); if (error) return box.append(error.message);
  box.replaceChildren(...data.filter(o => o.name !== ".emptyFolderPlaceholder").map(o => { const path = "uploads/" + o.name, url = sb.storage.from("media").getPublicUrl(path).data.publicUrl;
    return h("div", null, /\.pdf$/i.test(o.name) ? h("div", { style: "aspect-ratio:1;display:grid;place-items:center;color:var(--mut)" }, "PDF") : h("img", { src: url, alt: "", loading: "lazy" }), h("p", null, h("button", { class: "btn g", style: "padding:4px 8px", onclick: () => navigator.clipboard.writeText(url).then(() => toast("URL copied")) }, "Copy URL"), h("button", { class: "btn d", style: "padding:4px 8px", onclick: async () => { if (confirm("Delete this file? Pages using it will lose the image.") && await ok(sb.storage.from("media").remove([path]), "Deleted")) media(); } }, "Delete"))); }));
}
async function contactAdmin() {
  const { data } = await sb.from("site_settings").select("value").eq("key", "contact").maybeSingle(); const v = (data && data.value) || {};
  let links = J(v.links).map(l => ({ type: l.type || "website", label: l.label || "", url: l.url || "" })); const c = v.consult || {};
  const box = h("div"), on = h("input", { type: "checkbox" }); on.checked = c.on !== false;
  const ct = h("input", { value: c.title || "Book a Consultant" }), cx = h("input", { value: c.text || "" , placeholder: "Short line under the title" }), cb = h("input", { value: c.button || "" , placeholder: "Button text (optional)" });
  const draw = () => box.replaceChildren(...links.map((l, i) => h("div", { class: "item", style: "flex-wrap:wrap" },
    h("select", { style: "width:150px", "aria-label": "Platform", onchange: e => { l.type = e.target.value; } }, ...CFG.socials.map(([k, n]) => h("option", { value: k, selected: k === l.type }, n))),
    h("input", { style: "flex:1;min-width:140px", placeholder: "Label (optional)", value: l.label, oninput: e => { l.label = e.target.value; } }),
    h("input", { style: "flex:2;min-width:200px", placeholder: "Number, email or https:// link", value: l.url, oninput: e => { l.url = e.target.value; } }),
    h("button", { class: "btn g", disabled: i === 0, onclick: () => { [links[i - 1], links[i]] = [links[i], links[i - 1]]; draw(); } }, "↑"), h("button", { class: "btn g", disabled: i === links.length - 1, onclick: () => { [links[i + 1], links[i]] = [links[i], links[i + 1]]; draw(); } }, "↓"), h("button", { class: "btn d", onclick: () => { links.splice(i, 1); draw(); } }, "✕"))));
  draw();
  main(h("div", { class: "top" }, h("h2", { style: "margin:0" }, "Contact & socials"), secToggle("contact")),
    h("p", { class: "hint", style: "margin-bottom:12px" }, "Each entry shows its platform logo on the website. Clicking it opens the number, email or page directly. Phone: +8801…  ·  Email: name@site.com  ·  Others: the full https:// link."), box,
    h("div", { class: "prev" }, h("button", { class: "btn g", onclick: () => { links.push({ type: "facebook", label: "", url: "" }); draw(); } }, "+ Add contact option")),
    h("h3", null, "Book a Consultant"), h("div", { class: "item", style: "display:grid;gap:10px" }, h("label", { class: "chk" }, on, "Show the “Book a Consultant” option"), h("label", null, "Title", ct), h("label", null, "Text", cx), h("label", null, "Button text", cb)),
    h("button", { class: "btn", style: "margin-top:14px", onclick: () => ok(sb.from("site_settings").upsert({ key: "contact", value: { links: links.filter(l => l.url.trim()), consult: { on: on.checked, title: ct.value.trim(), text: cx.value.trim(), button: cb.value.trim() } }, updated_at: new Date().toISOString() }), "Contact options saved") }, "Save contact options"));
}

async function footerAdmin() {
  const { data } = await sb.from("site_settings").select("value").eq("key", "footer").maybeSingle(); const f = (data && data.value) || {};
  const heading = h("input", { value: f.heading || "", placeholder: "Welcome to the world of Al Mubin" }), brand = h("input", { value: f.brand || "", placeholder: "Leave empty to use your logo or name" }), legal = h("input", { value: f.legal || "", placeholder: "© 2026 Al Mubin" }), note = h("input", { value: f.note || f.text || "", placeholder: "Small extra line (optional)" });
  const dots = h("input", { type: "checkbox" }); dots.checked = f.show_dots !== false; const showBrand = h("input", { type: "checkbox" }); showBrand.checked = f.show_brand !== false;
  const cols = [0, 1, 2].map(i => { const t = h("textarea", { placeholder: "Label | #/travel   or   Label | https://example.com", style: "min-height:130px" }); t.value = fmtLines((J(f.cols)[i]) || [], ["label", "url"]); return t; });
  main(h("h2", null, "Footer"), h("p", { class: "hint", style: "margin-bottom:12px" }, "Leave the three link boxes empty to use the section list automatically. Links can be pages on this site (#/travel) or full web addresses, emails (mailto:) and phone numbers (tel:)."),
    h("div", { style: "max-width:720px;display:grid;gap:12px" }, h("label", null, "Big heading", heading), h("label", null, "Big name at the bottom", brand), h("label", null, "Small print", legal), h("label", null, "Extra line", note),
      h("label", { class: "chk" }, dots, "Show the animated dot strip"), h("label", { class: "chk" }, showBrand, "Show the big name / logo"),
      h("div", { class: "row3" }, ...cols.map((t, i) => h("label", null, "Link column " + (i + 1), t))),
      h("button", { class: "btn", style: "justify-self:start", onclick: () => { const cs = cols.map(t => parseLines(t.value, ["label", "url"]).filter(l => l.url)); ok(sb.from("site_settings").upsert({ key: "footer", value: { heading: heading.value.trim(), brand: brand.value.trim(), legal: legal.value.trim(), note: note.value.trim(), show_dots: dots.checked, show_brand: showBrand.checked, cols: cs.some(c => c.length) ? cs : [] }, updated_at: new Date().toISOString() }), "Footer saved"); } }, "Save footer")));
}

async function appearance() {
  const { data } = await sb.from("site_settings").select("value").eq("key", "ui").maybeSingle(); const u = (data && data.value) || {};
  const fr = h("iframe", { src: "index.html", title: "Preview" }), frame = h("div", { class: "frame", style: "width:min(100%,1100px)" }, fr);
  const sl = (k, l, d, max) => { const out = h("b", null, (u[k] ?? d) + "px"), r = h("input", { type: "range", min: 0, max, value: u[k] ?? d, "aria-label": l, oninput: () => { out.textContent = r.value + "px"; u[k] = Number(r.value); } }); return h("label", null, h("span", null, l + "  ", out), r); };
  main(h("h2", null, "Appearance"), h("p", { class: "hint", style: "margin-bottom:12px" }, "Set how round the corners are. 0 = square, higher = rounder."),
    h("div", { style: "max-width:560px;display:grid;gap:16px" }, sl("r_img", "All images (photos, thumbnails, gallery)", 12, 60), sl("r_about", "About page portrait", 28, 80), sl("r_card", "Cards and boxes", 10, 40),
      h("div", { class: "prev" }, h("button", { class: "btn", onclick: async () => { if (await ok(sb.from("site_settings").upsert({ key: "ui", value: { r_img: u.r_img ?? 12, r_about: u.r_about ?? 28, r_card: u.r_card ?? 10 }, updated_at: new Date().toISOString() }), "Saved")) fr.contentWindow.location.reload(); } }, "Save"), h("button", { class: "btn g", onclick: () => fr.contentWindow.location.reload() }, "Refresh preview"))), frame);
}

async function settings() {
  main(h("h2", null, "Settings"), h("div", { style: "max-width:520px;display:grid;gap:12px" }, h("p", { class: "hint" }, "The footer, logo, contact options and image corners now have their own pages in the left menu."),
    h("button", { class: "btn g", style: "justify-self:start", onclick: async () => { await sb.auth.signOut(); boot(); } }, "Sign out")));
}

/* ---------- shell ---------- */
const MENU = [["dashboard", "Dashboard", dashboard], ["sections", "Sections (order & public/private)", sections], ["hero", "Hero & my photo", hero], ["brand", "Logo & name", branding], ["styles", "Text & fonts", textStyles], ["appearance", "Appearance (image corners)", appearance], ["footer", "Footer", footerAdmin], ["contactadmin", "Contact & socials", contactAdmin], ["-"],
  ["profile", "About", profile], ["travel_places", "Travel", () => list("travel_places")], ["achievements", "Achievements", () => list("achievements")], ["memories", "Memories", () => list("memories")], ["journal_posts", "Journal", () => list("journal_posts")], ["companies", "Companies", () => list("companies")],
  ["guestbook", "Guest Book", guestbook], ["time_capsules", "Time Capsules", () => list("time_capsules")], ["hidden_items", "Hidden Room items", () => list("hidden_items")], ["hiddenpw", "Hidden Room password", hiddenPw], ["-"],
  ["messages", "Messages", messages], ["visits", "Visits", visits], ["media", "Media", media], ["settings", "Settings", settings]];
let mainEl;
function main(...k) { mainEl.replaceChildren(...k); window.scrollTo(0, 0); }
function app() {
  mainEl = h("main"); const nav = h("aside", null, h("b", null, "AL MUBIN · ADMIN"));
  MENU.forEach(m => { if (m[0] === "-") { nav.append(h("hr")); return; } const [, l, fn] = m; const a = h("a", { tabindex: 0, onclick: () => { nav.querySelectorAll("a").forEach(x => x.classList.toggle("on", x === a)); Promise.resolve().then(fn).catch(e => { console.error(e); main(h("h2", null, l), h("p", null, "Something went wrong: " + (e.message || e))); }); }, onkeydown: e => { if (e.key === "Enter") a.click(); } }, l); nav.append(a); });
  nav.append(h("a", { href: "index.html", target: "_blank", style: "margin-top:14px" }, "View site ↗"));
  root.replaceChildren(h("div", { class: "app" }, nav, mainEl)); nav.querySelector("a").click();
}
boot();
