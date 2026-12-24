/* EVA Digital HUB: live smoke (original WebGL shader, no libraries).
   Any element with [data-smoke] gets a canvas of slowly rolling smoke. The smoke swirls
   around the mouse / finger, a soft light follows it, and a click or tap sends a bright puff.
   Draws at reduced resolution and only while on screen. Off for reduced motion or no WebGL
   (the still smoke photo underneath stays). */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;

  var VERT = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }";
  var FRAG = [
    "precision mediump float;",
    "uniform vec2 r; uniform float t; uniform vec2 m; uniform float mv; uniform float puff; uniform float tone;",
    "float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }",
    "float n(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);",
    "  return mix(mix(h(i), h(i+vec2(1,0)), u.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), u.x), u.y); }",
    "float fbm(vec2 p){ float v = 0.0, a = 0.5; mat2 R = mat2(1.6, 1.2, -1.2, 1.6);",
    "  for (int i = 0; i < 4; i++){ v += a * n(p); p = R * p; a *= 0.5; } return v; }",
    "void main(){",
    "  vec2 uv = gl_FragCoord.xy / r.y;",
    "  vec2 mp = m / r.y; vec2 d = uv - mp; float dist = length(d);",
    "  float sw = exp(-dist*dist*9.0) * (0.35 + mv * 2.5 + puff);",
    "  uv += vec2(-d.y, d.x) * sw * 0.55 - d * puff * exp(-dist*dist*5.0) * 0.35;",
    "  vec2 q = vec2(fbm(uv*1.1 + vec2(0.0, -t*0.05)), fbm(uv*1.1 + vec2(5.2, 1.3) - t*0.04));",
    "  vec2 w = vec2(fbm(uv*1.1 + 3.5*q + vec2(1.7, 9.2) + t*0.035), fbm(uv*1.1 + 3.5*q + vec2(8.3, 2.8) - t*0.03));",
    "  float f = fbm(uv*1.1 + 3.5*w);",
    "  float smoke = smoothstep(0.22, 1.05, f) * smoothstep(0.22, 1.05, f) * 1.6 * (0.55 + 0.45 * smoothstep(0.0, 1.2, uv.x + 0.4 * sin(t*0.05)));",
    "  float light = exp(-dist*dist*5.0) * (0.45 + puff * 1.6 + mv);",
    "  vec3 base = vec3(0.020, 0.020, 0.028);",
    "  vec3 grey = vec3(0.55, 0.57, 0.63) * tone;",
    "  vec3 col = base + grey * smoke * (0.75 + light * 1.6);",
    "  col += vec3(1.0, 0.42, 0.17) * light * smoke * 0.22 + vec3(0.73, 0.66, 1.0) * light * 0.05;",
    "  float vig = smoothstep(1.35, 0.25, length((gl_FragCoord.xy / r) - 0.5) * 1.6);",
    "  gl_FragColor = vec4(col * (0.55 + 0.45 * vig), 1.0);",
    "}"
  ].join("\n");

  function make(host) {
    var c = document.createElement("canvas");
    c.className = "smoke-canvas"; c.setAttribute("aria-hidden", "true");
    var gl = c.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) return;
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
    var vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ["r", "t", "m", "mv", "puff", "tone"].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    host.insertBefore(c, host.firstChild);
    host.classList.add("has-smoke");

    var scale = 0.35, W = 1, H = 1;
    function resize() {
      W = host.clientWidth; H = host.clientHeight;
      c.width = Math.max(2, Math.round(W * scale)); c.height = Math.max(2, Math.round(H * scale));
      gl.viewport(0, 0, c.width, c.height);
    }
    resize(); window.addEventListener("resize", resize);

    var mx = W * 0.6, my = H * 0.5, sx = mx, sy = my, vel = 0, puff = 0, last = performance.now(), visible = false, t0 = performance.now();
    var lastMove = -1e9;
    host.addEventListener("pointermove", function (e) { lastMove = performance.now();
      var r = host.getBoundingClientRect(), nx = e.clientX - r.left, ny = e.clientY - r.top;
      vel = Math.min(1, vel + Math.hypot(nx - mx, ny - my) / 600);
      mx = nx; my = ny;
    }, { passive: true });
    host.addEventListener("pointerdown", function (e) {
      var r = host.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; sx = mx; sy = my; puff = 1;
    });
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) requestAnimationFrame(draw); }).observe(host);
    var tone = parseFloat(host.getAttribute("data-smoke")) || 1;

    function draw(now) {
      if (!visible) return;
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (now - lastMove > 2500) { var tt = now / 1000; mx = W * (0.5 + 0.38 * Math.sin(tt * 0.31)); my = H * (0.5 + 0.3 * Math.sin(tt * 0.47 + 1.3)); vel = Math.max(vel, 0.18); }
      sx += (mx - sx) * 0.12; sy += (my - sy) * 0.12;
      vel *= Math.pow(0.08, dt); puff *= Math.pow(0.15, dt);
      gl.uniform2f(U.r, c.width, c.height);
      gl.uniform1f(U.t, (now - t0) / 1000);
      gl.uniform2f(U.m, sx * scale, (H - sy) * scale);
      gl.uniform1f(U.mv, vel);
      gl.uniform1f(U.puff, puff);
      gl.uniform1f(U.tone, tone);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      requestAnimationFrame(draw);
    }
  }

  function boot() { document.querySelectorAll("[data-smoke]").forEach(make); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
