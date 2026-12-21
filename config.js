/* =====================================================================
   FallenMC store website: EVERYTHING YOU NORMALLY CHANGE IS IN THIS FILE.
   Save, upload, done. You never have to touch index.html or app.js.
   ===================================================================== */
window.FALLEN = {

  THEME: "winter",   // Christmas look (winter.css + winter.js)

  /* ---------- Server addresses ---------- */
  SERVER: {
    host: "fallen.shockbyte.cc",   // the address players type
    javaPort: 7118,                 // Java Edition port (used for the live status)
    javaShowPort: true,             // false = show just "fallen.shockbyte.cc" (works thanks to the SRV record)
    bedrockPort: 7119,              // Bedrock Edition: address + this port
    liveStatus: true                // show "Online · 3/53 players" (via api.mcsrvstat.us), hides itself if the lookup fails
  },

  DISCORD_URL: "https://discord.gg/t4dGgcwYzq",   // "" hides every Discord button
  SUPPORT_EMAIL: "fallenmc.org@gmail.com",

  /* ---------- Season countdown ----------
     "end" is the SAME number as season.end in plugins/AddonExe/store.yml
     (seconds since 1 Jan 1970, UTC). Copy it from there when you set a new season
     end in /storeconfig, so the website and the server always agree.
     store.yml now says: end: 1810511400  =  16 May 2027, 23:50 UTC            */
  SEASON: {
    name: "Season 1",
    start: "2026-12-01T00:00:00Z",   // only used for the progress bar
    end: 1810511400                  // = store.yml -> season -> end
  },

  /* ---------- Packages and Stripe Payment Links ----------
     id      = the pack id in AddonExe's config.yml (stripe.packs.<id>)
     eur     = price in euro, as set in Stripe
     link    = the Stripe Payment Link ("" shows "Coming soon")
     tag     = small label on the card (optional)
     featured: true = highlighted card
     test: true = test pack: left out of the planner and the "Save X%" math     */
  CURRENCY: "€",
  PACKAGES: [
    { id: "test",         name: "Test pack",    shards: 1,   eur: 0.80,  note: "Only for testing the checkout and delivery.", link: "https://buy.stripe.com/eVq4gBgNhgMA1UCev59bO05", tag: "Test", test: true },
    { id: "ember",        name: "Ember",        shards: 10,  eur: 3.80,  note: "A small first top-up.",                   link: "https://buy.stripe.com/5kQdRbgNhcwkczgfz99bO02" },
    { id: "blaze",        name: "Blaze",        shards: 20,  eur: 5.80,  note: "Save €1.80 compared to 2 × Ember.",      link: "https://buy.stripe.com/eVq6oJ9kP2VK0Qy72D9bO04" },
    { id: "magma",        name: "Magma",        shards: 40,  eur: 10.80, note: "Save €0.80 compared to 2 × Blaze.",      link: "https://buy.stripe.com/bJedRbgNh2VK1UC2Mn9bO03" },
    { id: "abyssal",      name: "Abyssal",      shards: 60,  eur: 13.80, note: "Save €2.80 compared to Magma + Blaze.",  link: "https://buy.stripe.com/6oUdRb40v2VK1UC86H9bO01", tag: "Popular" },
    { id: "fallenknight", name: "FallenKnight", shards: 100, eur: 18.80, note: "Save €5.80 compared to Abyssal + Magma.", link: "https://buy.stripe.com/9B63cx7cHaocbvccmX9bO00", tag: "Best value", featured: true }
  ],

  /* ---------- Sale (switches itself on and off) ----------
     1. In Stripe, create the coupon + promotion code (see README) and turn on
        "Allow promotion codes" on every Payment Link above.
     2. Put the same code and percentage here, set enabled: true, upload.
     Between start and end the site shows a banner, the lowered prices, and every
     Buy button opens Stripe with the code already filled in. Outside those dates
     nothing changes. Times are UTC ("Z").                                      */
  SALE: {
    enabled: false,
    name: "Christmas Sale",
    percentOff: 20,
    code: "XMAS20",                    // must match the promotion code you create in Stripe
    start: "2026-12-24T00:00:00Z",
    end:   "2026-12-27T00:00:00Z",
    text: "Stock up on Fallen Shards for the holidays."
  },

  /* Show a short "before you pay" check (username, wipe date) before Stripe opens. */
  CONFIRM_BEFORE_CHECKOUT: true,

  /* ---------- What players can buy in-game with shards (/store) ----------
     Shown in the "Spend your shards" section and used by the Shard planner.
     Copy prices from /storeconfig when you change them in game.
     exclusive = the rank that gives it (it is not sold on its own).          */
  CATALOG: {
    ranks: [
      { id: "cinderwake", name: "Cinderwake", shards: 20, color: "#36B7C9",
        tagline: "The entry rank. Diamond kit and handy commands.",
        perks: [
          "Diamond kit (Protection II, trimmed) every 7 days + $2,000",
          "Bee and Bat plushies + Aegis of the Fallen book",
          "4 homes, 2 warps, 10 claims, 3 auction listings",
          "/craft /enderchest /hat /trash, /repair and /feed every hour",
          "/backpack with 3 rows",
          "2 particle trails and a join message"
        ] },
      { id: "emberbound", name: "Emberbound", shards: 35, color: "#F0612B",
        tagline: "The mid rank. Stronger kit, more perks and Vortex Call.",
        perks: [
          "Everything in Cinderwake",
          "Diamond kit (Protection III) every 5 days + $4,000 + 300 claim blocks",
          "Red Fox, White Fox and Glow Squid plushies + Vortex Call book",
          "6 homes, 3 warps, 14 claims, 5 auction listings",
          "+ /nightvision /anvil, /repair and /feed every 30 min",
          "/backpack with 4 rows, 3 more trails and a join message"
        ] },
      { id: "unfallen", name: "Unfallen", shards: 50, color: "#D2312A", featured: true,
        tagline: "The top rank. Netherite god kit and every perk.",
        perks: [
          "Everything in Emberbound",
          "Netherite kit with OP enchants (Protection VII, Sharpness VII) every 3 days + $7,500 + 750 claim blocks",
          "Dragon and Warden plushies + Kinetic Discharge book",
          "10 homes, 5 warps, 20 claims, 8 auction listings",
          "+ /grindstone /glow /heal, /repair every 15 min, /feed every 10 min",
          "/backpack with 6 rows and all 12 cosmetics"
        ] }
    ],
    plushies: [
      { id: "slime", name: "Slime", shards: 8 },
      { id: "small_tropical_fish", name: "Small Tropical Fish", shards: 8 },
      { id: "pufferfish", name: "Pufferfish", shards: 8 },
      { id: "white_splotched_rabbit", name: "White Splotched Rabbit", shards: 8, isNew: true },
      { id: "magma_cube", name: "Magma Cube", shards: 10 },
      { id: "allay", name: "Allay", shards: 10 },
      { id: "axolotl", name: "Axolotl", shards: 12 },
      { id: "camel", name: "Camel", shards: 12, isNew: true },
      { id: "enderman", name: "Enderman", shards: 15, isNew: true },
      { id: "bee", name: "Bee", exclusive: "cinderwake" },
      { id: "bat", name: "Bat", exclusive: "cinderwake", isNew: true },
      { id: "red_fox", name: "Red Fox", exclusive: "emberbound" },
      { id: "glow_squid", name: "Glow Squid", exclusive: "emberbound" },
      { id: "white_fox", name: "White Fox", exclusive: "emberbound", isNew: true },
      { id: "dragon", name: "Dragon", exclusive: "unfallen", isNew: true },
      { id: "warden", name: "Warden", exclusive: "unfallen", isNew: true }
    ],
    enchants: [
      { id: "vortex", name: "Vortex Call", item: "Trident", shards: 12, color: "#2BB3C0",
        text: "Throw the trident and it strikes up to 6 hostile mobs near you. Always flies back." },
      { id: "gridbreak", name: "Grid Break", item: "Pickaxe", shards: 10, color: "#A45BFF",
        text: "Mines a 3x3 square around the block you break. Sneak to mine just one." },
      { id: "thermal", name: "Thermal Veil", item: "Chestplate", shards: 8, color: "#E8872E",
        text: "Cuts lava and fire damage by 90%. Cobwebs and powder snow part around you." },
      { id: "photosynthesis", name: "Photosynthesis", item: "Armor", shards: 8, color: "#5CC94E",
        text: "In daylight each piece slowly feeds you and repairs itself." },
      { id: "vitality", name: "Vitality", item: "Sword, Axe, Spear", shards: 6, color: "#E2474B",
        text: "Hits can heal you while you are hurt. Red life-wisps fly into you." },
      { id: "frostbite", name: "Frostbite", item: "Sword", shards: 5, color: "#7CC8F2",
        text: "Your hits slow hostile mobs down (Slowness II for 3 seconds)." },
      { id: "secondwind", name: "Second Wind", item: "Leggings", shards: 4, color: "#4FD6A0",
        text: "Kill a hostile mob and get a short Speed boost." },
      { id: "aegis", name: "Aegis of the Fallen", item: "Boots", exclusive: "cinderwake", color: "#F2B53B",
        text: "A killing blow can leave you on half a heart instead." },
      { id: "kinetic", name: "Kinetic Discharge", item: "Chestplate", exclusive: "unfallen", color: "#5BD8F5",
        text: "Hits you take charge it up, then it bursts out as a lightning shockwave." }
    ],
    perks: [
      { id: "enderchest", name: "/enderchest", shards: 2, text: "Open your ender chest anywhere." },
      { id: "craft", name: "/craft", shards: 4, text: "A crafting table in your pocket." },
      { id: "repair", name: "/repair", shards: 7, text: "Repair the item in your hand every 2 hours." },
      { id: "hat", name: "/hat", shards: 8, text: "Wear any item (or plushie) on your head." },
      { id: "trash", name: "/trash", shards: 9, text: "Throw away junk loot in a click." },
      { id: "glow", name: "/glow", shards: 10, text: "Glow and stand out. Toggle on and off." },
      { id: "nightvision", name: "/nightvision", shards: 10, text: "Night vision on and off, no potions." }
    ]
  }
};
