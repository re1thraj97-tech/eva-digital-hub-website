/* EVA Digital HUB: 3D scene (original, three.js r160).
   The EVA mark (ring + three bars + dot, from our logo) built in 3D, with glass shards,
   light streaks and dust. On the home page the scene is FIXED behind the dark sections and
   changes as you scroll (mark moves, turns and lights up warm), then fades before the light band.
   Inner pages use a small version in the page header ([data-mini]).
   Mouse moves the camera; click/tap sends a pulse. Off for reduced motion or no WebGL (SVG art stays). */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const host = document.querySelector("[data-hero3d]");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function webglOK() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); }
  catch (e) { return false; }
}
if (host && !reduce && webglOK()) start();

function start() {
  const mini = host.hasAttribute("data-mini");
  const fixed = host.hasAttribute("data-fixed");
  const small = window.innerWidth < 760;
  const ACCENT = new THREE.Color("#b9a7ff");
  const WARM = new THREE.Color("#ff6a2b");

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.className = "hero3d";
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x08090c, 0.04);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0, 16);

  scene.add(new THREE.AmbientLight(0xffffff, 0.18));
  const sun = new THREE.DirectionalLight(0xffffff, 1.1); sun.position.set(-4, 6, 8); scene.add(sun);
  const cool = new THREE.PointLight(ACCENT, 40, 40); cool.position.set(5, 4, 6); scene.add(cool);
  const warm = new THREE.PointLight(WARM, 0, 26); warm.position.set(-2, -1, 4); scene.add(warm);

  const world = new THREE.Group(); scene.add(world);

  /* ---- The EVA mark in 3D ---- */
  const mark = new THREE.Group(); world.add(mark);
  const glass = new THREE.MeshStandardMaterial({ color: 0x17161d, roughness: 0.22, metalness: 0.75 });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xf1f1f0, transparent: true, opacity: 0.55 });
  function withEdges(mesh) {
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 20), edgeMat));
    return mesh;
  }
  function bar(len) {
    const s = new THREE.Shape(), r = 0.32, h = 0.64;
    s.moveTo(-len / 2 + r, -h / 2); s.lineTo(len / 2 - r, -h / 2); s.absarc(len / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(-len / 2 + r, h / 2); s.absarc(-len / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5, false);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.7, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 16 });
    g.center(); return withEdges(new THREE.Mesh(g, glass));
  }
  /* EVA logo: the real logo shape (alpha mask) stacked in thin layers = a solid 3D extrusion */
  const logoTex = new THREE.TextureLoader().load("assets/brand/eva-mask-lum.png");
  logoTex.anisotropy = 4;
  const LW = 8.4, LH = LW / 2, LAYERS = small ? 14 : 26, DEPTH = 0.9;
  const logoGeo = new THREE.PlaneGeometry(LW, LH);
  for (let i = 0; i < LAYERS; i++) {
    const k = i / (LAYERS - 1); /* 0 = back, 1 = front */
    const isFront = i === LAYERS - 1;
    const mat = isFront
      ? new THREE.MeshStandardMaterial({ color: 0xff2a1f, emissive: 0xc00000, emissiveIntensity: 0.55, roughness: 0.35, metalness: 0.25, alphaMap: logoTex, transparent: true, alphaTest: 0.45, side: THREE.DoubleSide })
      : new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(0.10 + k * 0.32, 0.01, 0.01), roughness: 0.6, metalness: 0.4, alphaMap: logoTex, transparent: true, alphaTest: 0.45, side: THREE.DoubleSide });
    const layer = new THREE.Mesh(logoGeo, mat);
    layer.position.z = -DEPTH + k * DEPTH;
    mark.add(layer);
  }
  const dotMat = new THREE.MeshStandardMaterial({ color: 0x6d5fb0, emissive: ACCENT, emissiveIntensity: 0.9, roughness: 0.3 });
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 32), dotMat); /* (old mark dot, not shown) */
  /* a warm light "seam" that glows across the mark when lit */
  const seamMat = new THREE.MeshBasicMaterial({ color: WARM, transparent: true, opacity: 0 });
  const seam = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, 0.9), seamMat); /* (old seam, not shown) */
  const orbitMat = new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.35 });
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.01, 6, 220), orbitMat); orbit.rotation.set(1.25, 0.25, 0); world.add(orbit);

  /* ---- Shards ---- */
  const SHARDS = small ? 26 : (mini ? 36 : 64);
  const shardMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.5, flatShading: true });
  const shards = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1, 0), shardMat, SHARDS);
  const cDark = new THREE.Color(0x2e2d37), cViolet = new THREE.Color(0x7b6ae0), cWarm = new THREE.Color(0xff7a45);
  const data = [];
  for (let i = 0; i < SHARDS; i++) {
    const r = 5.5 + Math.random() * 8, th = Math.random() * Math.PI * 2, ph = (Math.random() - 0.5) * 1.6;
    data.push({
      home: new THREE.Vector3(Math.cos(th) * r, Math.sin(ph) * r * 0.65, Math.sin(th) * r * 0.6 - 3),
      off: new THREE.Vector3(), vel: new THREE.Vector3(),
      rot: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
      spin: new THREE.Vector3((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5),
      scale: new THREE.Vector3(0.08 + Math.random() * 0.18, 0.5 + Math.random() * 1.6, 0.08 + Math.random() * 0.14),
      bob: Math.random() * Math.PI * 2
    });
    shards.setColorAt(i, i % 8 === 0 ? cWarm : i % 5 === 0 ? cViolet : cDark);
  }
  shards.instanceColor.needsUpdate = true;
  world.add(shards);

  /* ---- Live light that follows the pointer + electric arcs ---- */
  const cursorLight = new THREE.PointLight(0xd8ceff, 0, 14); scene.add(cursorLight);
  const sparkLight = new THREE.PointLight(0x9f8cff, 0, 10); scene.add(sparkLight);
  const BOLTS = 7, SEG = 14;
  const boltPos = new Float32Array(BOLTS * SEG * 2 * 3);
  const boltGeo = new THREE.BufferGeometry(); boltGeo.setAttribute("position", new THREE.BufferAttribute(boltPos, 3));
  const boltMat = new THREE.LineBasicMaterial({ color: 0xe6deff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const bolts = new THREE.LineSegments(boltGeo, boltMat); bolts.frustumCulled = false; scene.add(bolts);
  const glowBoltMat = new THREE.LineBasicMaterial({ color: 0x7b6ae0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const glowBolts = new THREE.LineSegments(boltGeo, glowBoltMat); glowBolts.frustumCulled = false; glowBolts.position.set(0.03, 0.025, 0); scene.add(glowBolts);
  const thick = new THREE.LineSegments(boltGeo, boltMat); thick.frustumCulled = false; thick.position.set(-0.018, 0.012, 0); scene.add(thick);
  const thick2 = new THREE.LineSegments(boltGeo, glowBoltMat); thick2.frustumCulled = false; thick2.position.set(-0.03, -0.03, 0); scene.add(thick2);
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -1.5), hit = new THREE.Vector3();
  const targets = Array.from({ length: BOLTS }, () => new THREE.Vector3());
  let charging = false, charge = 0, retarget = 0;

  /* ---- Light streaks ---- */
  const STREAKS = small ? 16 : 44;
  const sPos = new Float32Array(STREAKS * 6), sInfo = [];
  const newStreak = any => ({ x: (Math.random() - 0.5) * 34, y: (Math.random() - 0.5) * 20, z: any ? -24 + Math.random() * 34 : -26, len: 0.5 + Math.random() * 1.8, speed: 2 + Math.random() * 6, dx: (Math.random() - 0.5) * 0.5, dy: (Math.random() - 0.5) * 0.5 });
  for (let i = 0; i < STREAKS; i++) sInfo.push(newStreak(true));
  const sGeo = new THREE.BufferGeometry(); sGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
  scene.add(new THREE.LineSegments(sGeo, new THREE.LineBasicMaterial({ color: 0xffc2a0, transparent: true, opacity: 0.5 })));

  /* ---- Dust ---- */
  const DUST = small ? 300 : 800, dPos = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) { dPos[i * 3] = (Math.random() - 0.5) * 44; dPos[i * 3 + 1] = (Math.random() - 0.5) * 26; dPos[i * 3 + 2] = (Math.random() - 0.5) * 34 - 4; }
  const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute("position", new THREE.BufferAttribute(dPos, 3));
  const dust = new THREE.Points(dGeo, new THREE.PointsMaterial({ color: 0xf1f1f0, size: 0.035, transparent: true, opacity: 0.45, depthWrite: false }));
  scene.add(dust);

  /* ---- Input ---- */
  const pointer = new THREE.Vector2(), look = new THREE.Vector2();
  let pulse = 0;
  const zone = fixed ? document : (host.closest("section") || host);
  let lastTouch = -10;
  const coarse = matchMedia("(pointer: coarse)").matches;
  window.addEventListener("pointermove", e => { pointer.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight * 2 - 1)); lastTouch = performance.now() / 1000; }, { passive: true });
  /* phones: tilting the phone moves the scene (Android works directly; iPhone asks once on first touch) */
  let tilt = null;
  function onTilt(e) { if (e.gamma == null) return; tilt = { x: Math.max(-1, Math.min(1, e.gamma / 25)), y: Math.max(-1, Math.min(1, (45 - e.beta) / 25)) }; }
  if (coarse && "DeviceOrientationEvent" in window) {
    if (typeof DeviceOrientationEvent.requestPermission === "function") {
      addEventListener("touchend", function ask() { DeviceOrientationEvent.requestPermission().then(r => { if (r === "granted") addEventListener("deviceorientation", onTilt); }).catch(() => {}); removeEventListener("touchend", ask); }, { once: true });
    } else addEventListener("deviceorientation", onTilt);
  }
  const blocked = e => e.target.closest("a,button,input,textarea,label,select,.band,.footer,.svcx,.stories,.motion,.hwork") || (fixed && host.style.opacity === "0.000");
  zone.addEventListener("pointerdown", e => {
    if (blocked(e)) return;
    pointer.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight * 2 - 1));
    charging = true; retarget = 0;
  });
  function blast() {
    if (!charging) return;
    charging = false;
    const k = 0.35 + charge * 0.9;
    pulse = Math.min(1.6, 0.6 + charge);
    data.forEach(d => d.vel.addScaledVector(d.home.clone().add(d.off).normalize(), (0.3 + Math.random() * 0.4) * k));
    charge = 0;
  }
  addEventListener("pointerup", blast); addEventListener("pointercancel", blast);

  /* ---- Layout ---- */
  let W = 1, H = 1;
  function resize() {
    W = host.clientWidth; H = host.clientHeight;
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
  }
  resize(); window.addEventListener("resize", resize);

  /* Fixed mode: progress through the dark intro (hero → marquee); fade out before the light band */
  const band = document.querySelector(".band");
  function story() {
    if (!fixed) return { p: 0, fade: 1 };
    const r = band ? band.getBoundingClientRect() : null;
    const end = r ? r.top + scrollY : innerHeight * 3;
    const span = Math.max(1, end - innerHeight);
    const p = Math.min(1, Math.max(0, scrollY / span));
    const fade = r ? Math.min(1, Math.max(0, (r.top - innerHeight * 0.15) / (innerHeight * 0.5))) : 1;
    return { p, fade };
  }

  /* ---- Loop (pauses when hidden) ---- */
  let visible = true, running = false;
  if (!fixed) new IntersectionObserver(en => { visible = en[0].isIntersecting; if (visible) loop(); }).observe(host);
  else window.addEventListener("scroll", () => loop(), { passive: true });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) loop(); });
  const clock = new THREE.Clock();
  function loop() { if (running) return; running = true; clock.getDelta(); requestAnimationFrame(frame); }
  const ease = t => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), v = new THREE.Vector3();

  function frame() {
    const st = story();
    if (fixed) {
      host.style.opacity = st.fade.toFixed(3);
      if (st.fade <= 0.001) { running = false; return; } /* restarts on scroll */
    }
    if (!visible || document.hidden) { running = false; return; }
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    const wide = W > 900;

    /* where the mark sits: right of the headline → left behind the statement → centre for the marquee */
    const p = ease(st.p);
    let mx, my, sc;
    if (mini) { mx = wide ? 6.2 : 3.2; my = wide ? 0.2 : 1.8; sc = wide ? 0.62 : 0.45; }
    else {
      const x0 = wide ? 3.6 : 0, y0 = wide ? 0.4 : 2.2, s0 = wide ? 0.95 : 0.62;
      const x1 = wide ? -4.2 : 0, s1 = wide ? 0.8 : 0.55;
      const s2 = wide ? 1.15 : 0.7;
      if (p < 0.5) { const k = p / 0.5; mx = lerp(x0, x1, k); my = lerp(y0, 0, k); sc = lerp(s0, s1, k); }
      else { const k = (p - 0.5) / 0.5; mx = lerp(x1, 0, k); my = 0; sc = lerp(s1, s2, k); }
    }
    world.position.set(mx, my, 0);
    mark.scale.setScalar(sc);
    orbit.scale.setScalar(sc);

    /* turn: three-quarter view at the top, faces you by the marquee */
    const faceT = mini ? 0 : Math.max(0, (p - 0.5) / 0.5);
    mark.rotation.y = lerp(-0.65 + Math.sin(t * 0.35) * 0.18, Math.sin(t * 0.4) * 0.12, faceT) + look.x * 0.25;
    mark.rotation.x = lerp(0.28 + Math.sin(t * 0.3) * 0.08, 0.05, faceT) - look.y * 0.2;
    mark.rotation.z = lerp(-0.12, 0, faceT);
    orbit.rotation.z += dt * 0.12;

    /* warm light grows through the story (and with a click pulse) */
    pulse = Math.max(0, pulse - dt * 1.3);
    const heat = Math.min(1, (mini ? 0.35 : 0.15 + p * 0.85) + pulse);
    warm.intensity = 60 * heat;
    warm.position.set(mx + Math.sin(t * 0.7) * 3, my + Math.cos(t * 0.5) * 1.5 - 0.5, 4);
    seamMat.opacity = 0.15 + heat * 0.65;
    dotMat.emissiveIntensity = 0.7 + Math.sin(t * 2.2) * 0.2 + pulse * 1.5;
    edgeMat.opacity = 0.35 + heat * 0.35;

    /* touch screens: when no finger is down, follow the phone tilt or let the light drift by itself */
    if (coarse && !charging && performance.now() / 1000 - lastTouch > 1.5) {
      if (tilt) pointer.set(tilt.x, tilt.y);
      else pointer.set(Math.sin(t * 0.45) * 0.55, Math.cos(t * 0.33) * 0.35 + 0.1);
    }
    /* where the pointer is in the 3D world */
    ray.setFromCamera(pointer, camera);
    if (ray.ray.intersectPlane(plane, hit)) cursorLight.position.copy(hit).setZ(3);
    cursorLight.intensity += ((fixed && st.fade < 0.05 ? 0 : 26 + charge * 60) - cursorLight.intensity) * 0.1;

    /* electricity: hold to charge -> arcs jump from the pointer to the mark and the nearest shards */
    charge = charging ? Math.min(1, charge + dt * 0.8) : Math.max(0, charge - dt * 3);
    if (charging || charge > 0.01) {
      retarget -= dt;
      if (retarget <= 0) {
        retarget = 0.07 + Math.random() * 0.08;
        const near = [];
        for (let i = 0; i < SHARDS; i++) { v.copy(data[i].home).add(data[i].off); world.localToWorld(v); near.push([v.distanceToSquared(hit), i]); }
        near.sort((a, b) => a[0] - b[0]);
        targets.forEach((tg, b) => {
          if (b < 3) { tg.set((Math.random() - 0.5) * LW * 0.8, (Math.random() - 0.5) * LH * 0.45, 0.05); mark.localToWorld(tg); }
          else { const j = near[Math.min(near.length - 1, b - 3 + Math.floor(Math.random() * 3))][1]; tg.copy(data[j].home).add(data[j].off); world.localToWorld(tg); }
        });
      }
      let o = 0;
      const dir = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1), a0 = new THREE.Vector3(), a1 = new THREE.Vector3();
      targets.forEach((tg, b) => {
        const on = b < 2 + Math.round(charge * (BOLTS - 2));
        dir.subVectors(tg, hit); const len = dir.length(); side.crossVectors(dir, up).normalize();
        for (let k = 0; k < SEG; k++) {
          const f0 = k / SEG, f1 = (k + 1) / SEG;
          const j0 = k === 0 ? 0 : (Math.random() - 0.5) * len * 0.16 * Math.sin(f0 * Math.PI);
          const j1 = k === SEG - 1 ? 0 : (Math.random() - 0.5) * len * 0.16 * Math.sin(f1 * Math.PI);
          a0.copy(hit).addScaledVector(dir, f0).addScaledVector(side, j0); a0.z += (Math.random() - 0.5) * 0.2;
          a1.copy(hit).addScaledVector(dir, f1).addScaledVector(side, j1); a1.z += (Math.random() - 0.5) * 0.2;
          if (!on) { a0.copy(hit); a1.copy(hit); }
          boltPos[o++] = a0.x; boltPos[o++] = a0.y; boltPos[o++] = a0.z;
          boltPos[o++] = a1.x; boltPos[o++] = a1.y; boltPos[o++] = a1.z;
        }
      });
      boltGeo.attributes.position.needsUpdate = true;
      const flick = 0.55 + Math.random() * 0.45;
      boltMat.opacity = Math.min(1, charge * 1.6) * flick;
      glowBoltMat.opacity = Math.min(0.6, charge) * flick;
      sparkLight.position.copy(hit).setZ(2); sparkLight.intensity = charge * 40 * flick;
      edgeMat.opacity = Math.min(1, edgeMat.opacity + charge * 0.4);
    } else { boltMat.opacity = 0; glowBoltMat.opacity = 0; sparkLight.intensity = 0; }

    look.lerp(pointer, 0.05);
    camera.position.set(look.x * 1.4, look.y * 0.9, 16 - (fixed ? p * 2.5 : 0));
    camera.lookAt(0, 0, 0);

    for (let i = 0; i < SHARDS; i++) {
      const d = data[i];
      d.vel.addScaledVector(d.off, -dt * 2.2); d.vel.multiplyScalar(1 - dt * 1.8); d.off.addScaledVector(d.vel, dt * 10);
      d.rot.addScaledVector(d.spin, dt * (1 + pulse * 6));
      v.copy(d.home).add(d.off); v.y += Math.sin(t * 0.6 + d.bob) * 0.25;
      eu.set(d.rot.x, d.rot.y, d.rot.z); q.setFromEuler(eu);
      m4.compose(v, q, d.scale); shards.setMatrixAt(i, m4);
    }
    shards.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < STREAKS; i++) {
      const a = sInfo[i]; a.z += a.speed * dt * (1 + pulse * 3 + (fixed ? p * 1.5 : 0));
      if (a.z > 12) sInfo[i] = newStreak(false);
      const b = sInfo[i], o = i * 6;
      sPos[o] = b.x; sPos[o + 1] = b.y; sPos[o + 2] = b.z; sPos[o + 3] = b.x + b.dx * b.len; sPos[o + 4] = b.y + b.dy * b.len; sPos[o + 5] = b.z - b.len * 2;
    }
    sGeo.attributes.position.needsUpdate = true;
    dust.rotation.y = t * 0.01;

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  const owner = fixed ? document.querySelector(".hero") : host.closest("section");
  if (owner) owner.classList.add("has-3d");
  document.documentElement.classList.add("scene-on");
  loop();
}
