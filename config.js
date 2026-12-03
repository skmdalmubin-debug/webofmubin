/* Shared by index.html and admin.html. Only the URL and the PUBLISHABLE key live here (safe in the browser). */
window.CFG = {
  url: "https://ccdqcdavuoksjbmispfy.supabase.co",
  key: "sb_publishable_Rj-9oER1ug1zaLu0Sw2Cug_15P78S3z",
  fonts: [
    "Poiret One","Archivo","Inter Tight","Playfair Display","Cormorant Garamond","DM Serif Display","Abril Fatface",
    "Bodoni Moda","Italiana","Cinzel","Marcellus","Forum","Tenor Sans","Julius Sans One","Bebas Neue","Anton","Oswald",
    "Unbounded","Syne","Space Grotesk","Manrope","Outfit","Montserrat","Raleway","Josefin Sans","Lora","Merriweather",
    "Libre Baskerville","Special Elite","Courier Prime","Caveat","Dancing Script","Great Vibes","Pacifico",
    "Shadows Into Light","Permanent Marker","Kalam","Homemade Apple","Reenie Beanie","Rock Salt","Satisfy","Yellowtail",
    "Sacramento","Allura","Parisienne","Amatic SC","Righteous","Monoton"
  ]
};

/* Every text the owner can restyle (font, colour, size, position per device). */
(function () {
  const S = [
    ["about", "About", "A little about me"], ["travel", "Travel", "Places that stayed with me"],
    ["achievements", "Achievements", "Moments worth marking"], ["memories", "Memories", "Pinned to the board"],
    ["journal", "Journal", "From my notebook"], ["companies", "Companies", "What I'm building"],
    ["guestbook", "Guest Book", "Say a few words"], ["hidden", "Hidden Room", "A door most people miss"],
    ["capsule", "Time Capsule", "Letters to the future"], ["contact", "Contact", "Let's talk"],
    ["collection", "Collection", "Pieces worth keeping"], ["favourites", "My Favourites", "A small museum of what I love"], ["timeline", "Timeline", "Year by year"]
  ];
  const T = [
    { key: "hero.left", label: "Left word (AL)", group: "Hero" },
    { key: "hero.right", label: "Right word (MUBIN)", group: "Hero" },
    { key: "hero.kicker", label: "Supporting text (WELCOME TO THE WORLD)", group: "Hero" },
    { key: "hero.subtitle", label: "Subtitle (SIUUU)", group: "Hero" },
    { key: "brand.name", label: "Name in the top bar (when no logo)", group: "Top bar & menu" },
    { key: "menu.button", label: "Menu button", group: "Top bar & menu" },
    { key: "menu.item", label: "Menu links", group: "Top bar & menu" },
    { key: "back.button", label: "Previous page button", group: "Top bar & menu" }
  ];
  S.forEach(([k, label]) => {
    T.push({ key: `sec.${k}.kick`, label: `${label} · small label`, group: "Home sections" });
    T.push({ key: `sec.${k}.title`, label: `${label} · heading`, group: "Home sections" });
    T.push({ key: `sec.${k}.desc`, label: `${label} · description`, group: "Home sections" });
    T.push({ key: `sec.${k}.more`, label: `${label} · See more link`, group: "Home sections" });
  });
  S.forEach(([k, label]) => {
    T.push({ key: `page.${k}.title`, label: `${label} page · title`, group: "Page titles & intros" });
    T.push({ key: `page.${k}.intro`, label: `${label} page · intro`, group: "Page titles & intros" });
  });
  T.push(
    { key: "guest.cover", label: "Guest book · cover title", group: "Section content" },
    { key: "about.name", label: "About · name", group: "Section content" },
    { key: "about.bio", label: "About · biography", group: "Section content" },
    { key: "about.lead", label: "About · headline", group: "Section content" },
    { key: "journal.date", label: "Journal · date", group: "Section content" },
    { key: "journal.excerpt", label: "Journal · excerpt", group: "Section content" },
    { key: "travel.desc", label: "Travel · description", group: "Section content" },
    { key: "contact.text", label: "Contact · text", group: "Section content" },
    { key: "capsule.note", label: "Time capsule · note text", group: "Section content" },
    { key: "coll.title", label: "Collection · item name", group: "Section content" },
    { key: "fav.title", label: "My Favourites · item title", group: "Section content" },
    { key: "tl.note", label: "Timeline · photo note", group: "Section content" },
    { key: "travel.cardTitle", label: "Travel card · title", group: "Section content" },
    { key: "travel.place", label: "Travel · place name", group: "Section content" },
    { key: "travel.caption", label: "Travel · photo description", group: "Section content" },
    { key: "ach.title", label: "Achievement · title", group: "Section content" },
    { key: "ach.text", label: "Achievement · description", group: "Section content" },
    { key: "memory.text", label: "Memory note · text", group: "Section content" },
    { key: "journal.title", label: "Journal · entry title", group: "Section content" },
    { key: "journal.body", label: "Journal · article text", group: "Section content" },
    { key: "company.name", label: "Company · name", group: "Section content" },
    { key: "company.tagline", label: "Company · tagline", group: "Section content" },
    { key: "guest.msg", label: "Guest book · handwritten message", group: "Section content" },
    { key: "capsule.title", label: "Time capsule · title", group: "Section content" },
    { key: "footer.heading", label: "Footer · heading", group: "Footer" },
    { key: "footer.brand", label: "Footer · big name", group: "Footer" },
    { key: "footer.links", label: "Footer · links", group: "Footer" },
    { key: "footer.legal", label: "Footer · small print", group: "Footer" }
  );
  window.CFG.socials = [
    ["phone", "Phone"], ["email", "Email"], ["website", "Website"], ["facebook", "Facebook"], ["instagram", "Instagram"],
    ["linkedin", "LinkedIn"], ["x", "X (Twitter)"], ["youtube", "YouTube"], ["whatsapp", "WhatsApp"], ["telegram", "Telegram"]
  ];
  window.CFG.sections = S.map(([key, label, title]) => ({ key, label, title }));
  window.CFG.textKeys = T;
})();
