"use strict";
/* Loaded after admin.js. Moderators, Collection, My Favourites, Timeline, Hidden Room settings, role-based menu. */

/* ---------- content types for the new sections ---------- */
function spotifyHook(parts) {
  const by = k => parts.find(p => p.f.k === k), link = by("link_url"), title = by("title"), img = by("image_url");
  if (!link || !link.el) return;
  const msg = h("span", { class: "hint" }, "Paste a Spotify link and the title and cover fill in by themselves."); link.node.append(msg);
  link.el.addEventListener("change", async () => {
    const u = link.el.value.trim(); if (!/open\.spotify\.com/.test(u)) return; msg.textContent = "Looking up Spotify…";
    try {
      const r = await fetch("https://open.spotify.com/oembed?url=" + encodeURIComponent(u)); if (!r.ok) throw new Error("lookup failed"); const j = await r.json();
      if (title && title.el && !title.el.value) title.el.value = j.title || "";
      if (img && img.el && !img.el.value && j.thumbnail_url) { img.el.value = j.thumbnail_url; img.el.dispatchEvent(new Event("input")); }
      msg.textContent = "Filled from Spotify. Check the details, then save.";
    } catch (e) { msg.textContent = "Couldn’t read that link. Fill the title and cover by hand."; }
  });
}
T.collection_categories = { label: "Collection categories", sort: true, f: [
  { k: "name", l: "Name (Perfumes, Watches, Coins, Banknotes…)", t: "text", req: 1 }, { k: "slug", l: "URL slug (auto if empty)", t: "text" }, { k: "description", l: "Description", t: "textarea" }, { k: "cover_url", l: "Cover image", t: "image" }],
  title: r => r.name, sub: r => r.slug, thumb: r => r.cover_url, slugFrom: r => r.name };
T.collection_items = { label: "Collection items", sort: true, f: [
  { k: "category_id", l: "Category", t: "ref", table: "collection_categories", label: "name", req: 1 }, { k: "name", l: "Name", t: "text", req: 1 }, { k: "slug", l: "URL slug (auto if empty)", t: "text" },
  { k: "brand", l: "Brand / maker", t: "text" }, { k: "year", l: "Year or era", t: "text" }, { k: "description", l: "Story / description", t: "textarea", big: 1 }, { k: "cover_url", l: "Main photo", t: "image" },
  { k: "images", l: "More photos", t: "gallery" }, { k: "details", l: "Details — one per line: Label | Value", t: "lines", cols: ["label", "value"], hint: "Example: Case size | 38 mm" }, { k: "published", l: "Published", t: "bool" }],
  title: r => r.name, sub: r => [r.brand, r.year].filter(Boolean).join(" · "), thumb: r => r.cover_url, slugFrom: r => r.name };
T.favourite_categories = { label: "Favourite halls", sort: true, f: [
  { k: "name", l: "Hall name (Music, Books, Food, Movies…)", t: "text", req: 1 }, { k: "slug", l: "URL slug (auto if empty)", t: "text" },
  { k: "kind", l: "What it holds (this decides how the hall looks)", t: "select", opts: ["music", "books", "movies", "food", "games", "generic"] }, { k: "description", l: "Description", t: "textarea" }],
  title: r => r.name, sub: r => r.kind, slugFrom: r => r.name };
T.favourite_items = { label: "Favourite items", sort: true, hook: spotifyHook, f: [
  { k: "category_id", l: "Hall", t: "ref", table: "favourite_categories", label: "name", req: 1 }, { k: "link_url", l: "Link (Spotify for music, anything else for the rest)", t: "text" },
  { k: "title", l: "Title", t: "text", req: 1 }, { k: "subtitle", l: "Artist / author / director / place", t: "text" }, { k: "year", l: "Year", t: "text" }, { k: "rating", l: "Rating (half stars allowed)", t: "rating" },
  { k: "image_url", l: "Cover image (a disc, book, poster or plate is drawn around it)", t: "image" }, { k: "notes", l: "Why you love it", t: "textarea" }, { k: "published", l: "Published", t: "bool" }],
  title: r => r.title, sub: r => [r.subtitle, r.rating != null ? "★ " + r.rating : null].filter(Boolean).join(" · "), thumb: r => r.image_url };
