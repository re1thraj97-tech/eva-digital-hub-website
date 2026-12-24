/* EVA Digital HUB: extra 3D effects (vanilla, no libraries). Added 4 Nov 2026.
   1. Discipline cube (home): a 3D cube with one service per face. Drag to turn it, scroll to spin it,
      or pick a discipline from the list and the cube turns that face to you.
   2. Sparks: a small trail of light follows the mouse; a click or tap throws a burst.
   3. Extruded headlines: the big page headings get a 3D depth that leans away from the pointer,
      and tip back in 3D as you scroll past them.
   4. Section headings flip up in 3D as they come into view.
   5. Scroll depth: the marquee rolls in 3D, project cards swing with scroll speed.
   6. Spotlight + tilt on value cards, steps, services and team cards.
   7. Footer question: letters lift toward the pointer and a wave runs through them on arrival.
   Everything stays still for reduced motion. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var hasIO = "IntersectionObserver" in window;
  var raf = window.requestAnimationFrame.bind(window);
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- 1. Discipline cube ---------- */
  var stage = document.querySelector("[data-cube]");
  if (stage) {
    var cubeEl = stage.querySelector(".cube"), faces = stage.querySelectorAll(".cube__face");
    var btns = document.querySelectorAll("[data-face]");
    var cubeSec = stage.closest("section") || stage;
    var rx = -16, ry = -34, vx = 0, vy = 0, drag = null, goal = null, hold = 0, cubeVisible = false, cubeRunning = false, cubeLast = performance.now(), active = -1;
    var ANG = [[-10, 0], [-10, -90], [-10, -180], [-10, 90], [-78, 0], [78, 0]];
    var norm = function (a) { return ((a % 360) + 540) % 360 - 180; };
    var which = function () {
      var x = norm(rx);
      if (x < -45 && x > -135) return 4;
      if (x > 45 && x < 135) return 5;
      var n = ((-ry % 360) + 360) % 360;
      return Math.round(n / 90) % 4;
    };
    var setActive = function (i) {
      if (i === active) return; active = i;
      faces.forEach(function (f, j) { f.classList.toggle("is-front", j === i); });
      btns.forEach(function (b) { b.setAttribute("aria-pressed", +b.getAttribute("data-face") === i ? "true" : "false"); });
    };
    var cubeFrame = function (now) {
      cubeRunning = false;
      var dt = Math.min(0.05, (now - cubeLast) / 1000); cubeLast = now;
      if (!drag) {
        if (goal) {
          var k = Math.min(1, dt * 5.5);
          rx += (goal[0] - rx) * k; ry += (goal[1] - ry) * k;
          if (Math.abs(goal[0] - rx) < 0.08 && Math.abs(goal[1] - ry) < 0.08) { goal = null; hold = now + 3500; }
        } else {
          rx += vx * dt * 60; ry += vy * dt * 60;
          vx *= Math.pow(0.03, dt); vy *= Math.pow(0.03, dt);
          if (!reduce && now > hold) { ry -= dt * 13; rx += (-16 - rx) * Math.min(1, dt * 0.9); }
        }
      }
      rx = clamp(rx, -100, 100);
      cubeEl.style.transform = "rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
      setActive(which());
      if (cubeVisible) { cubeRunning = true; raf(cubeFrame); }
    };
    var cubeGo = function () { if (!cubeRunning) { cubeRunning = true; cubeLast = performance.now(); raf(cubeFrame); } };
    cubeFrame(performance.now());
    if (hasIO) new IntersectionObserver(function (en) { cubeVisible = en[0].isIntersecting; if (cubeVisible) cubeGo(); }).observe(cubeSec);

    stage.addEventListener("pointerdown", function (e) {
      if (e.button > 0) return;
      drag = { x: e.clientX, y: e.clientY, rx: rx, ry: ry, lx: e.clientX, ly: e.clientY };
      goal = null; vx = vy = 0;
      stage.classList.add("is-drag");
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
      cubeGo();
    });
    stage.addEventListener("pointermove", function (e) {
      if (!drag) return;
      ry = drag.ry + (e.clientX - drag.x) * 0.45;
      rx = drag.rx - (e.clientY - drag.y) * 0.35;
      vy = (e.clientX - drag.lx) * 0.25; vx = -(e.clientY - drag.ly) * 0.2;
      drag.lx = e.clientX; drag.ly = e.clientY;
      cubeGo();
    });
    var endDrag = function () { if (!drag) return; drag = null; hold = performance.now() + 2500; stage.classList.remove("is-drag"); cubeGo(); };
    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", endDrag);
    stage.addEventListener("lostpointercapture", endDrag);

    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        var i = +b.getAttribute("data-face"), a = ANG[i];
        var gy = i >= 4 ? Math.round(ry / 90) * 90 : ry + norm(a[1] - ry);
        goal = [a[0], gy]; vx = vy = 0;
        cubeGo();
      });
    });

    /* scrolling past the section gives the cube a spin */
    if (!reduce) {
      var cubeY = window.scrollY;
      window.addEventListener("scroll", function () {
        var d = window.scrollY - cubeY; cubeY = window.scrollY;
        if (cubeVisible && !drag && !goal) { vy = clamp(vy - d * 0.05, -9, 9); cubeGo(); }
      }, { passive: true });
    }
  }

  if (reduce) { staticExtrude(); return; }

  /* ---------- 2. Sparks ---------- */
  var cv = document.createElement("canvas");
  cv.className = "sparks"; cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  var sx = cv.getContext("2d"), dpr = Math.min(2, window.devicePixelRatio || 1), SW = 0, SH = 0;
  var sizeSparks = function () { SW = window.innerWidth; SH = window.innerHeight; cv.width = SW * dpr; cv.height = SH * dpr; };
  sizeSparks(); window.addEventListener("resize", sizeSparks);
  var P = [], sparking = false, sLast = 0, px = -1, py = -1;
  var COLS = ["185,167,255", "185,167,255", "241,241,240", "255,106,43"];
  function spark(x, y, n, spd) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, s = spd * (0.3 + Math.random());
      P.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - spd * 0.25, life: 1, decay: 1.1 + Math.random() * 1.3, r: 0.7 + Math.random() * 2, c: COLS[(Math.random() * COLS.length) | 0] });
    }
    if (P.length > 240) P.splice(0, P.length - 240);
    if (!sparking) { sparking = true; sLast = performance.now(); raf(sparkTick); }
  }
  function sparkTick(now) {
    var dt = Math.min(0.05, (now - sLast) / 1000); sLast = now;
    sx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sx.clearRect(0, 0, SW, SH);
    sx.globalCompositeOperation = "lighter";
    for (var i = P.length - 1; i >= 0; i--) {
      var p = P[i];
      p.x += p.vx * dt * 60; p.y += p.vy * dt * 60;
      p.vy += 0.05 * dt * 60; p.vx *= Math.pow(0.2, dt); p.vy *= Math.pow(0.4, dt);
      p.life -= p.decay * dt;
      if (p.life <= 0) { P.splice(i, 1); continue; }
      sx.fillStyle = "rgba(" + p.c + "," + (p.life * 0.18).toFixed(3) + ")";
      sx.beginPath(); sx.arc(p.x, p.y, p.r * 4, 0, 6.283); sx.fill();
      sx.fillStyle = "rgba(" + p.c + "," + (p.life * 0.95).toFixed(3) + ")";
      sx.beginPath(); sx.arc(p.x, p.y, p.r * p.life, 0, 6.283); sx.fill();
    }
    if (P.length) raf(sparkTick); else { sparking = false; sx.clearRect(0, 0, SW, SH); }
  }
  if (fine) {
    window.addEventListener("pointermove", function (e) {
      if (px >= 0) {
        var sp = Math.hypot(e.clientX - px, e.clientY - py);
        if (sp > 3) spark(e.clientX, e.clientY, Math.min(3, 1 + (sp / 18) | 0), 0.7);
      }
      px = e.clientX; py = e.clientY;
    }, { passive: true });
  }
  window.addEventListener("pointerdown", function (e) { spark(e.clientX, e.clientY, fine ? 22 : 28, 3.4); }, { passive: true });

  /* ---------- 3. Extruded headlines + scroll tip-back ---------- */
  var heads = document.querySelectorAll(".hero .display, .page-head h1");
  var tops = document.querySelectorAll(".hero, .page-head");
  var tx = 0, ty = 0.2, cx = 0, cy = 0.2, lastShadow = "", topRunning = false, tLast = 0;
  function shadowFor(x, y) {
    var s = [];
    for (var i = 1; i <= 9; i++) {
      var k = i / 9;
      s.push((-x * i * 1.25).toFixed(1) + "px " + (-y * i * 1.25 + i * 0.7).toFixed(1) + "px 0 rgb(" + Math.round(70 - k * 54) + "," + Math.round(52 - k * 40) + "," + Math.round(128 - k * 110) + ")");
    }
    s.push((-x * 18).toFixed(1) + "px " + (-y * 18 + 16).toFixed(1) + "px 46px rgba(185,167,255,.30)");
    return s.join(",");
  }
  heads.forEach(function (h) { h.classList.add("extrude"); h.style.textShadow = shadowFor(0, 0.2); });
  if (fine) window.addEventListener("pointermove", function (e) { tx = e.clientX / window.innerWidth * 2 - 1; ty = e.clientY / window.innerHeight * 2 - 1; topGo(); }, { passive: true });
  window.addEventListener("scroll", function () { topGo(); }, { passive: true });
  function topGo() { if (!topRunning) { topRunning = true; tLast = performance.now(); raf(topTick); } }
  function topTick(now) {
    var vh = window.innerHeight, y = window.scrollY;
    var hx = clamp(y / (vh * 0.9), 0, 1);
    tops.forEach(function (t) { t.style.setProperty("--hx", hx.toFixed(4)); });
    if (!fine) { var tt = now / 1000; tx = Math.sin(tt * 0.6) * 0.6; ty = Math.cos(tt * 0.45) * 0.45; }
    cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
    var s = shadowFor(cx, cy);
    if (s !== lastShadow) { heads.forEach(function (h) { h.style.textShadow = s; }); lastShadow = s; }
    var settled = Math.abs(tx - cx) < 0.002 && Math.abs(ty - cy) < 0.002;
    if (y < vh * 1.3 && (!fine || !settled)) raf(topTick); else topRunning = false;
  }
  topGo();

  /* ---------- 4. Section headings flip up ---------- */
  if (hasIO) {
    var fio = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); fio.unobserve(x.target); } });
    }, { rootMargin: "0px 0px -10% 0px" });
    document.querySelectorAll("main .h2").forEach(function (h) {
      if (h.closest(".page-head")) return;
      if (h.getBoundingClientRect().top < window.innerHeight) return;
      h.classList.add("flip3d");
      fio.observe(h);
    });
  }

  /* ---------- 5. Scroll depth: marquee roll + project-card swing ---------- */
  var mq = document.querySelector(".marquee"), hw = document.querySelector(".hwork");
  var lastY = window.scrollY, vel = 0, depthRunning = false;
  function depthTick() {
    var y = window.scrollY, v = y - lastY; lastY = y;
    vel += (clamp(v * 0.22, -16, 16) - vel) * 0.14;
    if (hw) hw.style.setProperty("--vel", vel.toFixed(2));
    if (mq) {
      var r = mq.getBoundingClientRect(), vh = window.innerHeight;
      var c = clamp((r.top + r.height / 2 - vh / 2) / vh, -1, 1);
      mq.style.setProperty("--mqx", (c * 38).toFixed(2) + "deg");
    }
    if (Math.abs(vel) > 0.03 || Math.abs(v) > 0) raf(depthTick); else { depthRunning = false; if (hw) hw.style.setProperty("--vel", "0"); }
  }
  window.addEventListener("scroll", function () { if (!depthRunning) { depthRunning = true; raf(depthTick); } }, { passive: true });
  depthRunning = true; raf(depthTick);

  /* ---------- 6. Spotlight + tilt on cards ---------- */
  document.querySelectorAll(".value, .step, .svc__item, .person, .stories__quote").forEach(function (el) {
    var g = document.createElement("span"); g.className = "spot-glow"; g.setAttribute("aria-hidden", "true");
    el.classList.add("has-spot"); el.insertBefore(g, el.firstChild);
    var tilt = fine && (el.classList.contains("value") || el.classList.contains("person"));
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      el.style.setProperty("--mx", mx.toFixed(0) + "px"); el.style.setProperty("--my", my.toFixed(0) + "px");
      if (!tilt || (el.classList.contains("reveal") && !el.classList.contains("in"))) return;
      var nx = mx / r.width - 0.5, ny = my / r.height - 0.5;
      el.classList.add("is-tilting");
      el.style.transform = "perspective(900px) rotateX(" + (-ny * 10).toFixed(2) + "deg) rotateY(" + (nx * 12).toFixed(2) + "deg) translateZ(12px)";
    });
    el.addEventListener("pointerleave", function () { if (tilt) { el.classList.remove("is-tilting"); el.style.transform = ""; } });
  });

  /* ---------- 7. Footer question: letters lift toward the pointer ---------- */
  document.querySelectorAll(".fx__big a").forEach(function (a) {
    var idx = 0, chars = [];
    Array.prototype.slice.call(a.childNodes).forEach(function (node) {
      if (node.nodeType !== 3) return;
      var frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        var w = document.createElement("span"); w.className = "fw";
        part.split("").forEach(function (ch) {
          var c = document.createElement("span"); c.className = "fc"; c.textContent = ch;
          c.style.setProperty("--i", idx++); w.appendChild(c); chars.push(c);
        });
        frag.appendChild(w);
      });
      a.replaceChild(frag, node);
    });
    var box = a.closest(".fx__big"), rects = [];
    box.classList.add("is-split");
    box.addEventListener("pointerenter", function () { rects = chars.map(function (c) { var r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); });
    box.addEventListener("pointermove", function (e) {
      if (!rects.length) return;
      chars.forEach(function (c, i) {
        var dx = e.clientX - rects[i][0], dy = e.clientY - rects[i][1], k = Math.exp(-(dx * dx + dy * dy) / 9800);
        c.style.transform = k < 0.02 ? "" : "translateZ(" + (k * 80).toFixed(1) + "px) translateY(" + (-k * 0.14).toFixed(3) + "em) rotateX(" + (-k * 32).toFixed(1) + "deg)";
        c.classList.toggle("is-hot", k > 0.4);
      });
    });
    box.addEventListener("pointerleave", function () { rects = []; chars.forEach(function (c) { c.style.transform = ""; c.classList.remove("is-hot"); }); });
    if (hasIO) {
      var wio = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { box.classList.add("wave"); wio.disconnect(); } }, { threshold: 0.6 });
      wio.observe(box);
    }
  });


  /* ---------- 8. Design in motion: a ribbon of shots wound into a tilted spiral ----------
     Cards sit edge to edge along a helix; only the half facing you shows. Scrolling turns the
     spiral and lowers it, so the ribbon streams up and around past the title. */
  var hx = document.querySelector("[data-helix]"), mo = document.querySelector(".motion");
  if (hx && mo) {
    var hCards = Array.prototype.slice.call(hx.children), hW = 180, hRise = 9, hBase = 0, hVis = false, hRun = false;
    var hLayout = function () {
      var vw = window.innerWidth;
      hW = clamp(vw * 0.095, 84, 170);
      var hR = clamp(vw * 0.36, 160, 560), step = (hW + 4) / hR * 180 / Math.PI;
      hRise = hW * 0.06;
      hx.style.setProperty("--cw", hW.toFixed(1) + "px");
      hCards.forEach(function (c, i) {
        c.style.transform = "rotateY(" + (i * step).toFixed(2) + "deg) translateZ(" + hR.toFixed(1) + "px) translateY(" + (-i * hRise).toFixed(1) + "px)";
      });
    };
    var hFrame = function () {
      hRun = false;
      if (!hVis) return;
      var r = mo.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, r.height - window.innerHeight), 0, 1);
      mo.style.setProperty("--mp", p.toFixed(4));
      hBase += 0.045;
      var turn = 60 - hBase - p * 220, drop = p * hCards.length * hRise * 0.55;
      hx.style.transform = "rotateX(10deg) rotateZ(-12deg) rotateY(" + turn.toFixed(2) + "deg) translateY(" + drop.toFixed(1) + "px)";
      hRun = true; raf(hFrame);
    };
    hLayout(); window.addEventListener("resize", hLayout);
    if (hasIO) new IntersectionObserver(function (en) { hVis = en[0].isIntersecting; if (hVis && !hRun) { hRun = true; raf(hFrame); } }).observe(mo);
  }

  function staticExtrude() {
    document.querySelectorAll(".hero .display, .page-head h1").forEach(function (h) {
      h.classList.add("extrude");
      h.style.textShadow = "0 1px 0 #463480,0 2px 0 #3b2c6c,0 3px 0 #302458,0 4px 0 #251c44,0 5px 0 #1a1430,0 14px 40px rgba(185,167,255,.25)";
    });
  }
})();
