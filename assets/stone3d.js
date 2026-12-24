/* EVA Digital HUB: Services stone (original, three.js r160).
   A rough stone block with the EVA mark carved into its face. As you scroll through the
   Services section it flies in spinning, then settles facing you; the mouse tilts it a little.
   Also drives the section's own scroll story: big words scatter into letters, service cards
   appear in pairs. Off for reduced motion / no WebGL (cards just show as a grid). */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const section = document.querySelector(".svcx");
const host = document.querySelector("[data-stone]");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const wideQ = window.matchMedia("(min-width: 960px)");
function webglOK() { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }

if (section && host && !reduce) {
  section.classList.add("is-live");
  splitWords();
  if (webglOK()) build(); else section.classList.add("no-stone");
}

/* big words -> letter spans with a random scatter direction each */
function splitWords() {
  section.querySelectorAll(".svcx__words > span").forEach(w => {
    const t = w.textContent; w.textContent = ""; w.setAttribute("aria-label", t);
    t.split("").forEach(ch => {
      const s = document.createElement("i"); s.textContent = ch; s.setAttribute("aria-hidden", "true");
      const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 60;
      s.style.setProperty("--dx", (Math.cos(a) * d).toFixed(1) + "vw");
      s.style.setProperty("--dy", (Math.sin(a) * d * 0.7).toFixed(1) + "vh");
      s.style.setProperty("--rz", ((Math.random() - 0.5) * 540).toFixed(0) + "deg");
      s.style.setProperty("--rx", ((Math.random() - 0.5) * 360).toFixed(0) + "deg");
      w.appendChild(s);
    });
  });
}

function progress() {
  const r = section.getBoundingClientRect();
  const span = Math.max(1, r.height - innerHeight);
  return Math.min(1, Math.max(0, -r.top / span));
}

/* tiny value-noise for the rock surface */
function hash(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = t => t * t * (3 - 2 * t);
  let v = 0;
  for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) for (let dz = 0; dz < 2; dz++) {
    const w = (dx ? u(xf) : 1 - u(xf)) * (dy ? u(yf) : 1 - u(yf)) * (dz ? u(zf) : 1 - u(zf));
    v += w * hash(xi + dx, yi + dy, zi + dz);
  }
  return v;
}
function fbm(x, y, z) { return noise(x, y, z) * 0.55 + noise(x * 2.3, y * 2.3, z * 2.3) * 0.3 + noise(x * 5.1, y * 5.1, z * 5.1) * 0.15; }

function build() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0, 0);
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100); camera.position.set(0, 0, 12);
  scene.add(new THREE.AmbientLight(0xffffff, 0.12));
  const key = new THREE.DirectionalLight(0xffffff, 1.35); key.position.set(-5, 6, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fb4ff, 0.8); rim.position.set(6, -2, -3); scene.add(rim);
  const warm = new THREE.PointLight(0xff6a2b, 0, 12); warm.position.set(0, 0, 3); scene.add(warm);

  /* rough block: a subdivided box pushed in and out by noise, edges chipped harder */
  const g = new THREE.BoxGeometry(3.4, 3.4, 1.4, 56, 56, 18);
  const pos = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const edge = Math.max(Math.abs(v.x) / 1.6, Math.abs(v.y) / 1.6);
    const n = fbm(v.x * 1.6 + 3, v.y * 1.6 + 7, v.z * 1.6 + 11) - 0.5;
    const chip = Math.pow(edge, 6) * 0.22;
    const len = v.length();
    v.multiplyScalar(1 + (n * 0.11 - chip * (0.4 + n)) / Math.max(0.6, len * 0.35));
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  /* stone colour varies a little across the surface */
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const k = 0.075 + fbm(v.x * 4, v.y * 4, v.z * 4) * 0.11;
    col[i * 3] = k; col[i * 3 + 1] = k * 1.0; col[i * 3 + 2] = k * 1.06;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const stone = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0.05 }));
  const grp = new THREE.Group(); grp.add(stone); scene.add(grp);

  /* the carving: the EVA mark (ring + 3 bars + dot) as dark grooves on the front face */
  const carve = new THREE.Group(); carve.position.z = 0.84; grp.add(carve);
  const groove = new THREE.MeshBasicMaterial({ color: 0x020203 });
  const glow = new THREE.MeshBasicMaterial({ color: 0xff6a2b, transparent: true, opacity: 0 });
  const evaTex = new THREE.TextureLoader().load("assets/brand/eva-mask-lum.png");
  const carveGeo = new THREE.PlaneGeometry(2.9, 1.45);
  groove.alphaMap = evaTex; groove.transparent = true; groove.alphaTest = 0.45;
  carve.add(new THREE.Mesh(carveGeo, groove));
  glow.alphaMap = evaTex; glow.color.set(0xff2a1f);
  const glowPlane = new THREE.Mesh(carveGeo, glow); glowPlane.position.z = 0.004; glowPlane.scale.set(0.985, 0.94, 1); carve.add(glowPlane);
  carve.scale.setScalar(1.0);

  function resize() { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  resize(); addEventListener("resize", resize);

  const mouse = new THREE.Vector2(), look = new THREE.Vector2();
  addEventListener("pointermove", e => mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight * 2 - 1)), { passive: true });

  const cards = [...section.querySelectorAll(".svcx__card")];
  const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
  const clock = new THREE.Clock();
  let visible = false;
  new IntersectionObserver(en => { visible = en[0].isIntersecting; if (visible) requestAnimationFrame(frame); }).observe(section);

  function frame() {
    if (!visible) return;
    const t = clock.getElapsedTime();
    const pin = section.classList.contains("is-pinned");
    const wide = wideQ.matches;
    const p = pin ? progress() : 0.6;
    section.style.setProperty("--p", p.toFixed(4));
    /* words: hold, then scatter (0.12 → 0.34) */
    section.style.setProperty("--scatter", ease((p - 0.12) / 0.22).toFixed(4));
    /* stone flies in 0.18 → 0.5, spinning; then faces front */
    const k = ease((p - 0.18) / 0.32);
    grp.position.set((1 - k) * 2.5, (1 - k) * 7, (1 - k) * -6);
    const spin = (1 - k) * Math.PI * 3;
    look.lerp(mouse, 0.06);
    grp.rotation.set(spin * 0.6 + look.y * -0.18 + Math.sin(t * 0.6) * 0.03, spin + look.x * 0.28 + Math.sin(t * 0.4) * 0.04, (1 - k) * 1.2);
    const s = wide ? 1 : 0.62; grp.scale.setScalar(s * (0.6 + k * 0.4));
    if (!wide) grp.position.y += 1.25 * k;
    renderer.domElement.style.opacity = Math.min(1, (p - 0.14) / 0.06 + (pin ? 0 : 1)).toFixed(3);
    /* the carving glows warm once the cards start */
    const heat = ease((p - 0.45) / 0.15);
    glow.opacity = heat * (0.28 + Math.sin(t * 2) * 0.08);
    warm.intensity = 0;
    /* cards: pairs at 0.5, 0.66, 0.82 */
    cards.forEach((c, i) => {
      const slot = wide ? Math.floor(i / 2) : i, step = wide ? 0.16 : 0.085, last = wide ? 2 : cards.length - 1;
      const start = (wide ? 0.5 : 0.45) + slot * step;
      const inK = ease((p - start) / (step * 0.5)), outK = slot < last ? ease((p - start - step) / (step * 0.5)) : 0;
      c.style.setProperty("--in", inK.toFixed(3));
      c.style.setProperty("--out", outK.toFixed(3));
    });
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
}