T.timeline_entries = { label: "Timeline photos", order: ["year", true], f: [
  { k: "year", l: "Year", t: "number", req: 1 }, { k: "sort_order", l: "Order inside that year (0 = first)", t: "number" }, { k: "title", l: "Short title (optional)", t: "text" },
  { k: "image_url", l: "Photo", t: "image" }, { k: "note", l: "Note for this photo", t: "textarea" }, { k: "published", l: "Published", t: "bool" }],
  title: r => (r.title || "Photo") + " · " + r.year, sub: r => r.note, thumb: r => r.image_url };

/* ---------- settings pages ---------- */
const hiddenRoomPage = () => settingsPage({ title: "Hidden Room: look & sound", key: "hiddenroom", preview: "#/hidden", intro: "How the secret door looks and sounds. To choose which sections live inside the room, use the “Appears” menu on each section or the Sections page.", fields: [
  { k: "door", t: "select", l: "Door style", def: "vault", opts: [["vault", "Steel vault door with a turning wheel"], ["wood", "Old library door with a knocker"]] }, { k: "title", t: "text", l: "Page title", ph: "Hidden Room" },
  { k: "hint", t: "text", l: "Line above the password box" }, { k: "welcome", t: "textarea", l: "Welcome message inside the room" }, { k: "sound", t: "bool", l: "Door sounds (wheel, bolts, creak, boom)" }] });
const timelineSettingsPage = () => settingsPage({ title: "Timeline speed", key: "timeline", intro: "Each year’s photos drift past. Years alternate direction: the first moves top to bottom, the second bottom to top, and so on.", fields: [
  { k: "seconds_per_photo", t: "range", l: "Seconds each photo takes to pass (lower = faster)", min: 2, max: 20, step: 1, def: 6 }] });

