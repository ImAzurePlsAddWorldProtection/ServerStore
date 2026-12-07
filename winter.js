/* ==========================================================
   FallenMC winter / Christmas effects
   - falling snow (dots + snowflakes, different sizes)
   - twinkling lights, snowy ground, "Christmas in X days" pill
   - small snow on/off button (remembers the choice)
   Remove the <script src="winter.js"> line to switch it all off.
   ========================================================== */
(function () {
  "use strict";

  var SNOWFLAKE_PATH = "M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M12 5l-2.2-2M12 5l2.2-2M12 19l-2.2 2M12 19l2.2 2" +
                       "M5.8 8.6L3.4 9.2M5.8 8.6L5.1 6.2M18.2 15.4l2.4-.6M18.2 15.4l.7 2.4" +
                       "M5.8 15.4l-2.4-.6M5.8 15.4l-.7 2.4M18.2 8.6l2.4.6M18.2 8.6l.7-2.4";
  function flakeIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="' + SNOWFLAKE_PATH + '"/></svg>';
  }

  /* ---------- decorations (lights + ground) ---------- */
  function addDecor() {
    var lights = document.createElement("div");
    lights.className = "xmas-lights";
    lights.setAttribute("aria-hidden", "true");
    document.body.insertBefore(lights, document.body.firstChild);

    var ground = document.createElement("div");
    ground.className = "xmas-ground";
    ground.setAttribute("aria-hidden", "true");
    document.body.appendChild(ground);
  }

  /* ---------- Christmas countdown pill (home page only) ---------- */
  function addPill() {
    var script = document.querySelector(".script");
    if (!script) return;
    var now = new Date();
    var xmas = new Date(now.getFullYear(), 11, 25);
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var days = Math.round((xmas - today) / 86400000);
    var text;
    if (days > 1) text = "Christmas in " + days + " days";
    else if (days === 1) text = "Christmas is tomorrow";
    else if (days === 0) text = "Merry Christmas!";
    else return;
    var pill = document.createElement("div");
    pill.className = "xmas-pill";
    pill.innerHTML = flakeIcon() + "<span></span>";
    pill.lastChild.textContent = text;
    script.parentNode.insertBefore(pill, script);
  }

  /* ---------- falling snow ---------- */
  var KEY = "fmc-snow";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function readPref() {
    try { var v = localStorage.getItem(KEY); if (v === "on" || v === "off") return v === "on"; } catch (e) {}
    return !reduce; // people who asked for less motion get snow off until they press the button
  }
  function savePref(on) { try { localStorage.setItem(KEY, on ? "on" : "off"); } catch (e) {} }

  var canvas, ctx, dpr = 1, W = 0, H = 0, flakes = [], sprites = null;
  var running = false, last = 0, rafId = 0, enabled = false;

  function makeSprite(kind, size, color) {
    var pad = Math.ceil(size * 0.6) + 3;
    var side = Math.ceil((size + pad * 2) * dpr);
    var c = document.createElement("canvas");
    c.width = c.height = side;
    var g = c.getContext("2d");
    var cx = side / 2, r = (size / 2) * dpr;
    g.shadowColor = "rgba(95,150,215,.95)";
    g.shadowBlur = Math.max(2, size * 0.45) * dpr;
    if (kind === "dot") {
      var grad = g.createRadialGradient(cx, cx, 0, cx, cx, r);
      grad.addColorStop(0, "#fff");
      grad.addColorStop(0.65, color);
      grad.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grad;
      g.beginPath(); g.arc(cx, cx, r, 0, Math.PI * 2); g.fill();
    } else {
      g.strokeStyle = color; g.lineCap = "round";
      g.lineWidth = Math.max(1.1, size * 0.085) * dpr;
      g.translate(cx, cx);
      for (var i = 0; i < 6; i++) {
        g.save(); g.rotate(i * Math.PI / 3);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r); g.stroke();
        var bl = [[0.55, 0.34], [0.8, 0.2]];
        for (var b = 0; b < bl.length; b++) {
          var y = -r * bl[b][0], l = r * bl[b][1];
          g.beginPath();
          g.moveTo(0, y); g.lineTo(-l * 0.8, y - l * 0.7);
          g.moveTo(0, y); g.lineTo(l * 0.8, y - l * 0.7);
          g.stroke();
        }
        g.restore();
      }
      g.beginPath(); g.arc(0, 0, Math.max(1, size * 0.07) * dpr, 0, Math.PI * 2);
      g.fillStyle = "#fff"; g.fill();
    }
    return { img: c, w: side / dpr, h: side / dpr };
  }

  function buildSprites() {
    sprites = { dot: [], flake: [] };
    [2.2, 3.2, 4.6, 6.5, 9].forEach(function (s) {
      sprites.dot.push({ size: s, a: makeSprite("dot", s, "#ffffff"), b: makeSprite("dot", s, "#cfe6ff") });
    });
    [9, 12, 15, 19, 24].forEach(function (s) {
      sprites.flake.push({ size: s, a: makeSprite("flake", s, "#ffffff"), b: makeSprite("flake", s, "#9fd0ff") });
    });
  }

  function rnd(a, b) { return a + Math.random() * (b - a); }

  function makeFlake(randomY) {
    var isFlake = Math.random() < 0.42;
    var set = isFlake ? sprites.flake : sprites.dot;
    // most particles are small, a few are big (nearer to the viewer)
    var idx = Math.min(set.length - 1, Math.floor(Math.pow(Math.random(), 1.4) * set.length));
    var entry = set[idx];
    var spr = Math.random() < (isFlake ? 0.5 : 0.7) ? entry.a : entry.b;
    var n = idx / (set.length - 1);
    return {
      spr: spr,
      x: rnd(0, W),
      y: randomY ? rnd(-20, H) : rnd(-60, -10),
      vy: rnd(22, 38) + entry.size * (isFlake ? 1.5 : 2.6) + n * 10,
      sway: rnd(8, 22) * (0.5 + n * 0.6),
      swayF: rnd(0.4, 1.1),
      phase: rnd(0, Math.PI * 2),
      rot: rnd(0, Math.PI * 2),
      rotV: isFlake ? rnd(-0.7, 0.7) : 0,
      alpha: 0.55 + n * 0.4 + (isFlake ? 0.05 : 0)
    };
  }

  function targetCount() {
    var n = Math.round((W * H) / 15000);
    var max = W < 640 ? 55 : 115;
    return Math.max(34, Math.min(max, n));
  }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    var oldW = W, oldH = H;
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildSprites();
    var want = targetCount();
    // keep the existing flakes, but re-point them at the new sprite set
    var old = flakes; flakes = [];
    for (var i = 0; i < want; i++) {
      var f = makeFlake(true);
      if (old[i] && oldW && oldH) { f.x = old[i].x / oldW * W; f.y = old[i].y / oldH * H; }
      flakes.push(f);
    }
    if (!running) draw(0);
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    var wind = Math.sin(t * 0.00018) * 14 + 5; // slow gust, drifts all flakes together
    var dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
    last = t;
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      if (running) {
        f.y += f.vy * dt;
        f.x += (wind + Math.cos(f.phase + t * 0.001 * f.swayF) * f.sway) * dt;
        f.rot += f.rotV * dt;
        if (f.y > H + 30) { var nf = makeFlake(false); nf.x = rnd(-20, W + 20); flakes[i] = f = nf; }
        if (f.x < -40) f.x = W + 30; else if (f.x > W + 40) f.x = -30;
      }
      ctx.globalAlpha = f.alpha;
      if (f.rotV) {
        ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot);
        ctx.drawImage(f.spr.img, -f.spr.w / 2, -f.spr.h / 2, f.spr.w, f.spr.h);
        ctx.restore();
      } else {
        ctx.drawImage(f.spr.img, f.x - f.spr.w / 2, f.y - f.spr.h / 2, f.spr.w, f.spr.h);
      }
    }
    ctx.globalAlpha = 1;
  }

  function frame(t) {
    if (!running) return;
    draw(t);
    rafId = requestAnimationFrame(frame);
  }
  function start() {
    if (running) return;
    running = true; last = 0;
    rafId = requestAnimationFrame(frame);
  }
  function stop() {
    running = false; cancelAnimationFrame(rafId);
  }
  function setSnow(on, save) {
    enabled = on;
    canvas.style.display = on ? "block" : "none";
    toggle.setAttribute("aria-pressed", on ? "true" : "false");
    toggle.title = on ? "Turn snow off" : "Turn snow on";
    if (on && !document.hidden) start(); else stop();
    if (save) savePref(on);
  }

  var toggle;
  function initSnow() {
    canvas = document.createElement("canvas");
    canvas.id = "snow-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    ctx = canvas.getContext("2d");
    if (!ctx) return;

    toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "snow-toggle";
    toggle.setAttribute("aria-label", "Falling snow");
    toggle.innerHTML = flakeIcon();
    toggle.addEventListener("click", function () { setSnow(!enabled, true); });
    document.body.appendChild(toggle);

    resize();
    var timer;
    window.addEventListener("resize", function () { clearTimeout(timer); timer = setTimeout(resize, 160); });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop(); else if (enabled) start();
    });
    setSnow(readPref(), false);
  }

  function init() { addDecor(); addPill(); initSnow(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
