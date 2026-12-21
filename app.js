/* =====================================================================
   FallenMC Store – site script.  All settings live in config.js
   (window.FALLEN); you should not need to edit this file.
   ===================================================================== */
(() => {
  "use strict";
  const C = window.FALLEN || {};
  const D = document, root = D.documentElement;
  const $ = (s, r = D) => r.querySelector(s);
  const $$ = (s, r = D) => Array.from(r.querySelectorAll(s));
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const isWinter = C.THEME === "winter";
  window.FALLEN_READY = true;

  const run = (name, fn) => { try { fn(); } catch (e) { console.error("[FallenMC] " + name + " failed:", e); } };
  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };

  /* ---------- tiny DOM helpers ---------- */
  function h(tag, props, ...kids) {
    const el = D.createElement(tag);
    if (props) for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k === "style") el.style.cssText = v;
      else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : String(v));
    }
    for (const kid of kids.flat(3)) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : String(kid));
    return el;
  }
  const SVGNS = "http://www.w3.org/2000/svg";
  function icon(name, cls) {
    const s = D.createElementNS(SVGNS, "svg");
    s.setAttribute("class", "ic" + (cls ? " " + cls : ""));
    s.setAttribute("aria-hidden", "true");
    const u = D.createElementNS(SVGNS, "use");
    u.setAttribute("href", "#i-" + name);
    s.append(u);
    return s;
  }

  /* ---------- money, dates ---------- */
  const CUR = C.CURRENCY || "€";
  const money = n => CUR + (Math.round(n * 100) / 100).toFixed(2);
  const toMs = v => typeof v === "number" ? (v < 1e12 ? v * 1000 : v) : (v ? Date.parse(v) : NaN);
  const pad = n => String(n).padStart(2, "0");
  const fmtDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const fmtDateTime = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "short" });
  const fmtUtc = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
  function fmtLeft(ms) {
    const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    return d ? `${d}d ${hh}h ${m}m` : `${hh}h ${pad(m)}m ${pad(s % 60)}s`;
  }

  /* ---------- toast + copy ---------- */
  let toastTimer;
  function toast(msg, ok = true) {
    const t = $("#toast"); if (!t) return;
    t.replaceChildren(ok ? icon("check") : "", h("span", { text: msg }));
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2800);
  }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      const ta = h("textarea", { style: "position:fixed;top:0;left:0;opacity:0", readonly: true });
      ta.value = text; D.body.append(ta); ta.select();
      let ok = false; try { ok = D.execCommand("copy"); } catch (e2) { /* ignore */ }
      ta.remove(); return ok;
    }
  }
  function copyFeedback(btn, text, msg) {
    copyText(text).then(ok => {
      if (!ok) { toast("Could not copy. It is: " + text, false); return; }
      toast(msg || "Copied " + text);
      if (!btn) return;
      const sp = btn.querySelector("span"), use = btn.querySelector("use"), old = sp && sp.textContent;
      btn.classList.add("done");
      if (sp) sp.textContent = "Copied";
      if (use) use.setAttribute("href", "#i-check");
      clearTimeout(btn._t);
      btn._t = setTimeout(() => { btn.classList.remove("done"); if (sp) sp.textContent = old; if (use) use.setAttribute("href", "#i-copy"); }, 1800);
    });
  }

  /* =================================================================
     THEME, HEADER, MENU, SCROLL
     ================================================================= */
  function syncThemeColor() {
    const m = $('meta[name="theme-color"]');
    if (m) m.content = getComputedStyle(root).getPropertyValue("--bg").trim() || m.content;
  }
  run("theme", () => {
    syncThemeColor();
    const btn = $("#theme-btn"); if (!btn) return;
    btn.addEventListener("click", () => {
      const next = root.dataset.theme === "light" ? "dark" : "light";
      const apply = () => { root.dataset.theme = next; try { localStorage.setItem("fmc-theme", next); } catch (e) { /* ignore */ } syncThemeColor(); };
      if (D.startViewTransition && !reduceMotion) D.startViewTransition(apply); else apply();
    });
  });

  run("header", () => {
    const header = $("#site-header"), toTop = $("#to-top");
    let ticking = false;
    const onScroll = () => {
      ticking = false;
      const y = scrollY;
      header && header.classList.toggle("scrolled", y > 8);
      toTop && toTop.classList.toggle("show", y > 900);
    };
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();
    toTop && toTop.addEventListener("click", () => scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }));
  });

  const menuBtn = $("#menu-btn"), nav = $("#nav");
  function setMenu(open) {
    D.body.classList.toggle("menu-open", open);
    if (menuBtn) { menuBtn.setAttribute("aria-expanded", String(open)); menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu"); }
  }
  run("menu", () => {
    if (!menuBtn || !nav) return;
    menuBtn.addEventListener("click", () => setMenu(!D.body.classList.contains("menu-open")));
    nav.addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });
    D.addEventListener("click", e => { if (D.body.classList.contains("menu-open") && !e.target.closest("#nav, #menu-btn")) setMenu(false); });
    addEventListener("resize", () => { if (innerWidth > 940) setMenu(false); });
  });

  run("scrollspy", () => {
    if (!nav || !("IntersectionObserver" in window)) return;
    const links = new Map($$("a[href^='#']", nav).map(a => [a.getAttribute("href").slice(1), a]));
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        links.forEach((a, id) => { if (id === en.target.id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    links.forEach((a, id) => { const s = D.getElementById(id); if (s) io.observe(s); });
  });

  /* ---------- reveal on scroll ---------- */
  const revealIO = ("IntersectionObserver" in window && !reduceMotion)
    ? new IntersectionObserver(entries => entries.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.classList.add("in");
        revealIO.unobserve(en.target);
        onReveal(en.target);
      }), { rootMargin: "0px 0px -6% 0px", threshold: 0.06 })
    : null;
  function observeReveal(scope) {
    $$(".reveal:not(.in)", scope).forEach(el => {
      if (!el.style.getPropertyValue("--d") && el.parentElement) {
        const sibs = Array.from(el.parentElement.children).filter(c => c.classList.contains("reveal"));
        el.style.setProperty("--d", Math.min(6, sibs.indexOf(el)));
      }
      if (revealIO) revealIO.observe(el); else { el.classList.add("in"); onReveal(el); }
    });
  }
  function onReveal(el) { $$("[data-count]", el).forEach(countUp); }
  function countUp(b) {
    const to = +b.dataset.count;
    if (reduceMotion || !to) { b.textContent = to; return; }
    const t0 = performance.now(), dur = 1100;
    const step = t => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      b.textContent = Math.round(to * e);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- tabs ---------- */
  function setupTabs(list, onChange) {
    if (!list) return null;
    const tabs = $$('[role="tab"]', list), ink = $(".tab-ink", list);
    const current = () => tabs.find(t => t.getAttribute("aria-selected") === "true") || tabs[0];
    const place = tab => {
      if (!ink || !tab) return;
      ink.style.setProperty("--x", tab.offsetLeft + "px");
      ink.style.setProperty("--y", tab.offsetTop + "px");
      ink.style.setProperty("--w", tab.offsetWidth + "px");
      ink.style.setProperty("--h", tab.offsetHeight + "px");
    };
    function select(tab, focus) {
      tabs.forEach(t => {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        const p = D.getElementById(t.getAttribute("aria-controls"));
        if (p) { p.hidden = !on; if (on) observeReveal(p); }
      });
      place(tab);
      if (focus) tab.focus();
      if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: tab.offsetLeft - 20, behavior: reduceMotion ? "auto" : "smooth" });
      onChange && onChange(tab);
    }
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(t));
      t.addEventListener("keydown", e => {
        const k = { ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i - 1 + tabs.length) % tabs.length, Home: 0, End: tabs.length - 1 }[e.key];
        if (k !== undefined) { e.preventDefault(); select(tabs[k], true); }
      });
    });
    requestAnimationFrame(() => place(current()));
    addEventListener("resize", () => place(current()));
    if (D.fonts && D.fonts.ready) D.fonts.ready.then(() => place(current()));
    return { select: id => { const t = tabs.find(x => x.id === id); if (t) select(t); }, refresh: () => place(current()) };
  }

  /* =================================================================
     SERVER: addresses, live status, Discord, email
     ================================================================= */
  const S = C.SERVER || {};
  const host = S.host || "";
  const javaPort = +S.javaPort || 25565;
  const javaAddr = host + (S.javaShowPort !== false && javaPort !== 25565 ? ":" + javaPort : "");
  const bedPort = String(S.bedrockPort || 19132);

  run("addresses", () => {
    function row(label, value, msg) {
      const btn = h("button", { class: "copy-btn", type: "button", "aria-label": "Copy " + label.toLowerCase() }, icon("copy"), h("span", { text: "Copy" }));
      btn.addEventListener("click", () => copyFeedback(btn, value, msg));
      return h("div", { class: "addr" }, h("div", null, h("small", { text: label }), h("b", { text: value })), btn);
    }
    const jr = $("#java-rows"), br = $("#bedrock-rows");
    if (jr) jr.append(row("Server address", javaAddr, "Copied " + javaAddr));
    if (br) br.append(row("Server address", host, "Copied " + host), row("Port", bedPort, "Copied port " + bedPort));
    $$(".copy-ip").forEach(b => b.addEventListener("click", () => copyFeedback(null, javaAddr, `Copied ${javaAddr} · Bedrock uses port ${bedPort}`)));
    const tabs = setupTabs($("#play .tabs"));
    $$(".copy-btn span").forEach(sp => sp.setAttribute("aria-hidden", "true"));
    if (tabs && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) tabs.select("tab-bedrock"); // phones can only play Bedrock
  });

  const MC_COLORS = { 0: "#000000", 1: "#0000AA", 2: "#00AA00", 3: "#00AAAA", 4: "#AA0000", 5: "#AA00AA", 6: "#FFAA00", 7: "#AAAAAA", 8: "#555555", 9: "#5555FF", a: "#55FF55", b: "#55FFFF", c: "#FF5555", d: "#FF55FF", e: "#FFFF55", f: "#FFFFFF" };
  function renderMotd(el, lines) {
    el.replaceChildren();
    lines.forEach((line, li) => {
      if (li) el.append(h("br"));
      const blank = { color: null, b: false, i: false, u: false, s: false, k: false };
      let st = { ...blank }, last = 0, started = false, m;
      const re = /§(#[0-9a-fA-F]{6}|[0-9a-fk-orA-FK-OR])/g;
      const push = txt => {
        if (!started) { txt = txt.replace(/^\s+/, ""); if (!txt) return; started = true; }
        const sp = h("span", { text: txt });
        if (st.color) sp.style.color = st.color;
        if (st.b) sp.style.fontWeight = "900";
        if (st.i) sp.style.fontStyle = "italic";
        if (st.u || st.s) sp.style.textDecoration = (st.u ? "underline " : "") + (st.s ? "line-through" : "");
        if (st.k) sp.className = "ob";
        el.append(sp);
      };
      while ((m = re.exec(line))) {
        push(line.slice(last, m.index));
        last = re.lastIndex;
        const c = m[1].toLowerCase();
        if (c[0] === "#") st = { ...blank, color: c };
        else if (MC_COLORS[c]) st = { ...blank, color: MC_COLORS[c] };
        else if (c === "r") st = { ...blank };
        else st[{ l: "b", o: "i", n: "u", m: "s", k: "k" }[c]] = true;
      }
      push(line.slice(last));
    });
  }

  async function loadStatus() {
    if (!S.liveStatus || !host) return;
    const pill = $("#live-pill"), st = $("#status"), motd = $("#motd");
    try {
      const r = await fetch(`https://api.mcsrvstat.us/3/${host}:${javaPort}`, { cache: "no-store" });
      if (!r.ok) return;
      const d = await r.json();
      if (d.online) {
        const on = (d.players && d.players.online) || 0, max = (d.players && d.players.max) || 0;
        if (pill) { pill.hidden = false; pill.classList.remove("off"); pill.lastElementChild.textContent = `${on}/${max} online`; pill.title = "FallenMC is online"; }
        if (st) { st.hidden = false; st.classList.remove("off"); st.textContent = `Online · ${on} of ${max} players`; }
        if (motd && d.motd && Array.isArray(d.motd.raw) && d.motd.raw.length) { renderMotd(motd, d.motd.raw); motd.hidden = false; }
        const v = String(d.version || "").match(/\d+(\.\d+)+/);
        if (v && $("#ver-java")) $("#ver-java").textContent = v[0];
      } else {
        if (pill) { pill.hidden = false; pill.classList.add("off"); pill.lastElementChild.textContent = "Offline"; }
        if (st) { st.hidden = false; st.classList.add("off"); st.textContent = "Offline right now"; }
      }
    } catch (e) { /* status is optional */ }
  }
  run("status", () => {
    loadStatus();
    setInterval(() => { if (!D.hidden) loadStatus(); }, 120000);
    const pill = $("#live-pill");
    if (pill) pill.addEventListener("click", () => { const p = $("#play"); if (p) p.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" }); });
  });

  run("contact", () => {
    const mail = C.SUPPORT_EMAIL || "";
    $$(".mail-link").forEach(a => { if (mail) { a.href = "mailto:" + mail; a.textContent = mail; } else a.hidden = true; });
    const url = C.DISCORD_URL || "";
    if (!url) {
      $$(".if-discord, #discord-card").forEach(e => { e.hidden = true; });
      $$(".no-discord").forEach(e => { e.hidden = false; });
      const g = $(".play-grid"); if (g) g.classList.add("solo");
      return;
    }
    $$(".discord-link, #discord-btn").forEach(a => { a.href = url; a.target = "_blank"; a.rel = "noopener"; });
    const card = $("#discord-card"); if (card) card.hidden = false;
    const code = (url.match(/(?:discord\.gg|discord(?:app)?\.com\/invite)\/([\w-]+)/) || [])[1];
    const cnt = $("#disc-count");
    if (code && cnt) {
      fetch(`https://discord.com/api/v10/invites/${code}?with_counts=true`)
        .then(r => r.ok ? r.json() : null)
        .then(d => {
          if (!d || !d.approximate_member_count) return;
          const g = d.guild, ic = $(".disc-ic");
          if (g && g.id && g.icon && ic && /^\d+$/.test(g.id) && /^(a_)?[0-9a-f]+$/.test(g.icon)) {
            const img = h("img", { src: `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png?size=128`, alt: "", width: 54, height: 54 });
            img.addEventListener("load", () => ic.replaceChildren(img));
          }
          cnt.replaceChildren(`${d.approximate_member_count} members`, h("span", { class: "dot", "aria-hidden": "true" }), `${d.approximate_presence_count || 0} online`);
        })
        .catch(() => { /* counts are optional */ });
    }
  });

  /* =================================================================
     SEASON COUNTDOWN
     ================================================================= */
  const SE = C.SEASON || {};
  const seasonName = SE.name || "This season";
  const endMs = toMs(SE.end), startMs = toMs(SE.start);
  const cd = { d: $("#cd-d"), h: $("#cd-h"), m: $("#cd-m"), s: $("#cd-s") };
  function setUnit(el, v) {
    if (!el || el.textContent === v) return;
    el.textContent = v;
    if (!reduceMotion && !D.hidden) { el.classList.remove("tick"); void el.offsetWidth; el.classList.add("tick"); }
  }
  function seasonTick(now) {
    const box = $(".season"); if (!box || !isFinite(endMs)) return;
    let target = endMs, label = "Season ends in";
    if (isFinite(startMs) && now < startMs) { target = startMs; label = "Season starts in"; }
    if (now >= endMs) { label = "This season has ended"; box.classList.add("ended"); }
    const lab = $("#season-label"); if (lab && lab.textContent !== label) lab.textContent = label;
    const s = Math.floor(Math.max(0, target - now) / 1000);
    setUnit(cd.d, String(Math.floor(s / 86400)));
    setUnit(cd.h, pad(Math.floor(s % 86400 / 3600)));
    setUnit(cd.m, pad(Math.floor(s % 3600 / 60)));
    setUnit(cd.s, pad(s % 60));
    const fill = $("#bar-fill"), pct = $("#bar-pct");
    if (fill && isFinite(startMs) && endMs > startMs) {
      const p = Math.min(1, Math.max(0, (now - startMs) / (endMs - startMs)));
      fill.style.width = (p * 100).toFixed(3) + "%";
      const total = Math.round((endMs - startMs) / 864e5);
      const day = Math.min(total, Math.floor((now - startMs) / 864e5) + 1);
      const txt = now < startMs ? "Starting soon" : now >= endMs ? "Season finished" : `Day ${day} of ${total}`;
      if (pct.textContent !== txt) pct.textContent = txt;
    } else if (fill) fill.parentElement.hidden = true;
  }
  run("season", () => {
    const box = $("#season");
    if (!box) return;
    if (!isFinite(endMs)) { box.hidden = true; return; }
    const t = $("#season-title"); if (t) t.textContent = seasonName;
    const ds = $("#date-start"), de = $("#date-end"), du = $("#date-end-utc");
    if (ds) { if (isFinite(startMs)) ds.textContent = fmtDate.format(startMs); else ds.parentElement.hidden = true; }
    if (de) de.textContent = fmtDateTime.format(endMs);
    if (du) {
      du.textContent = fmtUtc.format(endMs) + " UTC";
      du.hidden = new Date(endMs).getTimezoneOffset() === 0; // the line above already says UTC
    }

    const now = Date.now();
    // wipe hint inside the notice above the packages
    const hint = $("#wipe-hint");
    if (hint && now < endMs) {
      const days = Math.ceil((endMs - now) / 864e5);
      if (days <= 14) {
        hint.append(" ", h("b", { text: `Only ${days} day${days === 1 ? "" : "s"} left:` }), ` ${seasonName} ends on `, h("b", { text: fmtDate.format(endMs) }), ".");
        const n = hint.closest(".notice"); if (n) n.classList.add("urgent");
      } else hint.append(` ${seasonName} ends on `, h("b", { text: fmtDate.format(endMs) }), ".");
    }

    // calendar reminders
    const cal = $("#cal-row");
    if (cal && now >= endMs) cal.hidden = true;
    const icsDate = ms => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const page = location.protocol.startsWith("http") ? location.origin + location.pathname : "https://server-store-khaki.vercel.app/";
    const title = `FallenMC ${seasonName} ends`;
    const details = `${seasonName} on FallenMC ends and the season wipe starts. Use your Fallen Shards before then. Store: ${page}`;
    const g = $("#cal-google");
    if (g) g.href = "https://calendar.google.com/calendar/render?action=TEMPLATE"
      + "&text=" + encodeURIComponent(title)
      + "&dates=" + icsDate(endMs) + "/" + icsDate(endMs + 30 * 60e3)
      + "&details=" + encodeURIComponent(details)
      + "&location=" + encodeURIComponent(javaAddr);
    const ics = $("#cal-ics");
    if (ics) ics.addEventListener("click", () => {
      const esc = s => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
      const body = [
        "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//FallenMC//Store//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
        "BEGIN:VEVENT",
        "UID:fallenmc-season-" + endMs + "@fallenmc-store",
        "DTSTAMP:" + icsDate(Date.now()),
        "DTSTART:" + icsDate(endMs),
        "DTEND:" + icsDate(endMs + 30 * 60e3),
        "SUMMARY:" + esc(title),
        "DESCRIPTION:" + esc(details),
        "LOCATION:" + esc(javaAddr),
        "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + esc(`FallenMC ${seasonName} ends in 3 days`), "TRIGGER:-P3D", "END:VALARM",
        "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + esc(`FallenMC ${seasonName} ends in 1 hour`), "TRIGGER:-PT1H", "END:VALARM",
        "END:VEVENT", "END:VCALENDAR", ""
      ].join("\r\n");
      const a = h("a", { href: URL.createObjectURL(new Blob([body], { type: "text/calendar;charset=utf-8" })), download: "fallenmc-season-end.ics" });
      D.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast("Calendar file downloaded. Open it to add the reminder.");
    });
  });

  /* =================================================================
     SALE + PACKAGES
     ================================================================= */
  const SALE = C.SALE || {};
  const saleStart = toMs(SALE.start), saleEnd = toMs(SALE.end);
  const pctOff = Math.min(99, Math.max(0, +SALE.percentOff || 0));
  const saleActive = now => !!SALE.enabled && pctOff > 0 && (!isFinite(saleStart) || now >= saleStart) && (!isFinite(saleEnd) || now < saleEnd);
  let saleOn = saleActive(Date.now());
  const salePrice = eur => saleOn ? Math.round(eur * (100 - pctOff)) / 100 : eur;
  const PKGS = (C.PACKAGES || []).filter(p => p && p.shards > 0 && p.eur > 0);
  const REAL = PKGS.filter(p => !p.test);
  const BUYABLE = REAL.some(p => p.link) ? REAL.filter(p => p.link) : REAL;
  const basePer = REAL.length ? Math.max(...REAL.map(p => p.eur / p.shards)) : 0;

  function checkoutUrl(p) {
    if (!p.link) return "";
    if (!(saleOn && SALE.code)) return p.link;
    try { const u = new URL(p.link); u.searchParams.set("prefilled_promo_code", SALE.code); return u.toString(); }
    catch (e) { return p.link; }
  }

  function renderSaleBar() {
    const bar = $("#sale-bar"); if (!bar) return;
    bar.hidden = !saleOn;
    D.body.classList.toggle("sale-on", saleOn);
    if (!saleOn) return;
    $("#sale-name").textContent = `${SALE.name || "Sale"}: ${pctOff}% off.`;
    $("#sale-text").textContent = SALE.text || "";
    const ends = $(".sale-ends", bar); if (ends) ends.hidden = !isFinite(saleEnd);
    const cb = $("#sale-code");
    if (cb) {
      cb.hidden = !SALE.code;
      if (SALE.code) { $("b", cb).textContent = SALE.code; cb.onclick = () => copyFeedback(null, SALE.code, "Copied code " + SALE.code); }
    }
  }

  function renderPackages() {
    const list = $("#package-list"); if (!list) return;
    list.replaceChildren();
    PKGS.forEach((p, i) => {
      const price = salePrice(p.eur);
      const save = p.test ? 0 : Math.round((1 - (p.eur / p.shards) / basePer) * 100);
      // a little fan of crystals: more crystals for bigger packs, the middle one on top
      const fan = h("div", { class: "pkg-shards", "aria-hidden": "true" });
      const n = p.test ? 1 : Math.min(5, i + 1), offs = [];
      for (let k = 0; k < n; k++) offs.push(k - (n - 1) / 2);
      offs.sort((a, b) => Math.abs(b) - Math.abs(a)).forEach(o => {
        const ic = icon("shard");
        ic.style.setProperty("--r", (o * 17) + "deg");
        ic.style.setProperty("--y", (Math.abs(o) * 4) + "px");
        fan.append(ic);
      });
      const priceEl = saleOn
        ? h("div", { class: "pkg-price" }, h("s", { text: money(p.eur) }), h("b", { text: money(price) }), h("span", { class: "off", text: "-" + pctOff + "%" }))
        : h("div", { class: "pkg-price" }, h("b", { text: money(p.eur) }));
      const per = h("p", { class: "pkg-per" }, money(price / p.shards) + " per shard",
        save >= 5 ? h("span", { class: "save", title: "Per shard, compared with the " + (REAL[0] || PKGS[0]).name + " pack", text: "Save " + save + "%" }) : null);
      const note = saleOn
        ? h("p", { class: "pkg-note" }, "You save ", h("b", { text: money(p.eur - price) }), SALE.code ? " with code " + SALE.code : "", ".")
        : h("p", { class: "pkg-note", text: p.note || "" });
      const url = checkoutUrl(p);
      const btn = url
        ? h("a", { class: "btn buy", href: url, "data-pack": p.id }, icon("lock"), "Buy for " + money(price))
        : h("a", { class: "btn buy is-disabled", href: "#packages", "aria-disabled": "true" }, "Coming soon");
      list.append(h("article", {
        class: "pkg reveal" + (p.featured ? " featured" : "") + (saleOn ? " on-sale" : ""),
        style: "--d:" + i,
        "aria-label": `${p.name}: ${p.shards} Fallen Shards for ${money(price)}`
      },
        p.tag ? h("span", { class: "pkg-tag", text: p.tag }) : null,
        fan,
        h("div", { class: "pkg-count" }, h("b", { "data-count": p.shards, text: revealIO ? "0" : String(p.shards) }), h("span", { text: "Fallen Shards" })),
        h("h3", { class: "pkg-name", text: p.name }),
        priceEl, per, note, btn));
    });
    observeReveal(list);
  }

  /* ---------- cheapest pack combination for N shards ---------- */
  function bestCombo(need) {
    if (need <= 0) return { cost: 0, shards: 0, items: [] };
    if (!BUYABLE.length) return null;
    const packs = BUYABLE, maxS = Math.max(...packs.map(p => p.shards)), cap = need + maxS;
    const INF = Infinity, cost = new Array(cap + 1).fill(INF), cnt = new Array(cap + 1).fill(0), from = new Array(cap + 1).fill(-1);
    const pc = packs.map(p => Math.round(salePrice(p.eur) * 100));
    cost[0] = 0;
    for (let s = 1; s <= cap; s++) {
      for (let j = 0; j < packs.length; j++) {
        const prev = s - packs[j].shards;
        if (prev < 0 || cost[prev] === INF) continue;
        const c = cost[prev] + pc[j], k = cnt[prev] + 1;
        if (c < cost[s] || (c === cost[s] && k < cnt[s])) { cost[s] = c; cnt[s] = k; from[s] = j; }
      }
    }
    let best = -1;
    for (let s = need; s <= cap; s++) {
      if (cost[s] === INF) continue;
      if (best < 0 || cost[s] < cost[best] || (cost[s] === cost[best] && cnt[s] <= cnt[best])) best = s;
    }
    if (best < 0) return null;
    const counts = new Map();
    for (let s = best; s > 0; s -= packs[from[s]].shards) counts.set(from[s], (counts.get(from[s]) || 0) + 1);
    const items = [...counts.entries()].sort((a, b) => packs[b[0]].shards - packs[a[0]].shards).map(([j, n]) => ({ p: packs[j], n }));
    return { cost: cost[best], shards: best, items };
  }
  const comboText = c => c.items.map(({ p, n }) => (n > 1 ? n + "× " : "") + p.name).join(" + ");

  /* =================================================================
     SHOP GUIDE (ranks, plushies, enchants, commands) + PLANNER
     ================================================================= */
  const CAT = C.CATALOG || {};
  const TYPES = { ranks: "Rank", plushies: "Plushie", enchants: "Enchant book", perks: "Command" };
  const PLUSH_COLORS = { slime: "#7ED957", small_tropical_fish: "#FF9F43", pufferfish: "#F6D743", white_splotched_rabbit: "#E9E1D2", magma_cube: "#FF5A1F", allay: "#5BC8F5", axolotl: "#FF8FC8", camel: "#E3B26B", enderman: "#B36BFF", bee: "#FFC93C", bat: "#9B7B62", red_fox: "#FF7A2F", glow_squid: "#3FE0C5", white_fox: "#DDE8F0", dragon: "#9D4DFF", warden: "#1FA3A3" };
  const rankById = id => (CAT.ranks || []).find(r => r.id === id);
  const findItem = (type, id) => { const it = (CAT[type] || []).find(x => x.id === id); return it && it.shards > 0 && !it.exclusive ? it : null; };

  let plan = (ls.get("fmc-plan", []) || []).filter(x => x && findItem(x.type, x.id));
  let have = Math.max(0, parseInt(ls.get("fmc-have", 0), 10) || 0);
  const inPlan = (t, id) => plan.some(x => x.type === t && x.id === id);
  let catTabs = null;

  function addBtn(type, id, label) {
    const on = inPlan(type, id);
    const b = h("button", { class: "add-btn", type: "button", "data-type": type, "data-id": id, "data-label": label, "aria-pressed": String(on), title: "Add to the shard planner" },
      icon(on ? "check" : "plus"), h("span", { text: on ? "Added" : "Add" }));
    b.addEventListener("click", () => togglePlan(type, id, label));
    return b;
  }
  function syncAddButtons() {
    $$(".add-btn").forEach(b => {
      const on = inPlan(b.dataset.type, b.dataset.id);
      b.setAttribute("aria-pressed", String(on));
      $("use", b).setAttribute("href", on ? "#i-check" : "#i-plus");
      $("span", b).textContent = on ? "Added" : "Add";
    });
  }
  const priceTag = n => h("span", { class: "price-tag", title: n + " Fallen Shards" }, icon("shard"), String(n));
  function exclBadge(rankId) {
    const r = rankById(rankId), name = r ? r.name : rankId;
    return h("button", { class: "excl", type: "button", style: "--c:" + ((r && r.color) || "var(--accent)"), title: "Comes with the " + name + " rank", onclick: () => showRank(rankId) }, icon("crown"), "With " + name);
  }
  function showRank(id) {
    if (catTabs) catTabs.select("ct-ranks");
    const el = $("#rank-" + id); if (!el) return;
    el.classList.add("in");
    el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
  }

  function renderCatalog() {
    const ranks = $("#rank-list");
    if (ranks) {
      ranks.replaceChildren();
      (CAT.ranks || []).forEach((r, i) => {
        const combo = bestCombo(r.shards);
        ranks.append(h("article", { class: "rank reveal" + (r.featured ? " featured" : ""), id: "rank-" + r.id, style: `--c:${r.color || "#ff7a1a"};--d:${i}` },
          h("div", { class: "rank-top" },
            h("span", { class: "rank-badge" }, icon("crown")),
            h("div", null, h("h3", { text: r.name }), h("p", { text: "Lasts the whole season" }))),
          h("p", { class: "rank-tagline", text: r.tagline || "" }),
          h("ul", null, (r.perks || []).map(t => h("li", null, icon("check"), h("span", { text: t })))),
          h("div", { class: "rank-foot" },
            h("div", { class: "rank-price" }, priceTag(r.shards), combo && combo.cost ? h("small", { text: `≈ ${money(combo.cost / 100)} (${comboText(combo)})` }) : null),
            addBtn("ranks", r.id, r.name + " rank"))));
      });
    }
    const pl = $("#plush-list");
    if (pl) {
      pl.replaceChildren();
      (CAT.plushies || []).forEach(p => {
        pl.append(h("article", { class: "plush reveal", style: "--c:" + (p.color || PLUSH_COLORS[p.id] || "#ff9a3c") },
          p.isNew ? h("span", { class: "new-badge", text: "New" }) : null,
          h("img", { src: p.img || `img/plushies/${p.id}.webp`, alt: p.name + " plushie", width: 240, height: 240, loading: "lazy", decoding: "async", onerror: function () { this.style.visibility = "hidden"; } }),
          h("h3", { text: p.name }),
          h("div", { class: "row" }, p.exclusive ? exclBadge(p.exclusive) : [priceTag(p.shards), addBtn("plushies", p.id, p.name + " plushie")])));
      });
    }
    const en = $("#ench-list");
    if (en) {
      en.replaceChildren();
      (CAT.enchants || []).forEach((e, i) => {
        en.append(h("article", { class: "ench reveal", style: `--c:${e.color || "#a45bff"};--gd:${(i * .45) % 3}s` },
          h("div", { class: "ench-top" },
            h("span", { class: "book" }, icon("book")),
            h("div", null, h("h3", { text: e.name }), h("span", { class: "ench-item", text: e.item || "" }))),
          h("p", { text: e.text || "" }),
          h("div", { class: "card-foot" }, e.exclusive ? exclBadge(e.exclusive) : [priceTag(e.shards), addBtn("enchants", e.id, e.name + " book")])));
      });
    }
    const pk = $("#perk-list");
    if (pk) {
      pk.replaceChildren();
      (CAT.perks || []).forEach(p => {
        pk.append(h("article", { class: "perk reveal" },
          h("div", { class: "perk-top" }, h("span", { class: "term" }, icon("term")), h("h3", { text: p.name })),
          h("p", { text: p.text || "" }),
          h("div", { class: "card-foot" }, p.exclusive ? exclBadge(p.exclusive) : [priceTag(p.shards), addBtn("perks", p.id, p.name)])));
      });
    }
    $$(".cat-panel:not([hidden])").forEach(observeReveal);
  }

  function savePlan() { ls.set("fmc-plan", plan); ls.set("fmc-have", have); }
  function bumpFab() {
    const f = $("#planner-fab"); if (!f || reduceMotion) return;
    f.classList.remove("bump"); void f.offsetWidth; f.classList.add("bump");
  }
  function togglePlan(type, id, label) {
    if (inPlan(type, id)) {
      plan = plan.filter(x => !(x.type === type && x.id === id));
      toast("Removed " + label + " from the planner");
    } else {
      let extra = "";
      if (type === "ranks") { // you only ever hold one rank
        const old = plan.find(x => x.type === "ranks");
        if (old) { plan = plan.filter(x => x.type !== "ranks"); extra = ` (instead of ${findItem("ranks", old.id).name})`; }
      }
      plan.push({ type, id });
      toast("Added " + label + extra);
      bumpFab();
    }
    savePlan(); renderPlanner(); syncAddButtons();
  }

  function renderPlanner() {
    const fab = $("#planner-fab"), ul = $("#plan-items");
    if (!fab || !ul) return;
    const total = plan.reduce((s, x) => s + findItem(x.type, x.id).shards, 0), n = plan.length;
    fab.hidden = n === 0;
    D.body.classList.toggle("has-plan", n > 0);
    $("#fab-text").textContent = n ? `Planner · ${total} shards` : "Planner";
    $("#fab-count").textContent = String(n);
    ul.replaceChildren();
    if (!n) ul.append(h("li", { class: "plan-empty", text: "Nothing here yet. Press Add on a rank, plushie, enchant or command." }));
    plan.forEach(x => {
      const it = findItem(x.type, x.id);
      ul.append(h("li", null,
        h("div", null, h("small", { text: TYPES[x.type] }), h("b", { text: it.name })),
        priceTag(it.shards),
        h("button", { class: "icon-btn", type: "button", "aria-label": "Remove " + it.name, onclick: () => togglePlan(x.type, x.id, it.name) }, icon("x"))));
    });
    const need = Math.max(0, total - have);
    $("#plan-need").textContent = need + (need === 1 ? " shard" : " shards");
    const best = $("#plan-best"), packs = $("#plan-packs");
    best.replaceChildren(); packs.replaceChildren();
    if (!n) return;
    if (need === 0) { best.append("You already have enough. Open ", h("code", { text: "/store" }), " in game."); return; }
    const combo = bestCombo(need);
    if (!combo) { best.textContent = "No packages are on sale right now."; return; }
    best.append("Cheapest way: ", h("strong", { text: money(combo.cost / 100) }), ` for ${combo.shards} shards` + (combo.shards > need ? ` (${combo.shards - need} left over)` : "") + ".");
    combo.items.forEach(({ p, n: k }) => {
      const url = checkoutUrl(p);
      packs.append(h("div", { class: "plan-pack" },
        h("div", null, h("span", { text: (k > 1 ? k + "× " : "") + p.name }), h("small", { text: `${p.shards * k} shards · ${money(salePrice(p.eur) * k)}` })),
        url ? h("a", { class: "btn btn-sm", href: url, "data-pack": p.id }, k > 1 ? "Buy one" : "Buy") : null));
    });
  }

  let lastFocus = null;
  function openPlanner() {
    const p = $("#planner"); if (!p) return;
    lastFocus = D.activeElement;
    p.hidden = false; $("#scrim").hidden = false;
    D.body.style.overflow = "hidden";
    $("#planner-fab").setAttribute("aria-expanded", "true");
    $("#planner-close").focus();
  }
  function closePlanner() {
    const p = $("#planner"); if (!p || p.hidden) return;
    p.hidden = true; $("#scrim").hidden = true;
    D.body.style.overflow = "";
    $("#planner-fab").setAttribute("aria-expanded", "false");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  run("shop", () => {
    renderSaleBar();
    renderPackages();
    renderCatalog();
    catTabs = setupTabs($(".cat-tabs"));
    const hashTab = { "#ranks": "ct-ranks", "#plushies": "ct-plushies", "#enchants": "ct-enchants", "#commands": "ct-perks" }[location.hash];
    if (hashTab && catTabs) { catTabs.select(hashTab); $("#spend").scrollIntoView(); }
  });

  run("planner", () => {
    const fab = $("#planner-fab"); if (!fab) return;
    renderPlanner();
    fab.setAttribute("aria-expanded", "false");
    fab.addEventListener("click", openPlanner);
    $("#planner-close").addEventListener("click", closePlanner);
    $("#scrim").addEventListener("click", closePlanner);
    const hv = $("#plan-have");
    hv.value = String(have);
    hv.addEventListener("input", () => { have = Math.min(100000, Math.max(0, parseInt(hv.value, 10) || 0)); savePlan(); renderPlanner(); });
    $("#plan-clear").addEventListener("click", () => { plan = []; savePlan(); renderPlanner(); syncAddButtons(); closePlanner(); toast("Planner cleared"); });
  });

  /* ---------- before-you-pay check ---------- */
  run("checkout", () => {
    const dlg = $("#checkout-modal");
    if (!dlg || typeof dlg.showModal !== "function") return;
    D.addEventListener("click", e => {
      const a = e.target.closest("a[data-pack]");
      if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button) return;
      if (!C.CONFIRM_BEFORE_CHECKOUT || ls.get("fmc-skip-confirm", false)) return;
      const p = PKGS.find(x => x.id === a.dataset.pack);
      if (!p || !p.link) return;
      e.preventDefault();
      const price = salePrice(p.eur);
      $("#co-title").textContent = `${p.name} · ${p.shards} Fallen Shards`;
      $("#co-sub").textContent = saleOn ? `${money(price)} instead of ${money(p.eur)} · one-time payment` : `${money(p.eur)} · one-time payment`;
      $("#co-wipe").textContent = isFinite(endMs) && Date.now() < endMs
        ? `Shards, ranks and items (except cosmetics) are wiped when ${seasonName} ends on ${fmtDate.format(endMs)}.`
        : "Shards, ranks and items (except cosmetics) are wiped at the end of each season.";
      const code = $("#co-code");
      if (saleOn && SALE.code) {
        code.hidden = false;
        code.replaceChildren("Code ", h("b", { text: SALE.code }), " is filled in for you on the Stripe page. If you do not see it, press “Add promotion code” and type it.");
      } else code.hidden = true;
      $("#co-go").href = checkoutUrl(p);
      $("#co-skip").checked = false;
      closePlanner();
      dlg.showModal();
    });
    $("#co-go").addEventListener("click", () => { if ($("#co-skip").checked) ls.set("fmc-skip-confirm", true); dlg.close(); });
    dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
  });

  /* ---------- one clock for everything that counts down ---------- */
  run("ticker", () => {
    const tick = () => {
      const now = Date.now();
      seasonTick(now);
      const on = saleActive(now);
      if (on !== saleOn) { saleOn = on; renderSaleBar(); renderPackages(); renderCatalog(); syncAddButtons(); renderPlanner(); }
      const left = $("#sale-left");
      if (saleOn && left && isFinite(saleEnd)) left.textContent = fmtLeft(saleEnd - now);
    };
    tick();
    setInterval(tick, 1000);
  });

  /* ---------- FAQ: smooth open/close ---------- */
  run("faq", () => {
    $$(".faq details").forEach(d => {
      const sum = $("summary", d), body = $("div", d);
      if (!sum || !body || reduceMotion || !body.animate) return;
      sum.addEventListener("click", e => {
        e.preventDefault();
        if (d._anim) d._anim.cancel();
        if (d.open) {
          d._anim = body.animate([{ height: body.offsetHeight + "px", opacity: 1 }, { height: "0px", opacity: 0 }], { duration: 220, easing: "ease-in" });
          d._anim.onfinish = () => { d.open = false; d._anim = null; };
        } else {
          d.open = true;
          d._anim = body.animate([{ height: "0px", opacity: 0 }, { height: body.offsetHeight + "px", opacity: 1 }], { duration: 300, easing: "cubic-bezier(.2,.8,.2,1)" });
          d._anim.onfinish = () => { d._anim = null; };
        }
      });
    });
  });

  /* ---------- hero: rising embers + logo tilt ---------- */
  run("embers", () => {
    const cv = $("#hero-fx");
    if (!cv) return;
    if (reduceMotion || isWinter || !cv.getContext) { cv.hidden = true; return; }
    const ctx = cv.getContext("2d");
    const sprite = D.createElement("canvas"); sprite.width = sprite.height = 64;
    const sg = sprite.getContext("2d"), grad = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,245,200,1)"); grad.addColorStop(.25, "rgba(255,170,60,.9)"); grad.addColorStop(.6, "rgba(255,90,20,.25)"); grad.addColorStop(1, "rgba(255,60,0,0)");
    sg.fillStyle = grad; sg.fillRect(0, 0, 64, 64);
    let w = 0, ht = 0, parts = [], raf = 0, visible = true;
    const spawn = any => ({ x: Math.random() * w, y: any ? Math.random() * ht : ht + 10, r: 1.5 + Math.random() * 4.5, vy: .3 + Math.random() * .9, vx: (Math.random() - .5) * .25, ph: Math.random() * 6.28, sw: .2 + Math.random() * .5 });
    function resize() {
      const dpr = Math.min(2, devicePixelRatio || 1);
      w = cv.clientWidth; ht = cv.clientHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(ht * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(70, w * ht / 15000));
      while (parts.length < n) parts.push(spawn(true));
      parts.length = n;
    }
    function frame() {
      raf = 0;
      if (!visible || D.hidden) return;
      ctx.clearRect(0, 0, w, ht);
      const light = root.dataset.theme === "light";
      ctx.globalCompositeOperation = light ? "source-over" : "lighter";
      for (const p of parts) {
        p.ph += .025;
        p.x += p.vx + Math.sin(p.ph) * p.sw;
        p.y -= p.vy;
        if (p.y < -12 || p.x < -20 || p.x > w + 20) Object.assign(p, spawn(false));
        const fade = Math.min(1, p.y / (ht * .45));
        ctx.globalAlpha = Math.max(0, (.5 + .4 * Math.sin(p.ph * 3)) * fade * (light ? .55 : 1));
        const s = p.r * 4;
        ctx.drawImage(sprite, p.x - s / 2, p.y - s / 2, s, s);
      }
      raf = requestAnimationFrame(frame);
    }
    const start = () => { if (!raf) raf = requestAnimationFrame(frame); };
    resize(); start();
    addEventListener("resize", () => { resize(); start(); });
    D.addEventListener("visibilitychange", start);
    if ("IntersectionObserver" in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; start(); }).observe(cv.parentElement);
  });

  run("tilt", () => {
    const art = $(".logo-art"), hero = $(".hero");
    if (!art || !hero || !finePointer || reduceMotion) return;
    hero.addEventListener("pointermove", e => {
      const r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      art.style.transform = `rotateY(${(x * 16).toFixed(2)}deg) rotateX(${(-y * 12).toFixed(2)}deg)`;
    });
    hero.addEventListener("pointerleave", () => { art.style.transform = ""; });
  });

  /* ---------- keyboard, footer year, reveal ---------- */
  D.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (D.body.classList.contains("menu-open")) setMenu(false);
    closePlanner();
  });
  run("year", () => $$(".year").forEach(el => { el.textContent = new Date().getFullYear(); }));
  run("reveal", () => observeReveal(D));

  // let the Christmas script (winter.js) reuse a few helpers
  window.FALLEN_UI = { toast, h, icon, fmtDate };
})();