/* ---------- moderators ---------- */
const ASSIGN = [["about", "About"], ["travel", "Travel"], ["achievements", "Achievements"], ["memories", "Memories"], ["journal", "Journal"], ["companies", "Companies"], ["guestbook", "Guest Book (approve / hide)"], ["capsule", "Time Capsules"], ["hidden", "Hidden Room items"], ["contact", "Messages"], ["collection", "Collection"], ["favourites", "My Favourites"], ["timeline", "Timeline"]];
function permGrid(init) {
  const sels = ASSIGN.map(([k, n]) => { const s = h("select", { "aria-label": n }, h("option", { value: "" }, "No access"), h("option", { value: "edit" }, "Add & edit"), h("option", { value: "full" }, "Add, edit & delete")); s.value = (init && init[k]) || ""; return [k, n, s]; });
  return { el: h("div", { style: "display:grid;gap:8px" }, sels.map(([, n, s]) => h("label", { style: "display:grid;grid-template-columns:1fr 190px;align-items:center;gap:10px" }, n, s))), get: () => Object.fromEntries(sels.filter(x => x[2].value).map(x => [x[0], x[2].value])) };
}
const permText = p => Object.entries(p || {}).map(([k, v]) => ((ASSIGN.find(a => a[0] === k) || [k, k])[1]) + " (" + (v === "full" ? "edit + delete" : "edit") + ")").join(", ") || "Nothing assigned";
async function moderators() {
  const box = h("div"); main(h("div", { class: "top" }, h("h2", { style: "margin:0" }, "Moderators"), h("button", { class: "btn", onclick: inviteDialog }, "+ Invite a moderator")), box);
  const [m, i] = await Promise.all([sb.from("moderators").select("*").order("created_at"), sb.from("moderator_invites").select("*").order("created_at", { ascending: false })]);
  if (m.error) { box.append(m.error.message); return; }
  const mods = m.data || [], invs = (i.data || []).filter(x => !x.used_at && new Date(x.expires_at) > new Date());
  box.append(h("p", { class: "hint", style: "margin-bottom:12px" }, mods.length + " of 50 moderators. A moderator can only use the sections you give them. They never see settings, security, visitors or other moderators. You can pause, limit or remove them at any time."));
  box.append(...(mods.length ? mods.map(x => {
    const expired = x.expires_at && new Date(x.expires_at) < new Date(), paused = x.status === "paused";
    return h("div", { class: "item", style: "display:grid;gap:8px" },
      h("div", { style: "display:flex;gap:10px;align-items:center;flex-wrap:wrap" }, h("b", null, x.name), h("span", { class: "badge" }, expired ? "expired" : paused ? "paused" : "active"), h("span", { style: "flex:1" }),
        h("button", { class: "btn g", onclick: async () => { if (await ok(sb.rpc("set_moderator", { p_user: x.user_id, p_status: paused ? "active" : "paused", p_permissions: null, p_expires: x.expires_at }), paused ? "Access restored" : "Access paused")) moderators(); } }, paused ? "Resume" : "Pause"),
        h("button", { class: "btn g", onclick: () => accessDialog(x) }, "Access & time limit"),
        h("button", { class: "btn d", onclick: async () => { if (!confirm("Remove " + x.name + "? Their login is deleted and they lose all access.")) return; if (await ok(sb.rpc("remove_moderator", { p_user: x.user_id }), "Moderator removed")) moderators(); } }, "Remove")),
      h("small", null, [x.email, x.phone, x.address].filter(Boolean).join(" · ")), x.reference_link && h("small", null, "Reference: ", safe(x.reference_link) ? h("a", { href: x.reference_link, target: "_blank", rel: "noopener", style: "color:var(--mut)" }, x.reference_link) : x.reference_link),
      h("small", null, "Can manage: " + permText(x.permissions) + (x.expires_at ? " · access ends " + new Date(x.expires_at).toLocaleString() : " · no time limit")));
  }) : [h("p", { style: "color:var(--mut)" }, "No moderators yet. Create an invitation to add the first one.")]));
  if (invs.length) box.append(h("h3", null, "Waiting invitations"), ...invs.map(x => h("div", { class: "item" }, h("div", { class: "t" }, x.label || "Invitation", h("br"), h("small", null, permText(x.permissions) + " · valid until " + new Date(x.expires_at).toLocaleDateString() + (x.access_days ? " · then " + x.access_days + " days of access" : " · unlimited access"))),
    h("button", { class: "btn d", onclick: async () => { if (await ok(sb.from("moderator_invites").delete().eq("id", x.id), "Invitation cancelled")) moderators(); } }, "Cancel"))));
}
function inviteDialog() {
  const label = h("input", { placeholder: "Who is this for? (for your own notes)", maxlength: 80 }), valid = h("input", { type: "number", min: 1, max: 60, value: 7 });
  const dur = h("select", null, ...[["", "No time limit"], ["7", "7 days"], ["30", "30 days"], ["90", "90 days"], ["180", "6 months"], ["365", "1 year"]].map(([k, n]) => h("option", { value: k }, n)));
  const pg = permGrid({}), m = h("div", { class: "modal" }), out = h("div");
  const f = h("form", { class: "sheet", onsubmit: async e => {
    e.preventDefault(); const perms = pg.get(); if (!Object.keys(perms).length) return toast("Give access to at least one section", true);
    const { data, error } = await sb.rpc("create_invite", { p_label: label.value.trim(), p_permissions: perms, p_valid_days: Number(valid.value) || 7, p_access_days: dur.value ? Number(dur.value) : null }); if (error) return toast(error.message, true);
    const link = location.origin + location.pathname + "?invite=" + data;
    out.replaceChildren(h("b", null, "Send this private link to the moderator"), h("input", { readonly: true, value: link, onclick: ev => ev.target.select() }), h("p", { class: "hint" }, "It works once and is shown only now. They fill in their name, phone, email, address and a reference link, then create a password. After they confirm their email they sign in at the same page."), h("button", { type: "button", class: "btn", onclick: () => navigator.clipboard.writeText(link).then(() => toast("Link copied")) }, "Copy link"));
  } }, h("h2", { style: "margin:0" }, "Invite a moderator"), h("label", null, "Note for yourself", label), h("div", { class: "row2" }, h("label", null, "Invitation is valid for (days)", valid), h("label", null, "Their access lasts", dur)),
    h("b", null, "What they can manage"), pg.el, h("div", { style: "display:flex;gap:10px" }, h("button", { class: "btn" }, "Create invitation"), h("button", { type: "button", class: "btn g", onclick: () => { m.remove(); moderators(); } }, "Close")), out);
  m.append(f); document.body.append(m);
}
function accessDialog(x) {
  const pg = permGrid(x.permissions), m = h("div", { class: "modal" });
  const until = h("input", { type: "datetime-local" }); if (x.expires_at) { const d = new Date(x.expires_at); until.value = new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); }
  const f = h("form", { class: "sheet", onsubmit: async e => { e.preventDefault(); if (await ok(sb.rpc("set_moderator", { p_user: x.user_id, p_status: x.status, p_permissions: pg.get(), p_expires: until.value ? new Date(until.value).toISOString() : null }), "Saved")) { m.remove(); moderators(); } } },
    h("h2", { style: "margin:0" }, x.name), h("b", null, "What they can manage"), pg.el, h("label", null, "Access ends (leave empty for no limit)", until), h("div", { style: "display:flex;gap:10px" }, h("button", { class: "btn" }, "Save"), h("button", { type: "button", class: "btn g", onclick: () => m.remove() }, "Cancel")));
  m.append(f); document.body.append(m);
}
function modHome() {
  const a = ACCESS;
  main(h("h2", null, "Welcome, " + (a.name || "moderator")), h("div", { class: "item", style: "display:grid;gap:8px" }, h("b", null, "Your access"), h("small", null, permText(a.permissions)), h("small", null, a.expires_at ? "Your access ends " + new Date(a.expires_at).toLocaleString() : "No end date has been set.")),
    h("p", { class: "hint" }, "You see only the sections the owner gave you. If something is missing, ask the owner."));
}

