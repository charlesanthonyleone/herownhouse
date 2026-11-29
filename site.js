(function () {
  "use strict";

  var INBOX = "inquiries@herownhouse.com";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FX_KEY = "hoh-fx";
  var fxOn = !document.documentElement.classList.contains("fx-off");
  var heroFxStart = null;
  var heroFxStop = null;

  var mast = document.querySelector(".mast");
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".nav");
  var hero = document.querySelector(".hero");
  var vista = document.querySelector(".hero__vista");
  var glow = document.querySelector(".hero__glow");
  var fxBtn = document.querySelector(".fx-toggle");

  function setFx(on, persist) {
    fxOn = !!on;
    document.documentElement.classList.toggle("fx-off", !fxOn);
    document.documentElement.classList.toggle("fx-on", fxOn);
    if (fxBtn) {
      fxBtn.setAttribute("aria-pressed", fxOn ? "true" : "false");
      fxBtn.setAttribute("aria-label", fxOn ? "Turn graphics and animation off" : "Turn graphics and animation on");
      fxBtn.title = fxOn ? "Graphics on — click to pause" : "Graphics off — click to resume";
    }
    if (persist) {
      try { localStorage.setItem(FX_KEY, fxOn ? "on" : "off"); } catch (e) {}
    }
    if (fxOn) {
      if (heroFxStart) heroFxStart();
      if (window.__hohFrameSnowStart) window.__hohFrameSnowStart();
    } else {
      if (heroFxStop) heroFxStop();
      if (window.__hohFrameSnowStop) window.__hohFrameSnowStop();
      if (vista) vista.style.transform = "";
      if (glow) glow.style.transform = "";
    }
  }
  if (fxBtn) {
    fxBtn.addEventListener("click", function () { setFx(!fxOn, true); });
    setFx(fxOn, false);
  }

  function onScroll() {
    if (mast) mast.classList.toggle("is-scrolled", window.scrollY > 12);
    if (!fxOn || !vista || !hero) return;
    var y = window.scrollY;
    var h = hero.offsetHeight || window.innerHeight;
    if (y < h * 1.25) {
      vista.style.transform = "translate3d(0," + (y * 0.22) + "px,0)";
      if (glow) glow.style.transform = "translate3d(0," + (y * 0.12) + "px,0)";
    }
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  function markReady() { if (hero) hero.classList.add("is-ready"); }
  if (document.readyState === "complete") setTimeout(markReady, 400);
  else window.addEventListener("load", function () { setTimeout(markReady, 400); });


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

  var mark = document.querySelector(".keymark");
  if (mark) mark.classList.add("is-live");

  var reveals = document.querySelectorAll(".reveal");
  if (reduce) {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  } else if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.14, rootMargin: "0px 0px -6% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* Rich snow, lamp-anchored bokeh, sparkles, hearts, rarer cinematic stars */
  var canvas = document.querySelector(".hero__fx");
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext("2d", { alpha: true });
    var far = [], mid = [], near = [], bokeh = [], sparkles = [], hearts = [];
    var running = true;
    var last = 0;

    /* Windows and lanterns in the r9 panoramic village */
    var LAMPS = [
      [0.10, 0.52, 0.06],
      [0.18, 0.50, 0.05],
      [0.14, 0.58, 0.04],
      [0.52, 0.66, 0.05],
      [0.58, 0.64, 0.04],
      [0.78, 0.60, 0.06],
      [0.88, 0.58, 0.05],
      [0.82, 0.68, 0.04],
      [0.62, 0.44, 0.05],
      [0.72, 0.42, 0.05]
    ];
    var CATCH = [
      [0.16, 0.52], [0.58, 0.64], [0.70, 0.44], [0.84, 0.58]
    ];
    var CHIMNEYS = [
      [0.08, 0.40], [0.22, 0.42], [0.90, 0.48], [0.74, 0.36]
    ];
    var OCEAN = { y0: 0.42, y1: 0.66, x0: 0.22, x1: 0.60 };
    var wind = 0;

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      var w = canvas.clientWidth || window.innerWidth;
      var h = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w: w, h: h };
    }
    var size = resize();
    var mobile = size.w < 700;
    var i;

    function flake(kind) {
      var f;
      if (kind === "far") {
        f = { x: Math.random() * size.w, y: Math.random() * size.h, r: Math.random() * 1.2 + 0.3, v: Math.random() * 0.28 + 0.1, sway: Math.random() * 0.28 + 0.08, p: Math.random() * Math.PI * 2, a: Math.random() * 0.32 + 0.16, kind: "far" };
      } else if (kind === "mid") {
        f = { x: Math.random() * size.w, y: Math.random() * size.h, r: Math.random() * 2.2 + 1.1, v: Math.random() * 0.55 + 0.28, sway: Math.random() * 0.55 + 0.15, p: Math.random() * Math.PI * 2, a: Math.random() * 0.4 + 0.35, kind: "mid", rot: Math.random() * Math.PI, rv: (Math.random() - 0.5) * 0.01 };
      } else {
        f = { x: Math.random() * size.w, y: Math.random() * size.h, r: Math.random() * 3.6 + 2.2, v: Math.random() * 0.95 + 0.45, sway: Math.random() * 0.8 + 0.25, p: Math.random() * Math.PI * 2, a: Math.random() * 0.4 + 0.28, kind: "near", caught: 0, catchAt: -1 };
      }
      return f;
    }
    for (i = 0; i < (mobile ? 16 : 58); i++) far.push(flake("far"));
    for (i = 0; i < (mobile ? 8 : 32); i++) mid.push(flake("mid"));
    for (i = 0; i < (mobile ? 8 : 28); i++) near.push(flake("near"));
    var glow = [];
    for (i = 0; i < (mobile ? 4 : 16); i++) {
      glow.push({
        x: Math.random() * size.w, y: Math.random() * size.h,
        r: Math.random() * 7 + 4,
        v: Math.random() * 0.32 + 0.12,
        sway: Math.random() * 0.9 + 0.3,
        p: Math.random() * Math.PI * 2,
        a: Math.random() * 0.22 + 0.08
      });
    }
    var smoke = [];
    for (i = 0; i < (mobile ? 3 : 10); i++) {
      var ch = CHIMNEYS[(Math.random() * CHIMNEYS.length) | 0];
      smoke.push({
        ox: ch[0], oy: ch[1],
        x: 0, y: 0,
        r: Math.random() * 10 + 6,
        life: Math.random(),
        v: Math.random() * 0.18 + 0.08,
        p: Math.random() * Math.PI * 2
      });
    }
    var glints = [];
    for (i = 0; i < (mobile ? 4 : 14); i++) {
      glints.push({
        x: (OCEAN.x0 + Math.random() * (OCEAN.x1 - OCEAN.x0)),
        y: (OCEAN.y0 + Math.random() * (OCEAN.y1 - OCEAN.y0)),
        w: Math.random() * 18 + 8,
        a: Math.random() * 0.28 + 0.08,
        tw: Math.random() * Math.PI * 2,
        ts: Math.random() * 0.004 + 0.0015
      });
    }

    function lampPoint() {
      var lamp = LAMPS[(Math.random() * LAMPS.length) | 0];
      var ang = Math.random() * Math.PI * 2;
      var rad = Math.random() * lamp[2];
      return {
        x: (lamp[0] + Math.cos(ang) * rad) * size.w,
        y: (lamp[1] + Math.sin(ang) * rad) * size.h,
        r: Math.random() * 12 + 5,
        a: Math.random() * 0.32 + 0.12,
        tw: Math.random() * Math.PI * 2,
        ts: Math.random() * 0.0026 + 0.0011,
        gold: Math.random() > 0.35
      };
    }
    for (i = 0; i < (mobile ? 8 : 22); i++) bokeh.push(lampPoint());

    for (i = 0; i < (mobile ? 6 : 22); i++) {
      sparkles.push({
        x: Math.random() * size.w,
        y: Math.random() * size.h * 0.7,
        r: Math.random() * 1.2 + 0.3,
        a: Math.random() * 0.5 + 0.2,
        tw: Math.random() * Math.PI * 2,
        ts: Math.random() * 0.005 + 0.002
      });
    }
    for (i = 0; i < (mobile ? 3 : 8); i++) {
      hearts.push({
        x: Math.random() * size.w,
        y: Math.random() * size.h,
        s: Math.random() * 4 + 3,
        v: Math.random() * 0.22 + 0.08,
        sway: Math.random() * 0.4 + 0.1,
        p: Math.random() * Math.PI * 2,
        a: Math.random() * 0.28 + 0.16
      });
    }
    var stars = [];
    for (i = 0; i < (mobile ? 18 : 70); i++) {
      stars.push({
        x: Math.random() * size.w,
        y: Math.random() * size.h * 0.48,
        r: Math.random() * 1.15 + 0.25,
        a: Math.random() * 0.55 + 0.25,
        tw: Math.random() * Math.PI * 2,
        ts: Math.random() * 0.0035 + 0.001
      });
    }
    var showers = [];
    function spawnShower() {
      if (showers.length) return;
      showers.push({
        x: size.w * (0.12 + Math.random() * 0.7),
        y: size.h * (0.04 + Math.random() * 0.18),
        len: Math.random() * 140 + 180,
        speed: Math.random() * 5 + 8,
        life: 0,
        max: 58 + Math.random() * 22,
        ang: Math.PI * 0.2 + Math.random() * 0.14,
        bloom: 0
      });
    }
    var nextShower = 1800 + Math.random() * 2800;

    function drawHeart(x, y, s) {
      ctx.beginPath();
      ctx.moveTo(x, y + s * 0.3);
      ctx.bezierCurveTo(x, y, x - s, y, x - s, y + s * 0.35);
      ctx.bezierCurveTo(x - s, y + s * 0.75, x, y + s, x, y + s * 1.2);
      ctx.bezierCurveTo(x, y + s, x + s, y + s * 0.75, x + s, y + s * 0.35);
      ctx.bezierCurveTo(x + s, y, x, y, x, y + s * 0.3);
      ctx.fill();
    }

    function drawCrystal(x, y, r, rot, a) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.strokeStyle = "rgba(255, 252, 255," + a + ")";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      for (var k = 0; k < 3; k++) {
        var ang = (k * Math.PI) / 3;
        ctx.moveTo(-Math.cos(ang) * r, -Math.sin(ang) * r);
        ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      }
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 252, 255," + (a * 0.7) + ")";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawSoft(x, y, r, a) {
      var g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(255, 252, 255," + a + ")");
      g.addColorStop(0.45, "rgba(255, 252, 255," + (a * 0.45) + ")");
      g.addColorStop(1, "rgba(255, 252, 255, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    function tick(t) {
      if (!running) return;
      requestAnimationFrame(tick);
      if (t - last < (mobile ? 80 : 32)) return;
      last = t;
      var w = canvas.clientWidth;
      var h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      wind = Math.sin(t * 0.00028) * 0.55;

      /* Rose-gold / champagne aurora — desktop canvas; CSS handles mobile */
      if (!mobile) {
      var ax = w * (0.52 + 0.08 * Math.sin(t * 0.00018));
      var ay = h * 0.18;
      var ag = ctx.createLinearGradient(ax - w * 0.4, ay, ax + w * 0.45, ay + h * 0.16);
      var ap = 0.10 + 0.07 * Math.sin(t * 0.0004);
      ag.addColorStop(0, "rgba(255, 214, 170, 0)");
      ag.addColorStop(0.35, "rgba(255, 210, 170," + ap + ")");
      ag.addColorStop(0.55, "rgba(232, 186, 255," + (ap * 0.7) + ")");
      ag.addColorStop(0.8, "rgba(255, 186, 214," + (ap * 0.45) + ")");
      ag.addColorStop(1, "rgba(255, 214, 170, 0)");
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.ellipse(ax, ay, w * 0.48, h * 0.16, -0.18 + 0.08 * Math.sin(t * 0.0002), 0, Math.PI * 2);
      ctx.fill();
      }

      var b, tw;
      for (b = 0; b < bokeh.length; b++) {
        var bk = bokeh[b];
        tw = 0.45 + 0.55 * Math.abs(Math.sin(t * bk.ts + bk.tw));
        var grd = ctx.createRadialGradient(bk.x, bk.y, 0, bk.x, bk.y, bk.r);
        if (bk.gold) {
          grd.addColorStop(0, "rgba(255, 220, 140," + (bk.a * tw) + ")");
          grd.addColorStop(1, "rgba(255, 180, 80, 0)");
        } else {
          grd.addColorStop(0, "rgba(255, 200, 160," + (bk.a * tw) + ")");
          grd.addColorStop(1, "rgba(255, 140, 90, 0)");
        }
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(bk.x, bk.y, bk.r, 0, Math.PI * 2);
        ctx.fill();
      }

      function advance(arr, drawFn) {
        for (var j = 0; j < arr.length; j++) {
          var fl = arr[j];
          if (fl.caught && fl.caught > 0) {
            fl.caught -= 1;
            fl.a *= 0.985;
            if (fl.caught <= 0 || fl.a < 0.05) {
              fl.y = -8;
              fl.x = Math.random() * w;
              fl.a = Math.random() * 0.4 + 0.28;
              fl.caught = 0;
              fl.catchAt = -1;
            }
          } else {
            fl.y += fl.v;
            fl.x += Math.sin(t * 0.0007 + fl.p) * fl.sway + wind;
            if (fl.rot !== undefined) fl.rot += fl.rv;
            if (fl.kind === "near" && fl.catchAt < 0 && Math.random() < 0.0015) {
              var c = CATCH[(Math.random() * CATCH.length) | 0];
              var dx = fl.x / w - c[0];
              var dy = fl.y / h - c[1];
              if (dx * dx + dy * dy < 0.01) {
                fl.caught = 48 + ((Math.random() * 30) | 0);
                fl.v = 0;
              }
            }
            if (fl.y > h + 10) {
              fl.y = -10;
              fl.x = Math.random() * w;
              fl.v = fl.kind === "far" ? Math.random() * 0.28 + 0.1 : (fl.kind === "mid" ? Math.random() * 0.55 + 0.28 : Math.random() * 0.95 + 0.45);
            }
            if (fl.x > w + 8) fl.x = -4;
            if (fl.x < -8) fl.x = w + 4;
          }
          drawFn(fl);
        }
      }
      advance(far, function (fl) {
        ctx.beginPath();
        ctx.fillStyle = "rgba(255, 252, 255," + fl.a + ")";
        ctx.arc(fl.x, fl.y, fl.r, 0, Math.PI * 2);
        ctx.fill();
      });
      if (!mobile) {
      advance(mid, function (fl) {
        drawCrystal(fl.x, fl.y, fl.r, fl.rot, fl.a);
      });
      }
      advance(near, function (fl) {
        drawSoft(fl.x, fl.y, fl.r, fl.a);
      });

      if (!mobile) {
      for (var g = 0; g < glow.length; g++) {
        var gl = glow[g];
        gl.y += gl.v;
        gl.x += Math.sin(t * 0.0005 + gl.p) * gl.sway + wind * 0.6;
        if (gl.y > h + 14) { gl.y = -12; gl.x = Math.random() * w; }
        if (gl.x > w + 12) gl.x = -8;
        if (gl.x < -12) gl.x = w + 8;
        var gg = ctx.createRadialGradient(gl.x, gl.y, 0, gl.x, gl.y, gl.r);
        gg.addColorStop(0, "rgba(255, 252, 255," + gl.a + ")");
        gg.addColorStop(0.4, "rgba(255, 230, 200," + (gl.a * 0.4) + ")");
        gg.addColorStop(1, "rgba(255, 230, 200, 0)");
        ctx.fillStyle = gg;
        ctx.beginPath();
        ctx.arc(gl.x, gl.y, gl.r, 0, Math.PI * 2);
        ctx.fill();
      }

      for (var gi = 0; gi < glints.length; gi++) {
        var gn = glints[gi];
        tw = 0.25 + 0.75 * Math.abs(Math.sin(t * gn.ts + gn.tw));
        var gx = gn.x * w + Math.sin(t * 0.0004 + gn.tw) * 6;
        var gy = gn.y * h + Math.sin(t * 0.0006 + gn.tw) * 1.4;
        ctx.strokeStyle = "rgba(255, 236, 200," + (gn.a * tw) + ")";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(gx - gn.w, gy);
        ctx.lineTo(gx + gn.w, gy);
        ctx.stroke();
      }

      for (var sm = 0; sm < smoke.length; sm++) {
        var sk = smoke[sm];
        sk.life += 0.0032;
        if (sk.life >= 1) {
          var ch2 = CHIMNEYS[(Math.random() * CHIMNEYS.length) | 0];
          sk.ox = ch2[0]; sk.oy = ch2[1]; sk.life = 0;
          sk.r = Math.random() * 10 + 6;
          sk.v = Math.random() * 0.18 + 0.08;
        }
        var sx = sk.ox * w + Math.sin(t * 0.0006 + sk.p) * 8 * sk.life;
        var sy = sk.oy * h - sk.life * 48 - sk.v * 20;
        var sa = (1 - sk.life) * 0.16;
        var sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sk.r * (1 + sk.life));
        sg.addColorStop(0, "rgba(255, 246, 238," + sa + ")");
        sg.addColorStop(1, "rgba(255, 246, 238, 0)");
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sx, sy, sk.r * (1 + sk.life * 1.4), 0, Math.PI * 2);
        ctx.fill();
      }

      } // !mobile expensive passes
      for (var st = 0; st < stars.length; st++) {
        var star = stars[st];
        tw = 0.35 + 0.65 * Math.abs(Math.sin(t * star.ts + star.tw));
        ctx.beginPath();
        ctx.fillStyle = "rgba(255, 252, 255," + (star.a * tw) + ")";
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }

      for (var s = 0; s < sparkles.length; s++) {
        var sp = sparkles[s];
        tw = 0.3 + 0.7 * Math.abs(Math.sin(t * sp.ts + sp.tw));
        ctx.beginPath();
        ctx.fillStyle = "rgba(255, 230, 180," + (sp.a * tw) + ")";
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (t > nextShower) {
        spawnShower();
        nextShower = t + 5200 + Math.random() * 7000;
      }
      for (var sh = showers.length - 1; sh >= 0; sh--) {
        var sw = showers[sh];
        sw.life += 1;
        var p = sw.life / sw.max;
        sw.x += Math.cos(sw.ang) * sw.speed;
        sw.y += Math.sin(sw.ang) * sw.speed;
        var alpha = p < 0.08 ? p / 0.08 : 1 - (p - 0.08) / 0.92;
        if (alpha < 0) alpha = 0;
        var bloom = p < 0.18 ? (p / 0.18) * 14 : Math.max(0, 14 * (1 - (p - 0.18) / 0.25));
        if (bloom > 0) {
          var bg = ctx.createRadialGradient(sw.x, sw.y, 0, sw.x, sw.y, bloom);
          bg.addColorStop(0, "rgba(255, 252, 245," + (0.9 * alpha) + ")");
          bg.addColorStop(0.4, "rgba(255, 230, 180," + (0.45 * alpha) + ")");
          bg.addColorStop(1, "rgba(255, 220, 140, 0)");
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, bloom, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = "rgba(255, 248, 230," + (0.9 * alpha) + ")";
        ctx.lineWidth = 1.7;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(sw.x, sw.y);
        ctx.lineTo(sw.x - Math.cos(sw.ang) * sw.len, sw.y - Math.sin(sw.ang) * sw.len);
        ctx.stroke();
        ctx.strokeStyle = "rgba(255, 255, 255," + (0.55 * alpha) + ")";
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(sw.x, sw.y);
        ctx.lineTo(sw.x - Math.cos(sw.ang) * (sw.len * 0.4), sw.y - Math.sin(sw.ang) * (sw.len * 0.4));
        ctx.stroke();
        if (sw.life > sw.max) showers.splice(sh, 1);
      }

      if (!mobile) {
      for (var hrt = 0; hrt < hearts.length; hrt++) {
        var ht = hearts[hrt];
        ht.y += ht.v;
        ht.x += Math.sin(t * 0.0005 + ht.p) * ht.sway;
        if (ht.y > h + 12) { ht.y = -12; ht.x = Math.random() * w; }
        ctx.fillStyle = "rgba(255, 126, 179," + ht.a + ")";
        drawHeart(ht.x, ht.y, ht.s);
      }
      }
    }

    function setRunning() {
      var rect = hero ? hero.getBoundingClientRect() : { bottom: 1 };
      var vis = fxOn && document.visibilityState !== "hidden" && rect.bottom > 0;
      if (vis && !running) {
        running = true;
        last = 0;
        requestAnimationFrame(tick);
      } else if (!vis) {
        running = false;
      }
    }

    window.addEventListener("resize", function () {
      size = resize();
    }, { passive: true });
    window.addEventListener("scroll", setRunning, { passive: true });
    document.addEventListener("visibilitychange", setRunning);
    function startFx() {
      if (!fxOn) return;
      running = true;
      last = 0;
      requestAnimationFrame(tick);
    }
    function stopFx() {
      running = false;
      try { ctx.clearRect(0, 0, canvas.width, canvas.height); } catch (e) {}
    }
    heroFxStart = startFx;
    heroFxStop = stopFx;
    function armFx() {
      setTimeout(startFx, 0);
    }
    if (fxOn) {
      if (document.readyState === "complete") armFx();
      else window.addEventListener("load", armFx);
    }
  }


  /* Perimeter pine: snow collects on the bushy frame, scroll rustles and shakes it off */
  (function initFrameSnow() {
    var frame = document.getElementById("site-frame");
    var cv = document.querySelector(".site-frame__fx");
    if (!frame || !cv || !cv.getContext) return;
    var ctx = cv.getContext("2d", { alpha: true });
    var stuck = [], falling = [], drift = [];
    var raf = 0, last = 0, lastShake = 0, lastY = window.scrollY || 0;
    var mobile = window.matchMedia("(max-width: 720px)").matches;
    var size = { w: 0, h: 0, pt: 80, ps: 56, pb: 72 };

    function measure() {
      var top = frame.querySelector(".site-frame__rail--top");
      var side = frame.querySelector(".site-frame__rail--left");
      var bot = frame.querySelector(".site-frame__rail--bottom");
      size.w = window.innerWidth;
      size.h = window.innerHeight;
      size.pt = top ? top.offsetHeight : 80;
      size.ps = side ? side.offsetWidth : 56;
      size.pb = bot ? bot.offsetHeight : 72;
      return size;
    }
    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      measure();
      cv.width = Math.floor(size.w * dpr);
      cv.height = Math.floor(size.h * dpr);
      cv.style.width = size.w + "px";
      cv.style.height = size.h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function inBand(x, y) {
      return y < size.pt * 0.95 || y > size.h - size.pb * 0.95 || x < size.ps * 0.95 || x > size.w - size.ps * 0.95;
    }
    function seed(n) {
      var i, x, y;
      for (i = 0; i < n; i++) {
        var edge = Math.random();
        if (edge < 0.38) { x = Math.random() * size.w; y = Math.random() * size.pt * 0.82; }
        else if (edge < 0.56) { x = Math.random() * size.w; y = size.h - Math.random() * size.pb * 0.82; }
        else if (edge < 0.78) { x = Math.random() * size.ps * 0.82; y = Math.random() * size.h; }
        else { x = size.w - Math.random() * size.ps * 0.82; y = Math.random() * size.h; }
        stuck.push({ x: x, y: y, r: 0.7 + Math.random() * 1.9, a: 0.2 + Math.random() * 0.55 });
      }
    }
    function tick(t) {
      if (!fxOn) { raf = 0; return; }
      if (t - last < (mobile ? 50 : 33)) { raf = requestAnimationFrame(tick); return; }
      var dt = Math.min(48, t - (last || t));
      last = t;
      ctx.clearRect(0, 0, size.w, size.h);
      var maxDrift = mobile ? 16 : 32;
      var maxStuck = mobile ? 90 : 200;
      if (drift.length < maxDrift && Math.random() < 0.4) {
        drift.push({
          x: Math.random() * size.w,
          y: -6,
          v: 0.35 + Math.random() * 0.85,
          r: 0.7 + Math.random() * 1.5,
          w: 0.15 + Math.random() * 0.35
        });
      }
      var i, d, p, k;
      for (i = drift.length - 1; i >= 0; i--) {
        d = drift[i];
        d.y += d.v * dt / 16;
        d.x += Math.sin((t * 0.001) + d.x) * d.w;
        if (inBand(d.x, d.y) && d.y > 4 && stuck.length < maxStuck && Math.random() < 0.42) {
          stuck.push({ x: d.x, y: d.y, r: d.r, a: 0.35 + Math.random() * 0.5 });
          drift.splice(i, 1);
          continue;
        }
        if (d.y > size.h + 10) { drift.splice(i, 1); continue; }
        ctx.fillStyle = "rgba(255,252,248,0.8)";
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (i = 0; i < stuck.length; i++) {
        k = stuck[i];
        ctx.fillStyle = "rgba(255,252,248," + k.a + ")";
        ctx.beginPath();
        ctx.arc(k.x, k.y, k.r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (i = falling.length - 1; i >= 0; i--) {
        p = falling[i];
        p.vy += 0.07 * dt / 16;
        p.x += p.vx * dt / 16;
        p.y += p.vy * dt / 16;
        p.life -= dt;
        if (p.life <= 0 || p.y > size.h + 12) { falling.splice(i, 1); continue; }
        ctx.fillStyle = "rgba(255,255,255," + (Math.max(0, p.life / 800) * 0.9) + ")";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    }
    function shake(intensity) {
      frame.classList.remove("is-shaking");
      void frame.offsetWidth;
      frame.classList.add("is-shaking");
      clearTimeout(shake.to);
      shake.to = setTimeout(function () { frame.classList.remove("is-shaking"); }, 540);
      var n = Math.min(stuck.length, Math.max(8, Math.floor(stuck.length * (0.4 + intensity * 0.55))));
      var i, k;
      for (i = 0; i < n; i++) {
        k = stuck.pop();
        if (!k) break;
        falling.push({
          x: k.x, y: k.y, r: k.r,
          vx: (Math.random() - 0.5) * 2.8,
          vy: 0.5 + Math.random() * 2.1,
          life: 520 + Math.random() * 640
        });
      }
    }
    function onFrameScroll() {
      if (!fxOn) return;
      var y = window.scrollY || 0;
      var dy = Math.abs(y - lastY);
      lastY = y;
      if (dy < 7) return;
      var now = performance.now();
      if (now - lastShake < 90) return;
      lastShake = now;
      shake(Math.min(1, dy / 70));
    }

    resize();
    seed(mobile ? 18 : 36);
    window.addEventListener("resize", function () {
      mobile = window.matchMedia("(max-width: 720px)").matches;
      resize();
    }, { passive: true });
    window.addEventListener("scroll", onFrameScroll, { passive: true });

    window.__hohFrameSnowStart = function () {
      if (!raf) { last = 0; raf = requestAnimationFrame(tick); }
    };
    window.__hohFrameSnowStop = function () {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      stuck.length = 0;
      falling.length = 0;
      drift.length = 0;
      try { ctx.clearRect(0, 0, size.w, size.h); } catch (e) {}
      frame.classList.remove("is-shaking");
    };
    if (fxOn) {
      var startSnow = function () { window.__hohFrameSnowStart(); };
      if ("requestIdleCallback" in window) requestIdleCallback(startSnow, { timeout: 1400 });
      else setTimeout(startSnow, 700);
    }
  })();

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
    var path = data.path === "house"
      ? "The House & rotating vetted private residences (20 / 80, ready to be housed or already established)"
      : (data.path === "streaming-business"
        ? "Other Applicant — Streaming & Business Only (No Adult Content)"
        : "Onboarding / Coaching / Managed Solo (20 / 80 when managed, from my own space)");
    var specs = data.specialties && data.specialties.length
      ? data.specialties.join(", ")
      : "None selected — described in the letter";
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
      "I will eventually be ready to pursue my education (high school/GED, self-paced college, or a full degree), at my own pace.",
      "I am an animal lover willing to care for a receptive pet (a cat, a dog, or a lizard) upon entering Step 2 / moving in."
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
      showError("Please write a little more in your letter — a few sentences is enough.");
      form.elements.namedItem("letter").focus(); return;
    }
    if (!age.checked) { showError("You must confirm you are 18 or older."); age.focus(); return; }
    if (!notOffer.checked) { showError("Please confirm you understand this is an inquiry, not an offer."); notOffer.focus(); return; }
    if (!education || !education.checked) { showError("Please confirm you will eventually be ready to pursue your education. This part is required."); education && education.focus(); return; }
    if (!pet || !pet.checked) { showError("Please confirm you are an animal lover willing to care for a receptive pet upon entering Step 2 / moving in. This part is required."); pet && pet.focus(); return; }

    if (pathEl.value === "streaming-business") specialties = [];

    var body = buildLetter({
      name: name, email: email, city: city, invite: invite,
      letter: letter, samples: samples, path: pathEl.value, specialties: specialties
    });
    var subject = invite
      ? "HerOwnHouse invite — " + name
      : (pathEl.value === "house"
        ? "HerOwnHouse waitlist — " + name
        : (pathEl.value === "streaming-business"
          ? "HerOwnHouse streaming & business inquiry — " + name
          : "HerOwnHouse inquiry — " + name));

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
