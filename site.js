(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FX_KEY = "hoh-fx";
  var fxOn = !document.documentElement.classList.contains("fx-off");
  var mast = document.querySelector(".mast");
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".nav");
  var hero = document.querySelector(".hero");
  var fxBtn = document.querySelector(".fx-toggle");
  var engines = [];

  function setFx(on, persist) {
    fxOn = !!on;
    document.documentElement.classList.toggle("fx-off", !fxOn);
    document.documentElement.classList.toggle("fx-on", fxOn);
    if (fxBtn) {
      fxBtn.setAttribute("aria-pressed", fxOn ? "true" : "false");
      fxBtn.setAttribute("aria-label", fxOn ? "Turn graphics and animation off" : "Turn graphics and animation on");
      fxBtn.title = fxOn ? "Graphics on. Click to pause." : "Graphics off. Click to resume.";
    }
    if (persist) { try { localStorage.setItem(FX_KEY, fxOn ? "on" : "off"); } catch (e) {} }
    engines.forEach(function (en) { if (fxOn) en.start(); else en.stop(); });
  }
  if (fxBtn) fxBtn.addEventListener("click", function () { setFx(!fxOn, true); });

  function onScroll() { if (mast) mast.classList.toggle("is-scrolled", window.scrollY > 24); }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  function markReady() { if (hero) hero.classList.add("is-ready"); }
  requestAnimationFrame(function () { requestAnimationFrame(markReady); });

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.textContent = open ? "Close" : "Menu";
    });
    nav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.textContent = "Menu";
      });
    });
  }

  function lookbook() {
  /* ── r13 lookbook choreography: reveals, split headlines, parallax, sparkle, flips, tabs ── */
  var motionOK = function () { return fxOn && !reduce; };
  // split headlines into word masks
  document.querySelectorAll("[data-split]").forEach(function (h) {
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var w = document.createElement("span"); w.className = "w";
            var inner = document.createElement("span"); inner.textContent = p; inner.style.setProperty("--i", i++);
            w.appendChild(inner); frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n);
      });
    })(h);
  });
  // stagger siblings that share a parent
  var revealEls = document.querySelectorAll("[data-reveal],[data-split]");
  var groups = new Map();
  revealEls.forEach(function (el) {
    if (!el.hasAttribute("data-reveal")) return;
    var k = el.parentNode, n = groups.get(k) || 0;
    if (/^(LI|FIGURE|BUTTON|ARTICLE)$/.test(el.tagName)) { el.style.setProperty("--i", n); groups.set(k, n + 1); }
  });
  function countUp(el) {
    var end = +el.getAttribute("data-count"), t0 = null;
    if (!motionOK()) { el.textContent = end; return; }
    function step(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / 1400); el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); }
    el.textContent = "0"; requestAnimationFrame(step);
  }
  function reveal(el) {
    el.classList.add("is-in");
    el.querySelectorAll && el.querySelectorAll("[data-count]").forEach(countUp);
  }
  if (!("IntersectionObserver" in window)) {
    revealEls.forEach(reveal);
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.14, rootMargin: "0px 0px -8% 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
    // live sections: only animate sparkles where the reader is
    var lio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle("is-live", e.isIntersecting); });
    }, { rootMargin: "10% 0px" });
    document.querySelectorAll("section.ch").forEach(function (s) { lio.observe(s); });
  }
  // parallax depth on plates
  var parEls = Array.prototype.slice.call(document.querySelectorAll("[data-par]"));
  var parTick = false;
  function parallax() {
    parTick = false;
    var vh = window.innerHeight;
    parEls.forEach(function (el) {
      if (!motionOK()) { el.style.removeProperty("--py"); return; }
      var r = el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      var c = (r.top + r.height / 2 - vh / 2);
      el.style.setProperty("--py", (c * parseFloat(el.getAttribute("data-par"))).toFixed(1) + "px");
    });
  }
  function onParScroll() { if (!parTick) { parTick = true; requestAnimationFrame(parallax); } }
  window.addEventListener("scroll", onParScroll, { passive: true });
  window.addEventListener("resize", onParScroll);
  engines.push({ start: onParScroll, stop: parallax });
  // flip cards
  document.querySelectorAll(".flip").forEach(function (b) {
    b.addEventListener("click", function () {
      var on = b.classList.toggle("is-flipped");
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  });
  // generic tabs (split-flip + pipeline)
  function tabs(tabSel, root, onChange) {
    var ts = Array.prototype.slice.call(root.querySelectorAll(tabSel));
    function select(i, focus) {
      ts.forEach(function (t, j) {
        var on = i === j, pane = document.getElementById(t.getAttribute("aria-controls"));
        t.classList.toggle("is-on", on); t.setAttribute("aria-selected", on ? "true" : "false"); t.tabIndex = on ? 0 : -1;
        if (pane) pane.classList.toggle("is-on", on);
      });
      if (focus) ts[i].focus();
      if (onChange) onChange(i, ts[i]);
    }
    ts.forEach(function (t, i) {
      t.addEventListener("click", function () { select(i); });
      t.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault(); select((i + (e.key === "ArrowRight" ? 1 : ts.length - 1)) % ts.length, true);
        }
      });
    });
    return select;
  }
  var split = document.querySelector("[data-split-flip]");
  if (split) tabs(".split__tab", split, function (i) { split.setAttribute("data-on", i); });
  // r17 journey: everything is visible; a scroll-linked progress only highlights steps already on the page
  var journey = document.getElementById("paths");
  if (journey && "IntersectionObserver" in window) {
    var steps = journey.querySelectorAll(".flow__step, .pcard");
    var sio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) e.target.classList.add("is-lit"); });
    }, { rootMargin: "0px 0px -18% 0px", threshold: 0.2 });
    for (var si = 0; si < steps.length; si++) sio.observe(steps[si]);
  }
  // rose-gold card tilt
  var card = document.querySelector("[data-tilt] .card3d__in");
  if (card && window.matchMedia("(hover: hover)").matches) {
    var host = card.parentNode;
    host.addEventListener("pointermove", function (e) {
      if (!motionOK()) return;
      var r = host.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty("--ry", (x * 18).toFixed(2) + "deg"); card.style.setProperty("--rx", (-y * 14).toFixed(2) + "deg");
      card.style.setProperty("--sx", (x * 80).toFixed(1) + "%");
    });
    host.addEventListener("pointerleave", function () { ["--rx", "--ry", "--sx"].forEach(function (p) { card.style.removeProperty(p); }); });
  }

  }
  (window.requestIdleCallback || function (f) { return setTimeout(f, 200); })(lookbook, { timeout: 1800 });

  function rnd(a, b) { return a + Math.random() * (b - a); }
  var glowCache = {};
  function glow(col) {
    if (glowCache[col]) return glowCache[col];
    var g = document.createElement("canvas"); g.width = g.height = 64;
    var x = g.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(" + col + ",1)"); gr.addColorStop(0.35, "rgba(" + col + ",.45)"); gr.addColorStop(1, "rgba(" + col + ",0)");
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    return (glowCache[col] = g);
  }
  function fit(cv, maxDpr) {
    var dpr = Math.min(window.devicePixelRatio || 1, maxDpr || 1.75);
    var w = cv.clientWidth, h = cv.clientHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w: w, h: h, ctx: ctx };
  }
  function engine(drawFn, isVisible, fps) {
    var raf = 0, last = 0, on = false, step = 1000 / (fps || 60);
    function loop(t) {
      raf = requestAnimationFrame(loop);
      if (document.visibilityState === "hidden" || (isVisible && !isVisible())) return;
      if (t - last < step - 2) return;
      var dt = Math.min(64, last ? t - last : 16); last = t;
      drawFn(t, dt);
    }
    var en = {
      start: function () { if (on) return; on = true; last = 0; raf = requestAnimationFrame(loop); },
      stop: function () { on = false; cancelAnimationFrame(raf); raf = 0; if (en.clear) en.clear(); }
    };
    engines.push(en);
    return en;
  }
  var heroVisible = function () { if (!hero) return false; var r = hero.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight; };

  /* ── Hero sky: stars + soft aurora drift + three-depth snowfall (over the plate, under the type) ── */
  function initSky() {
    var cv = document.querySelector(".hero__sky");
    if (!cv || !cv.getContext) return;
    var S, stars = [], flakes = [];
    function build() {
      S = fit(cv, window.innerWidth < 700 ? 1 : 1.25);
      var mobile = S.w < 700;
      stars = []; flakes = [];
      var plate = document.querySelector(".hero__plate");
      var skyBottom = plate ? (plate.offsetTop + plate.offsetHeight * 0.3) : S.h * 0.5;
      var n = mobile ? 70 : 170, i;
      for (i = 0; i < n; i++) stars.push({ x: Math.random() * S.w, y: Math.pow(Math.random(), 1.35) * skyBottom, r: rnd(0.35, Math.random() < 0.08 ? 1.25 : 0.8), p: Math.random() * 6.28, s: rnd(0.4, 1.4) });
      var m = mobile ? 55 : 140;
      for (i = 0; i < m; i++) flakes.push(newFlake(true));
    }
    function newFlake(any) {
      var z = Math.random();
      return { x: Math.random() * S.w, y: any ? Math.random() * S.h : -8, z: z, r: 0.5 + z * z * 2.1, v: 12 + z * 34, sw: Math.random() * 6.28, a: 0.25 + z * 0.55 };
    }
    var en = engine(function (t, dt) {
      var c = S.ctx, i;
      c.clearRect(0, 0, S.w, S.h);
      for (i = 0; i < stars.length; i++) {
        var st = stars[i];
        var a = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 0.001 * st.s + st.p));
        c.globalAlpha = a; c.fillStyle = "#f6ece2";
        c.beginPath(); c.arc(st.x, st.y, st.r, 0, 6.283); c.fill();
      }
      /* aurora veil · faint, slow, believable */
      var ax = S.w * (0.62 + 0.06 * Math.sin(t * 0.00006));
      var g = c.createRadialGradient(ax, S.h * 0.16, 0, ax, S.h * 0.16, S.w * 0.42);
      var pulse = 0.05 + 0.025 * Math.sin(t * 0.00031);
      g.addColorStop(0, "rgba(150,220,190," + pulse + ")");
      g.addColorStop(0.45, "rgba(214,160,190," + (pulse * 0.6) + ")");
      g.addColorStop(1, "rgba(214,160,190,0)");
      c.globalAlpha = 1; c.fillStyle = g;
      c.save(); c.translate(ax, S.h * 0.16); c.scale(1, 0.32); c.translate(-ax, -S.h * 0.16);
      c.fillRect(0, 0, S.w, S.h); c.restore();
      var wind = Math.sin(t * 0.00018) * 10 + 6, flakeG = glow("251,246,241");
      c.fillStyle = "#fbf6f1";
      for (i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.v * dt / 1000; f.sw += dt * 0.0012;
        f.x += (wind * (0.4 + f.z) + Math.sin(f.sw) * 7) * dt / 1000;
        if (f.y > S.h + 6 || f.x > S.w + 10 || f.x < -10) { flakes[i] = newFlake(false); continue; }
        c.globalAlpha = f.a;
        if (f.r > 1.7) { c.drawImage(flakeG, f.x - f.r * 2, f.y - f.r * 2, f.r * 4, f.r * 4); } else { c.beginPath(); c.arc(f.x, f.y, f.r, 0, 6.283); c.fill(); }
      }
      c.globalAlpha = 1;
    }, heroVisible, window.innerWidth < 700 ? 24 : 50);
    en.clear = function () { if (S) S.ctx.clearRect(0, 0, S.w, S.h); };
    build();
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(build, 180); });
    if (fxOn) en.start();
  }

  /* ── Hero life: living windows, lake shimmer, torchlight ski descent to the fire, Santa on the lake ── */
  function initLife() {
    var cv = document.querySelector(".hero__life");
    var img = document.querySelector(".hero__img");
    if (!cv || !cv.getContext || !img) return;
    var WIN = [[0.376,0.371],[0.402,0.369],[0.346,0.373],[0.318,0.378],[0.237,0.386],[0.252,0.537],[0.27,0.553],[0.23,0.561],[0.486,0.564],[0.552,0.578],[0.82,0.54],[0.907,0.58],[0.804,0.596],[0.284,0.68],[0.052,0.684],[0.202,0.69],[0.193,0.7],[0.385,0.715],[0.39,0.729],[0.455,0.72],[0.551,0.733],[0.633,0.73],[0.038,0.736],[0.063,0.74],[0.094,0.73],[0.267,0.748],[0.18,0.755],[0.207,0.762],[0.222,0.76],[0.257,0.762],[0.355,0.788],[0.386,0.787],[0.402,0.795],[0.424,0.798],[0.53,0.805],[0.559,0.82],[0.579,0.818],[0.593,0.817],[0.613,0.82],[0.632,0.812]];
    var SKI = [[0.905,0.381],[0.892,0.389],[0.884,0.397],[0.871,0.404],[0.862,0.412],[0.85,0.418],[0.842,0.424]];
    var FIRE = [0.836, 0.428];
    var S, map, wins = [], torches = [], santa = null, wake = [], sprites = {}, glints = [];
    function mapper() {
      var mobile = /estate-m/.test(img.currentSrc || "");
      var A = mobile ? 0.8 : 16 / 9, W = S.w, H = S.h, dw, dh, ox, oy;
      if (W / H > A) { dw = W; dh = W / A; ox = 0; oy = H - dh; } else { dh = H; dw = H * A; ox = (W - dw) / 2; oy = 0; }
      return function (u, v) {
        var x = mobile ? (u * 1920 - 528) / 864 : u;
        return [ox + x * dw, oy + v * dh];
      };
    }
    function load(src) { var im = new Image(); im.decoding = "async"; im.src = src; return im; }
    function build() {
      S = fit(cv, window.innerWidth < 700 ? 1.25 : 1.75); map = mapper();
      wins = WIN.map(function (p) { return { p: p, f: Math.random() * 6.28, s: rnd(0.6, 1.8), base: rnd(0.5, 1) }; });
      torches = []; for (var i = 0; i < 9; i++) torches.push({ k: -i * 0.055, up: false });
      glints = []; for (var j = 0; j < 46; j++) glints.push({ u: rnd(0.44, 0.98), v: rnd(0.445, 0.5), l: rnd(0.004, 0.016), p: Math.random() * 6.28, s: rnd(0.5, 1.5) });
      santa = { u: 0.52, dir: 1, hop: 0, nextHop: 6000 + Math.random() * 5000, spin: 0 };
      wake = [];
    }
    function pathAt(k) {
      k = Math.max(0, Math.min(0.9999, k)); var seg = k * (SKI.length - 1), i = Math.floor(seg), f = seg - i;
      return [SKI[i][0] + (SKI[i + 1][0] - SKI[i][0]) * f, SKI[i][1] + (SKI[i + 1][1] - SKI[i][1]) * f];
    }
    function soft(c, x, y, r, col, a) {
      c.globalAlpha = Math.max(0, Math.min(1, a)); c.drawImage(glow(col), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1;
    }
    var cycle = 0;
    var en = engine(function (t, dt) {
      var c = S.ctx, i, q, sc = S.w / 1440;
      c.clearRect(0, 0, S.w, S.h);
      c.globalCompositeOperation = "lighter";
      /* windows · a slow, candle-like breathing; one or two flicker now and then */
      for (i = 0; i < wins.length; i++) {
        var w = wins[i]; q = map(w.p[0], w.p[1]);
        var a = 0.05 + 0.07 * w.base * (0.6 + 0.4 * Math.sin(t * 0.0011 * w.s + w.f)) + (Math.random() < 0.004 ? 0.06 : 0);
        soft(c, q[0], q[1], 9 * Math.max(sc, 0.6), "255,196,128", a);
      }
      /* lake · slow moving glints on the dark water */
      for (i = 0; i < glints.length; i++) {
        var gl = glints[i]; gl.u += 0.0000025 * dt * gl.s; if (gl.u > 0.98) gl.u = 0.44;
        q = map(gl.u, gl.v); var len = gl.l * S.w * 0.5;
        var ga = 0.06 + 0.1 * (0.5 + 0.5 * Math.sin(t * 0.0016 * gl.s + gl.p));
        c.strokeStyle = "rgba(240,206,214," + ga + ")"; c.lineWidth = 0.8;
        c.beginPath(); c.moveTo(q[0] - len, q[1]); c.lineTo(q[0] + len, q[1]); c.stroke();
      }
      /* torchlight ski descent · far slope, down to the fire, back up the lift */
      cycle += dt;
      for (i = 0; i < torches.length; i++) {
        var tr = torches[i]; tr.k += dt / 26000;
        if (tr.k > 1.35) tr.k = -0.05;
        if (tr.k < 0) continue;
        var pt, alpha;
        if (tr.k <= 1) { pt = pathAt(tr.k); alpha = 0.75; }
        else if (tr.k < 1.12) { pt = [FIRE[0] + (i % 3 - 1) * 0.003, FIRE[1] + 0.001]; alpha = 0.35; }
        else { var b = (tr.k - 1.12) / 0.23; pt = pathAt(1 - b); pt = [pt[0] + 0.006, pt[1] - 0.002]; alpha = 0.18; }
        q = map(pt[0], pt[1]);
        soft(c, q[0], q[1], 4.2 * Math.max(sc, 0.7), "255,190,120", alpha * 0.55);
        c.fillStyle = "rgba(255,226,180," + alpha + ")"; c.beginPath(); c.arc(q[0], q[1], 0.8 * Math.max(sc, 0.8), 0, 6.283); c.fill();
      }
      q = map(FIRE[0], FIRE[1]);
      var fl = 0.32 + 0.12 * Math.sin(t * 0.012) + 0.08 * Math.sin(t * 0.031);
      soft(c, q[0], q[1], 14 * Math.max(sc, 0.7), "255,150,80", fl);
      soft(c, q[0], q[1], 3 * Math.max(sc, 0.7), "255,220,170", fl + 0.3);
      c.globalCompositeOperation = "source-over";
      /* Santa · tiny, distant, graded into the dusk, with wake and reflection */
      var sp = sprites.santa;
      if (sp && sp.complete && sp.naturalWidth) {
        santa.u += santa.dir * dt * 0.0000105;
        if (santa.u > 0.74) santa.dir = -1; if (santa.u < 0.47) santa.dir = 1;
        santa.nextHop -= dt;
        if (santa.nextHop < 0 && santa.hop <= 0) { santa.hop = 1; santa.nextHop = 7000 + Math.random() * 6000; }
        var lift = 0, rot = 0;
        if (santa.hop > 0) { santa.hop -= dt / 1300; var hp = 1 - Math.max(0, santa.hop); lift = Math.sin(hp * Math.PI); rot = hp * Math.PI * 2 * santa.dir; }
        q = map(santa.u, 0.469);
        var sw = 24 * Math.max(sc, 0.75), sh = sw * sp.naturalHeight / sp.naturalWidth;
        if (Math.random() < 0.5) wake.push({ x: q[0] - santa.dir * sw * 0.45, y: q[1] + 0.5, life: 1 });
        for (i = wake.length - 1; i >= 0; i--) {
          var wk = wake[i]; wk.life -= dt / 2200; if (wk.life <= 0) { wake.splice(i, 1); continue; }
          c.fillStyle = "rgba(236,224,232," + (wk.life * 0.22) + ")";
          c.fillRect(wk.x - (1 - wk.life) * 6, wk.y + (1 - wk.life) * 1.2, 1.2 + (1 - wk.life) * 10, 0.7);
        }
        c.save();
        c.translate(q[0], q[1] - lift * sh * 1.4);
        c.rotate(rot);
        c.scale(santa.dir, 1);
        c.filter = "saturate(.62) brightness(.78) contrast(.92)";
        c.globalAlpha = 0.9;
        c.drawImage(sp, -sw / 2, -sh, sw, sh);
        c.restore();
        /* reflection */
        c.save();
        c.translate(q[0], q[1] + lift * sh * 1.4);
        c.scale(santa.dir, -1);
        c.filter = "saturate(.5) brightness(.6) blur(.6px)";
        c.globalAlpha = 0.22;
        c.drawImage(sp, -sw / 2, -sh, sw, sh * 0.8);
        c.restore();
        c.filter = "none"; c.globalAlpha = 1;
        /* distance haze over him */
        c.fillStyle = "rgba(40,48,86,.18)"; c.fillRect(q[0] - sw * 0.6, q[1] - sh * 1.1 - lift * sh * 1.4, sw * 1.2, sh * 1.1);
      }
    }, heroVisible, window.innerWidth < 700 ? 24 : 30);
    en.clear = function () { if (S) S.ctx.clearRect(0, 0, S.w, S.h); };
    function boot() {
      build();
      sprites.santa = load("assets/img/sprites/santa-0.webp");
      if (fxOn) en.start();
    }
    if (img.complete) boot(); else img.addEventListener("load", boot, { once: true });
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(build, 180); });
  }

  /* ── Portico snow: settles on the garland and the pillar boughs; shakes off as you scroll ── */
  function initPortico() {
    var portico = document.getElementById("portico");
    var cv = portico && portico.querySelector(".portico__snow");
    if (!cv || !cv.getContext) return;
    var S, stuck = [], falling = [], cap = 260, pw = 118, bw = 300, sag = 30;
    function css(v, d) { var n = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(v)); return isNaN(n) ? d : n; }
    function build() {
      S = fit(cv, window.innerWidth < 700 ? 1 : 1.5);
      pw = css("--pw", 118); bw = css("--bw", 300); sag = css("--sag", 30);
      cap = S.w < 700 ? 120 : 260;
      stuck = []; falling = [];
    }
    function ledge(x) { var u = x / S.w * 100; var f = Math.max(0, 1 - Math.pow((u - 50) / 48, 2)); return sag * f - bw * 0.1 + bw * 0.06; }
    function spawn() {
      var r = Math.random(), x, y, target;
      if (r < 0.62) { x = Math.random() * S.w; y = -6; target = ledge(x) + Math.random() * bw * 0.07; }
      else {
        var left = Math.random() < 0.5; var sx = pw * (left ? 0.34 : 0.66);
        x = left ? sx - pw * 0.16 + rnd(-pw * 0.22, pw * 0.22) : S.w - (pw - sx) + pw * 0.16 + rnd(-pw * 0.22, pw * 0.22);
        if (S.w < 768) x = left ? rnd(0, pw * 0.45) : S.w - rnd(0, pw * 0.45);
        y = rnd(bw * 0.2, S.h * 0.5); target = y + rnd(30, S.h * 0.5);
      }
      falling.push({ x: x, y: y, ty: target, v: rnd(16, 34), r: rnd(0.7, 1.7), sw: Math.random() * 6.28, free: false });
    }
    var acc = 0;
    var en = engine(function (t, dt) {
      var c = S.ctx, i;
      c.clearRect(0, 0, S.w, S.h);
      acc += dt;
      if (acc > 140 && stuck.length + falling.length < cap) { acc = 0; spawn(); }
      c.fillStyle = "#fbf7f2";
      for (i = falling.length - 1; i >= 0; i--) {
        var f = falling[i];
        f.sw += dt * 0.002;
        f.x += Math.sin(f.sw) * 0.25 + (f.free ? f.vx * dt / 1000 : 0);
        f.y += (f.free ? f.vy : f.v) * dt / 1000;
        if (f.free) f.vy += 260 * dt / 1000;
        if (!f.free && f.y >= f.ty) { stuck.push({ x: f.x, y: f.ty, r: f.r * rnd(1, 1.5), a: rnd(0.65, 0.95) }); falling.splice(i, 1); continue; }
        if (f.y > S.h + 10) { falling.splice(i, 1); continue; }
        c.globalAlpha = f.free ? 0.8 : 0.7;
        c.beginPath(); c.arc(f.x, f.y, f.r, 0, 6.283); c.fill();
      }
      for (i = 0; i < stuck.length; i++) {
        var s = stuck[i]; c.globalAlpha = s.a;
        c.beginPath(); c.ellipse(s.x, s.y, s.r * 1.5, s.r * 0.9, 0, 0, 6.283); c.fill();
      }
      c.globalAlpha = 1;
    }, null, window.innerWidth < 700 ? 20 : 30);
    en.clear = function () { stuck.length = 0; falling.length = 0; if (S) S.ctx.clearRect(0, 0, S.w, S.h); };
    var lastY = window.scrollY, lastShake = 0;
    window.addEventListener("scroll", function () {
      var y = window.scrollY, d = Math.abs(y - lastY); lastY = y;
      if (!fxOn || d < 18) return;
      var now = performance.now();
      if (now - lastShake < 700) return;
      lastShake = now;
      portico.classList.remove("is-rustle"); void portico.offsetWidth; portico.classList.add("is-rustle");
      var n = Math.ceil(stuck.length * 0.7);
      for (var i = 0; i < n; i++) {
        var k = (Math.random() * stuck.length) | 0; var s = stuck.splice(k, 1)[0];
        if (s) falling.push({ x: s.x, y: s.y, ty: 1e9, vx: rnd(-26, 26), vy: rnd(-30, 10), r: s.r * 0.8, sw: Math.random() * 6.28, free: true });
      }
    }, { passive: true });
    build();
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(build, 180); });
    if (fxOn) en.start();
  }

  function idle(fn, ms) { setTimeout(function () { if ("requestIdleCallback" in window) requestIdleCallback(fn, { timeout: 600 }); else fn(); }, ms); }
  function arm() { idle(initLife, 400); idle(initSky, 900); idle(initPortico, 1400); }
  if (document.readyState === "complete") arm(); else window.addEventListener("load", arm);
  setFx(fxOn, false);
})();