/* ---------- menu (owner sees everything; a moderator sees only what was granted) ---------- */
MENU.length = 0;
MENU.push(["dashboard", "Dashboard", dashboard], ["sections", "Sections (where & in what order)", sections], ["-"],
  ["hero", "Hero & my photo", hero], ["clock", "Live clock", clockPage], ["brand", "Logo & name", branding], ["styles", "Text & fonts", textStyles], ["appearance", "Website design & corners", appearance], ["anim", "Animations", animPage], ["cursor", "Cursor", cursorPage], ["intro", "Intro screen", introPage], ["audio", "Sound & music", audioPage], ["footer", "Footer", footerAdmin], ["contactadmin", "Contact & socials", contactAdmin], ["notfound", "404 page", notFoundPage], ["-"],
  ["profile", "About", profile], ["travel_places", "Travel", () => list("travel_places")], ["achievements", "Achievements", () => list("achievements")], ["memories", "Memories", () => list("memories")], ["journal_posts", "Journal", () => list("journal_posts")], ["companies", "Companies", () => list("companies")], ["guestbook", "Guest Book", guestbook], ["time_capsules", "Time Capsules", () => list("time_capsules")], ["-"],
  ["collection_categories", "Collection · categories", () => list("collection_categories")], ["collection_items", "Collection · items", () => list("collection_items")],
  ["favourite_categories", "Favourites · halls", () => list("favourite_categories")], ["favourite_items", "Favourites · items", () => list("favourite_items")],
  ["timeline_entries", "Timeline · photos", () => list("timeline_entries")], ["timeline_settings", "Timeline · speed", timelineSettingsPage], ["-"],
  ["hiddenroom", "Hidden Room · look & sound", hiddenRoomPage], ["hidden_items", "Hidden Room · notes", () => list("hidden_items")], ["hiddenpw", "Hidden Room · password", hiddenPw], ["-"],
  ["moderators", "Moderators", moderators], ["messages", "Messages", messages], ["visits", "Visitors", visits], ["media", "Media", media], ["security", "Security & 2-step login", security], ["settings", "Settings", settings]);
const PAGE_SEC = { profile: "about", travel_places: "travel", achievements: "achievements", memories: "memories", journal_posts: "journal", companies: "companies", guestbook: "guestbook", time_capsules: "capsule", hidden_items: "hidden", messages: "contact", collection_categories: "collection", collection_items: "collection", favourite_categories: "favourites", favourite_items: "favourites", timeline_entries: "timeline" };
function menuFor() {
  if (ACCESS.role === "owner") return MENU;
  const mine = MENU.filter(m => (PAGE_SEC[m[0]] && canDo(PAGE_SEC[m[0]], "edit")) || m[0] === "media");
  return [["modhome", "My access", modHome], ["-"], ...mine, ["-"], ["modout", "Sign out", async () => { await sb.auth.signOut(); boot(); }]];
}

window.ADMIN2 = true;
