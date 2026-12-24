/* EVA Digital HUB: small vanilla JS. The site works without it. */
(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.remove("no-js");
  doc.classList.add("js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Header background after scrolling */
  var header = document.querySelector(".header");
  function onScroll() { if (header) header.classList.toggle("is-scrolled", window.scrollY > 24); }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* Full-screen menu */
  var toggle = document.querySelector("[data-menu-toggle]");
  var menu = document.getElementById("menu");
  function setMenu(open) {
    if (!toggle || !menu) return;
    doc.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.querySelector("[data-menu-label]").textContent = open ? "Close" : "Menu";
    menu.toggleAttribute("inert", !open);
    if (open) { var first = menu.querySelector("a"); if (first) first.focus(); }
  }
  if (toggle && menu) {
    menu.setAttribute("inert", "");
    toggle.addEventListener("click", function () { setMenu(!doc.classList.contains("menu-open")); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && doc.classList.contains("menu-open")) { setMenu(false); toggle.focus(); }
    });
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  }

  /* Statement: split words so they light up while scrolling */
  var lead = document.querySelector("[data-split]");
  if (lead && !reduce) {
    var words = lead.textContent.trim().split(/\s+/);
    lead.textContent = "";
    words.forEach(function (w, i) {
      var s = document.createElement("span");
      s.className = "w";
      s.textContent = w;
      lead.appendChild(s);
      if (i < words.length - 1) lead.appendChild(document.createTextNode(" "));
    });
    lead.classList.add("is-split");
    var spans = lead.querySelectorAll(".w");
    var ticking = false;
    function light() {
      ticking = false;
      var r = lead.getBoundingClientRect();
      var vh = window.innerHeight;
      var p = (vh * 0.85 - r.top) / (r.height + vh * 0.35);
      var n = Math.round(Math.max(0, Math.min(1, p)) * spans.length);
      for (var i = 0; i < spans.length; i++) spans[i].classList.toggle("on", i < n);
    }
    light();
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(light); } }, { passive: true });
    window.addEventListener("resize", light);
  }

  /* Reveal on scroll */
  var items = document.querySelectorAll(".reveal");
  if (!reduce && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("in"); });
  }

  /* Magnetic pills: desktop mouse only */
  if (!reduce && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.querySelectorAll("[data-magnetic]").forEach(function (el) {
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * 0.25;
        var y = (e.clientY - r.top - r.height / 2) * 0.35;
        el.style.transform = "translate(" + x + "px," + y + "px)";
      });
      el.addEventListener("mouseleave", function () { el.style.transform = ""; });
    });
  }

  /* 3D: headline words rise in (each word flips up from below) */
  var h1 = document.querySelector(".hero .display, .page-head h1");
  if (h1 && !reduce) {
    var idx = 0;
    Array.prototype.slice.call(h1.childNodes).forEach(function (node) {
      if (node.nodeType !== 3) return; /* keep <br> */
      var frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        var outer = document.createElement("span"); outer.className = "w3";
        part.split("").forEach(function (ch) {
          var c = document.createElement("span"); c.className = "ch"; c.textContent = ch;
          c.style.setProperty("--i", idx++); c.style.setProperty("--r", (Math.random() * 0.9).toFixed(2));
          outer.appendChild(c);
        });
        frag.appendChild(outer);
      });
      h1.replaceChild(frag, node);
    });
  }
  requestAnimationFrame(function () { requestAnimationFrame(function () { doc.classList.add("is-ready"); }); });

  /* 3D: key-fact cards and project images tilt toward the mouse (desktop mouse only) */
  if (!reduce && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var tiltables = document.querySelectorAll(".fact, .card__media, .kf__card");
    tiltables.forEach(function (el) {
      var glare = document.createElement("span"); glare.className = "tilt-glare"; glare.setAttribute("aria-hidden", "true");
      el.appendChild(glare);
      var max = el.classList.contains("fact") ? 14 : 8;
      el.addEventListener("pointermove", function (e) {
        if (el.classList.contains("reveal") && !el.classList.contains("in")) return;
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.classList.add("is-tilting");
        el.style.transform = "rotateX(" + ((0.5 - py) * max).toFixed(2) + "deg) rotateY(" + ((px - 0.5) * max).toFixed(2) + "deg) translateZ(20px)";
        el.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
        el.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
      });
      el.addEventListener("pointerleave", function () { el.classList.remove("is-tilting"); el.style.transform = ""; });
    });
  }

  /* ---------- Site-wide motion (added 4 Nov 2026) ---------- */
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* Scroll progress line */
  var bar = document.createElement("div"); bar.className = "progress"; bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  function prog() { var h = document.documentElement.scrollHeight - window.innerHeight; bar.style.transform = "scaleX(" + (h > 0 ? window.scrollY / h : 0) + ")"; }
  prog(); window.addEventListener("scroll", prog, { passive: true });

  if (!reduce) {
    /* Page transition: curtain lifts on load, drops before going to another page */
    var curtain = document.createElement("div"); curtain.className = "curtain"; curtain.setAttribute("aria-hidden", "true");
    document.body.appendChild(curtain);
    window.addEventListener("pageshow", function (e) { if (e.persisted) curtain.classList.remove("down"); });
    document.addEventListener("click", function (e) {
      var a = e.target.closest("a[href]");
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank") return;
      var href = a.getAttribute("href");
      if (!href || href.charAt(0) === "#" || /^(mailto|tel|https?):/i.test(href)) return;
      e.preventDefault();
      curtain.classList.add("down");
      setTimeout(function () { window.location.href = a.href; }, 420);
    });

    /* Text decode: small labels scramble into place when they appear */
    var glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+*#";
    var dec = document.querySelectorAll(".label--dot, .page-head .crumbs li[aria-current]");
    function decode(el) {
      var target = el.textContent, frame = 0, total = Math.min(28, target.length * 2 + 8);
      (function step() {
        var out = "";
        for (var i = 0; i < target.length; i++) {
          var done = frame >= (i / target.length) * total;
          out += (done || target[i] === " ") ? target[i] : glyphs[(Math.random() * glyphs.length) | 0];
        }
        el.textContent = out;
        if (frame++ < total) requestAnimationFrame(step); else el.textContent = target;
      })();
    }
    if ("IntersectionObserver" in window) {
      var dio = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { decode(x.target); dio.unobserve(x.target); } }); }, { threshold: 0.6 });
      dec.forEach(function (el) { if (el.children.length === 0) dio.observe(el); });
    }

    /* Count-up numbers */
    var counts = document.querySelectorAll("[data-count]");
    if ("IntersectionObserver" in window) {
      var cio = new IntersectionObserver(function (en) {
        en.forEach(function (x) {
          if (!x.isIntersecting) return; cio.unobserve(x.target);
          var el = x.target, end = +el.getAttribute("data-count"), t0 = null;
          (function tick(ts) { t0 = t0 || ts; var p = Math.min(1, (ts - t0) / 1400); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); })(performance.now());
          el.textContent = "0";
        });
      }, { threshold: 0.5 });
      counts.forEach(function (el) { cio.observe(el); });
    }

    /* Marquee leans with scroll speed */
    var mtrack = document.querySelector(".marquee__track"), lastY = window.scrollY, skew = 0;
    if (mtrack) {
      (function lean() {
        var v = window.scrollY - lastY; lastY = window.scrollY;
        skew += (Math.max(-12, Math.min(12, v * 0.35)) - skew) * 0.12;
        mtrack.style.setProperty("--skew", skew.toFixed(2) + "deg");
        requestAnimationFrame(lean);
      })();
    }

    /* Steps: line fills as you scroll through the process */
    document.querySelectorAll(".steps").forEach(function (list) {
      function fill() {
        var r = list.getBoundingClientRect(), vh = window.innerHeight;
        var p = Math.max(0, Math.min(1, (vh * 0.85 - r.top) / (r.height + vh * 0.3)));
        list.style.setProperty("--fill", p.toFixed(3));
      }
      fill(); window.addEventListener("scroll", fill, { passive: true });
    });

    /* Footer wordmark: letters rise one by one */
    var wm = document.querySelector(".wordmark");
    if (wm && "IntersectionObserver" in window) {
      var txt = wm.textContent; wm.textContent = "";
      txt.split("").forEach(function (ch, i) { var s = document.createElement("span"); s.textContent = ch === " " ? " " : ch; s.style.setProperty("--i", i); wm.appendChild(s); });
      var wio = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { wm.classList.add("up"); wio.disconnect(); } }, { threshold: 0.3 });
      wio.observe(wm);
    }

    /* Custom cursor: dot + ring, says "View" over projects */
    if (fine) {
      var dot = document.createElement("div"), ringEl = document.createElement("div");
      dot.className = "cur-dot"; ringEl.className = "cur-ring"; ringEl.innerHTML = "<span>View</span>";
      dot.setAttribute("aria-hidden", "true"); ringEl.setAttribute("aria-hidden", "true");
      document.body.appendChild(dot); document.body.appendChild(ringEl);
      doc.classList.add("has-cursor");
      var mx = -100, my = -100, rx = -100, ry = -100;
      window.addEventListener("pointermove", function (e) { mx = e.clientX; my = e.clientY; dot.style.transform = "translate(" + mx + "px," + my + "px)"; }, { passive: true });
      (function follow() { rx += (mx - rx) * 0.16; ry += (my - ry) * 0.16; ringEl.style.transform = "translate(" + rx + "px," + ry + "px)"; requestAnimationFrame(follow); })();
      document.addEventListener("pointerover", function (e) {
        var card = e.target.closest(".card, .pcard"), link = e.target.closest("a,button,input,textarea,label,select");
        ringEl.classList.toggle("is-view", !!card);
        ringEl.classList.toggle("is-link", !card && !!link);
      });
      document.addEventListener("pointerleave", function () { mx = my = -100; });
    }
  }

  /* Intro screen (home): counts to 100, then lifts away. CSS also hides it by itself after 4.5s. */
  var loader = document.querySelector(".loader");
  if (loader) {
    if (reduce) { loader.remove(); }
    else {
      doc.classList.add("has-loader");
      var num = loader.querySelector("[data-loader-num]"), t0 = performance.now(), dur = 1700;
      (function count(now) {
        var p = Math.min(1, Math.max(0, (now - t0) / dur)), e = 1 - Math.pow(1 - p, 3);
        num.textContent = Math.round(e * 100);
        if (p < 1) requestAnimationFrame(count);
        else { doc.classList.add("is-loaded"); setTimeout(function () { loader.remove(); }, 1200); }
      })(t0);
    }
  }

  /* Project images drift slowly inside their frame while scrolling (parallax) */
  var medias = document.querySelectorAll(".pcard__media");
  if (medias.length && !reduce) {
    var ticking2 = false;
    function drift() {
      ticking2 = false;
      var vh = window.innerHeight;
      medias.forEach(function (m) {
        var r = m.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        var c = (r.top + r.height / 2 - vh / 2) / vh;
        m.style.setProperty("--py", (c * -24).toFixed(1) + "px");
      });
    }
    drift();
    window.addEventListener("scroll", function () { if (!ticking2) { ticking2 = true; requestAnimationFrame(drift); } }, { passive: true });
  }


  /* ---------- Full trionn-style sections (4 Nov 2026) ---------- */
  var wideMQ = window.matchMedia("(min-width: 960px)");

  /* Selected work: on wide screens the section is tall and the cards slide sideways while it is pinned */
  var hw = document.querySelector(".hwork");
  if (hw) {
    var track = hw.querySelector(".hwork__track"), vp = hw.querySelector(".hwork__viewport");
    var hwOn = false;
    function hwLayout() {
      hwOn = !reduce;
      hw.classList.toggle("is-pinned", hwOn);
      if (!hwOn) { hw.style.height = ""; track.style.transform = ""; return; }
      var dist = Math.max(0, track.scrollWidth - vp.clientWidth);
      hw.style.height = (dist + window.innerHeight) + "px";
      hw.dataset.dist = dist;
      hwMove();
    }
    function hwMove() {
      if (!hwOn) return;
      var r = hw.getBoundingClientRect(), dist = +hw.dataset.dist || 0;
      var p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
      track.style.transform = "translate3d(" + (-p * dist).toFixed(1) + "px,0,0)";
    }
    hwLayout();
    window.addEventListener("resize", hwLayout);
    window.addEventListener("load", hwLayout);
    window.addEventListener("scroll", function () { requestAnimationFrame(hwMove); }, { passive: true });
  }

  /* Services: pinned scroll story only on wide screens with motion (stone3d.js drives it) */
  var sx = document.querySelector(".svcx");
  if (sx) {
    function sxLayout() { sx.classList.toggle("is-pinned", !reduce); }
    sxLayout(); window.addEventListener("resize", sxLayout);
  }

  /* Client stories: tabs + arrows. Quotes are placeholders until EVA sends real ones. */
  var st = document.querySelector(".stories");
  if (st) {
    var tabs = st.querySelectorAll("[data-story]"), q = st.querySelector("[data-quote]"), who = st.querySelector("[data-who]"), cur = 0;
    function showStory(i) {
      cur = (i + tabs.length) % tabs.length;
      tabs.forEach(function (b, j) { b.setAttribute("aria-selected", j === cur ? "true" : "false"); });
      q.classList.remove("in"); void q.offsetWidth;
      q.innerHTML = '<span class="ph">[A real quote from ' + tabs[cur].textContent.replace(/[\[\]]/g, "") + ' goes here: two or three sentences about working with EVA.]</span>';
      who.innerHTML = '<span class="ph">[Name · Role, Company]</span>';
      q.classList.add("in");
    }
    tabs.forEach(function (b, j) { b.addEventListener("click", function () { showStory(j); }); });
    st.querySelector("[data-story-prev]").addEventListener("click", function () { showStory(cur - 1); });
    st.querySelector("[data-story-next]").addEventListener("click", function () { showStory(cur + 1); });
  }

  /* Design in motion: the 3D ring of shots turns slowly and with scroll */
  var ringEl2 = document.querySelector("[data-ring]"), motion = document.querySelector(".motion");
  if (ringEl2 && motion) {
    var base = 0, ringVisible = false;
    new IntersectionObserver(function (en) { ringVisible = en[0].isIntersecting; if (ringVisible) requestAnimationFrame(spinRing); }).observe(motion);
    function spinRing() {
      if (!ringVisible) return;
      var r = motion.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
      if (!reduce) base += 0.06;
      motion.style.setProperty("--mp", p.toFixed(4));
      ringEl2.style.transform = "rotateX(-14deg) rotateY(" + (-(base + p * 220)).toFixed(2) + "deg)";
      requestAnimationFrame(spinRing);
    }
  }

  /* Footer clock (India time) */
  var clockEl = document.querySelector("[data-clock]");
  if (clockEl) {
    function tickClock() {
      try { clockEl.textContent = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" }); }
      catch (e) { clockEl.textContent = ""; }
    }
    tickClock(); setInterval(tickClock, 15000);
  }

  /* Footer: the brand name drawn as horizontal lines; lines bend away from the mouse */
  var lc = document.querySelector("[data-lines]");
  if (lc && lc.getContext) {
    var ctx = lc.getContext("2d"), rows = [], lw = 0, lh = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var logoImg = new Image(); logoImg.src = "assets/brand/eva-mask.png"; logoImg.onload = function () { buildLines(); };
    var lm = { x: -9999, y: -9999 }, lmS = { x: -9999, y: -9999 }, linesVisible = false;
    function buildLines() {
      lw = lc.clientWidth; lh = Math.round(lw * 0.5 * 0.62);
      lc.style.height = lh + "px"; lc.width = lw * dpr; lc.height = lh * dpr;
      var off = document.createElement("canvas"); off.width = lw; off.height = lh;
      var o = off.getContext("2d");
      if (logoImg.complete && logoImg.naturalWidth) {
        var ih = lw * logoImg.naturalHeight / logoImg.naturalWidth;
        o.drawImage(logoImg, 0, (lh - ih) / 2, lw, ih);
      } else {
        o.fillStyle = "#fff"; o.font = "600 " + Math.round(lh * 1.02) + "px 'Inter Tight', Arial, sans-serif";
        var tw = o.measureText("EVA").width; o.setTransform(lw * 0.995 / tw, 0, 0, 1, 0, 0); o.fillText("EVA", 0, lh * 0.9);
      }
      var data = o.getImageData(0, 0, lw, lh).data, gap = Math.max(5, Math.round(lh / 34));
      rows = [];
      for (var y = Math.round(gap / 2); y < lh; y += gap) {
        var runs = [], start = -1;
        for (var x = 0; x <= lw; x++) {
          var on = x < lw && data[(y * lw + x) * 4 + 3] > 128;
          if (on && start < 0) start = x;
          if (!on && start >= 0) { runs.push([start, x]); start = -1; }
        }
        rows.push({ y: y, runs: runs });
      }
    }
    function drawLines() {
      if (!linesVisible) return;
      if (lm.x < -999) { var tt = performance.now() / 1000; lmS.x += (lw * (0.5 + 0.48 * Math.sin(tt * 0.5)) - lmS.x) * 0.08; lmS.y += (lh * (0.5 + 0.35 * Math.sin(tt * 0.9)) - lmS.y) * 0.08; }
      else { lmS.x += (lm.x - lmS.x) * 0.18; lmS.y += (lm.y - lmS.y) * 0.18; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, lw, lh);
      ctx.strokeStyle = "rgba(235,30,30,.75)"; ctx.lineWidth = 1.2;
      ctx.beginPath();
      rows.forEach(function (row) {
        var dy = row.y - lmS.y, near = Math.exp(-(dy * dy) / 900);
        row.runs.forEach(function (r) {
          var cx = (r[0] + r[1]) / 2, dx = cx - lmS.x, push = reduce ? 0 : near * Math.exp(-(dx * dx) / 40000) * 28 * (dx > 0 ? 1 : -1);
          ctx.moveTo(r[0] + push, row.y + .5); ctx.lineTo(r[1] + push, row.y + .5);
        });
      });
      ctx.stroke();
      requestAnimationFrame(drawLines);
    }
    buildLines();
    window.addEventListener("resize", buildLines);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(buildLines);
    lc.addEventListener("pointermove", function (e) { var r = lc.getBoundingClientRect(); lm.x = e.clientX - r.left; lm.y = e.clientY - r.top; });
    lc.addEventListener("pointerleave", function () { lm.x = lm.y = -9999; });
    lc.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") setTimeout(function () { lm.x = lm.y = -9999; }, 900); });
    new IntersectionObserver(function (en) { linesVisible = en[0].isIntersecting; if (linesVisible) requestAnimationFrame(drawLines); }).observe(lc);
  }

  /* Year in footer */
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* Contact form: check fields, then open the visitor's email app (no server needed).
     If the owner sets data-endpoint to a form service URL, the form posts there instead. */
  var form = document.querySelector("[data-contact-form]");
  if (form) {
    var status = form.querySelector("[data-status]");
    function setErr(input, msg) {
      var err = document.getElementById(input.id + "-err");
      input.setAttribute("aria-invalid", msg ? "true" : "false");
      if (err) err.textContent = msg;
    }
    function check(input) {
      var v = input.value.trim();
      if (input.required && !v) return setErr(input, "Please fill this in."), false;
      if (input.type === "email" && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return setErr(input, "Please enter a valid email address."), false;
      if (v.length > 4000) return setErr(input, "Please keep this under 4000 characters."), false;
      setErr(input, "");
      return true;
    }
    var fields = form.querySelectorAll("input[id], textarea[id]");
    fields.forEach(function (f) { f.addEventListener("blur", function () { if (f.value) check(f); }); });
    form.addEventListener("submit", function (e) {
      var ok = true, firstBad = null;
      fields.forEach(function (f) { if (!check(f)) { ok = false; firstBad = firstBad || f; } });
      if (form.querySelector('[name="website"]').value) { e.preventDefault(); return; } /* bot trap */
      if (!ok) { e.preventDefault(); firstBad.focus(); status.textContent = "Please check the highlighted fields."; return; }
      if (form.getAttribute("data-endpoint")) { form.action = form.getAttribute("data-endpoint"); return; }
      e.preventDefault();
      var get = function (n) { var el = form.elements[n]; return el ? el.value.trim() : ""; };
      var services = Array.prototype.map.call(form.querySelectorAll('[name="interest"]:checked'), function (c) { return c.value; }).join(", ");
      var body = "Name: " + get("name") + "\nEmail: " + get("email") + "\nCompany: " + get("company") +
        "\nInterested in: " + (services || "-") + "\n\n" + get("message");
      var to = form.getAttribute("data-mailto");
      window.location.href = "mailto:" + to + "?subject=" + encodeURIComponent("New project enquiry from " + get("name")) + "&body=" + encodeURIComponent(body);
      status.textContent = "Your email app should open with your message ready to send. If it doesn't, email us at " + to + ".";
    });
  }
})();