(function () {
  "use strict";
  var INBOX = "inquiries@herownhouse.com";

  var form = document.getElementById("inquire-form");
  if (!form) return;

  var err = document.getElementById("form-err");
  var thanks = document.getElementById("form-thanks");
  var preview = document.getElementById("form-preview");
  var copyBtn = document.getElementById("copy-letter");
  var inviteInput = form.elements.namedItem("invite");

  try {
    var params = new URLSearchParams(window.location.search);
    var code = (params.get("invite") || params.get("code") || "").trim();
    if (code && inviteInput && !inviteInput.value) inviteInput.value = code;
  } catch (e) { /* ignore */ }

  function showError(msg) {
    if (!err) return;
    err.textContent = msg || "";
  }

  function selectedSpecialties() {
    var boxes = form.querySelectorAll('input[name="specialty"]:checked');
    var names = [];
    for (var i = 0; i < boxes.length; i++) names.push(boxes[i].value);
    return names;
  }

  function buildLetter(data) {
    var paths = {
      independent: "Opening Consulting (80% Her / 20% House). Pose help, setup, brand and name, marketing and advertising. No chatting, curating, directing, or trips in this phase.",
      house: "The Pride and the ladies' network, after the opening consulting phase (opening split 80% Her / 20% House; any later full-service arrangement set in writing).",
      education: "Education at my own pace, with tutoring, after the opening consulting phase (opening split 80% Her / 20% House).",
      semi: "Semi-signed and open to signing elsewhere, after the opening consulting phase (opening split 80% Her / 20% House).",
      "streaming-business": "Other Applicant (Streaming & Business Only, No Adult Content)"
    };
    var path = paths[data.path] || paths.independent;
    var specs = data.specialties && data.specialties.length
      ? data.specialties.join(", ")
      : "None selected, described in the letter";
    return [
      "Preferred name: " + data.name,
      "Email: " + data.email,
      data.city ? "City or region: " + data.city : null,
      data.invite ? "Invite code (reviewed on intake): " + data.invite : "Invite code: none",
      "Path: " + path,
      "Specialties: " + specs,
      "",
      data.letter,
      data.samples ? "\nSamples or notes:\n" + data.samples : null,
      "",
      "I confirm I am 18 or older.",
      "I understand this is an inquiry, not an offer of representation.",
      data.education ? "I would like to get my education one day (a diploma or GED, self-paced college, or a full degree), at my own pace." : null,
      data.pet ? "If I join The Pride and move in, I am an animal lover ready to care for a receptive pet (a cat, a dog, or a lizard)." : null
    ].filter(function (line) { return line !== null; }).join("\n");
  }

  function syncSpecialtyTrack() {
    var path = form.querySelector('input[name="path"]:checked');
    var picks = form.querySelector("fieldset.picks");
    var boxes = form.querySelectorAll('input[name="specialty"]');
    var isOther = !!(path && path.value === "streaming-business");
    var i;
    if (!picks) return;
    if (isOther) {
      for (i = 0; i < boxes.length; i++) {
        boxes[i].checked = false;
        boxes[i].disabled = true;
      }
      picks.classList.add("is-dimmed");
      picks.setAttribute("aria-disabled", "true");
    } else {
      for (i = 0; i < boxes.length; i++) boxes[i].disabled = false;
      picks.classList.remove("is-dimmed");
      picks.removeAttribute("aria-disabled");
    }
  }
  var pathRadios = form.querySelectorAll('input[name="path"]');
  for (var pi = 0; pi < pathRadios.length; pi++) {
    pathRadios[pi].addEventListener("change", syncSpecialtyTrack);
  }
  syncSpecialtyTrack();

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    showError("");

    var name = (form.elements.namedItem("name").value || "").trim();
    var email = (form.elements.namedItem("email").value || "").trim();
    var city = (form.elements.namedItem("city").value || "").trim();
    var invite = (inviteInput && inviteInput.value ? inviteInput.value : "").trim();
    var letter = (form.elements.namedItem("letter").value || "").trim();
    var samplesEl = form.elements.namedItem("samples");
    var samples = (samplesEl && samplesEl.value ? samplesEl.value : "").trim();
    var pathEl = form.querySelector('input[name="path"]:checked');
    var age = form.elements.namedItem("age");
    var notOffer = form.elements.namedItem("notOffer");
    var education = form.elements.namedItem("education");
    var pet = form.elements.namedItem("pet");
    var specialties = selectedSpecialties();

    if (!name) { showError("Please give a preferred name."); form.elements.namedItem("name").focus(); return; }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showError("Please give a valid email address."); form.elements.namedItem("email").focus(); return;
    }
    if (!pathEl) { showError("Please choose a path, or Other Applicant if you are applying with no adult content."); return; }
    if (letter.length < 40) {
      showError("Tell us a little more. A few sentences is plenty.");
      form.elements.namedItem("letter").focus(); return;
    }
    if (!age.checked) { showError("You must confirm you are 18 or older."); age.focus(); return; }
    if (!notOffer.checked) { showError("Please confirm you understand this is an inquiry, not an offer."); notOffer.focus(); return; }

    if (pathEl.value === "streaming-business") specialties = [];

    var body = buildLetter({
      name: name, email: email, city: city, invite: invite,
      letter: letter, samples: samples, path: pathEl.value, specialties: specialties,
      education: !!(education && education.checked), pet: !!(pet && pet.checked)
    });
    var subject = invite
      ? "HerOwnHouse invite: " + name
      : (pathEl.value === "house"
        ? "HerOwnHouse Pride inquiry: " + name
        : (pathEl.value === "streaming-business"
          ? "HerOwnHouse streaming & business inquiry: " + name
          : "HerOwnHouse inquiry: " + name));

    if (preview) preview.textContent = body;
    if (thanks) {
      thanks.classList.add("is-open");
      thanks.setAttribute("tabindex", "-1");
      thanks.focus();
    }
    window.location.href = "mailto:" + INBOX + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  });

  if (copyBtn && preview) {
    copyBtn.addEventListener("click", function () {
      var text = preview.textContent || "";
      if (!text) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          copyBtn.textContent = "Copied";
        }).catch(function () {
          copyBtn.textContent = "Select the letter to copy";
        });
      } else {
        copyBtn.textContent = "Select the letter to copy";
      }
    });
  }

})();
