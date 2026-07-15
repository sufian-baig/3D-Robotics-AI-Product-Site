/* =========================================================
   NEXORA — script.js
   Loaded as an ES module (see <script type="module"> in index.html)
   ========================================================= */

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
// GLTFLoader is imported but not used yet — see the "SWAPPING IN A REAL
// ROBOT MODEL" note near the bottom of this file for how to activate it.
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/* =========================================================
   1. LOADING SCREEN
   ========================================================= */
(function initLoader() {
  const screen = document.getElementById("loading-screen");
  const percentEl = document.getElementById("loading-percent");
  const ring = document.querySelector(".loader-ring");
  const CIRCUMFERENCE = 138; // matches the SVG circle's stroke-dasharray

  let progress = 0;
  const timer = setInterval(() => {
    // Simulated progress — in a real deployment this would track actual
    // asset loading (fonts, the GLTF model, textures) via THREE.LoadingManager.
    progress += Math.random() * 18;
    if (progress >= 100) {
      progress = 100;
      clearInterval(timer);
      setTimeout(() => screen.classList.add("hidden"), 350);
    }
    percentEl.textContent = Math.floor(progress);
    ring.style.strokeDashoffset = String(CIRCUMFERENCE * (1 - progress / 100));
  }, 140);
})();

/* =========================================================
   2. STICKY NAV — scroll shadow + active section highlight + mobile toggle
   ========================================================= */
(function initNav() {
  const header = document.getElementById("site-header");
  const toggle = document.getElementById("nav-toggle");
  const links = document.getElementById("nav-links");
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const sections = navLinks
    .map((a) => document.getElementById(a.dataset.section))
    .filter(Boolean);

  window.addEventListener("scroll", () => {
    header.classList.toggle("scrolled", window.scrollY > 12);
  }, { passive: true });

  toggle.addEventListener("click", () => {
    const isOpen = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(isOpen));
  });

  links.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => {
      links.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    })
  );

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => a.classList.remove("active"));
        const match = navLinks.find((a) => a.dataset.section === entry.target.id);
        if (match) match.classList.add("active");
      });
    },
    { rootMargin: "-45% 0px -45% 0px" }
  );
  sections.forEach((s) => sectionObserver.observe(s));
})();

/* =========================================================
   3. SCROLL-REVEAL ANIMATIONS (fade-up / fade-left / fade-right)
   Cards inside .about-grid / .product-grid etc. stagger automatically
   via CSS transition-delay rules once .stagger is present.
   ========================================================= */
(function initScrollReveal() {
  const targets = document.querySelectorAll(".fade-up, .fade-left, .fade-right, .zoom-in");
  const revealObserver = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  targets.forEach((t) => revealObserver.observe(t));

  document.querySelectorAll(".about-grid, .product-grid, .tech-grid, .why-grid")
    .forEach((grid) => grid.classList.add("stagger"));
})();

/* =========================================================
   4. ANIMATED COUNTERS (About section statistics)
   ========================================================= */
(function initCounters() {
  const counters = document.querySelectorAll(".counter");
  const counterObserver = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animateCounter(entry.target);
        obs.unobserve(entry.target);
      });
    },
    { threshold: 0.6 }
  );
  counters.forEach((c) => counterObserver.observe(c));

  function animateCounter(el) {
    const target = Number(el.dataset.target);
    const duration = 1400;
    const start = performance.now();

    function tick(now) {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
      el.textContent = Math.floor(eased * target);
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = String(target);
    }
    requestAnimationFrame(tick);
  }
})();

/* =========================================================
   5. HERO PARTICLE BACKGROUND (2D canvas, independent of Three.js)
   Lightweight ambient particles + connecting lines behind the hero copy.
   ========================================================= */
(function initParticles() {
  const canvas = document.getElementById("particle-canvas");
  const ctx = canvas.getContext("2d");
  let particles = [];
  let width, height;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function resize() {
    width = canvas.width = canvas.offsetWidth;
    height = canvas.height = canvas.offsetHeight;
    const count = Math.min(70, Math.floor((width * height) / 18000));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      r: Math.random() * 1.6 + 0.6,
    }));
  }

  function step() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "rgba(0, 229, 255, 0.55)";

    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > width) p.vx *= -1;
      if (p.y < 0 || p.y > height) p.vy *= -1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });

    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const a = particles[i], b = particles[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 110) {
          ctx.strokeStyle = `rgba(0, 229, 255, ${0.12 * (1 - d / 110)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    if (!prefersReducedMotion) requestAnimationFrame(step);
  }

  window.addEventListener("resize", resize, { passive: true });
  resize();
  step();
})();

/* =========================================================
   6. THE 3D ROBOT (Three.js)
   Built procedurally from primitives — no external .glb required.
   See the note at the bottom of this section for swapping in a
   real GLTF model later.
   ========================================================= */
(function initRobot() {
  const canvas = document.getElementById("robot-canvas");
  const container = canvas.parentElement;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- Renderer -----------------------------------------------------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // ---- Scene / Camera -------------------------------------------------
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 1.4, 6.2);

  // ---- Lighting ---------------------------------------------------
  const ambient = new THREE.AmbientLight(0x334155, 1.1);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
  keyLight.position.set(3, 5, 4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 15;
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(0x00e5ff, 6, 12, 2);
  rimLight.position.set(-2.4, 1.6, -2);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0x00e5ff, 0.35);
  fillLight.position.set(-3, 1, 2);
  scene.add(fillLight);

  // Soft ground shadow catcher
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(3.2, 48),
    new THREE.ShadowMaterial({ opacity: 0.35 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1.55;
  ground.receiveShadow = true;
  scene.add(ground);

  // Faint glowing ring under the robot for atmosphere
  const glowRing = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.3, 64),
    new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.25, side: THREE.DoubleSide })
  );
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.y = -1.54;
  scene.add(glowRing);

  // ---- Materials ----------------------------------------------------
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.28 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x00e5ff,
    emissive: 0x00e5ff,
    emissiveIntensity: 0.9,
    metalness: 0.3,
    roughness: 0.3,
  });
  const jointMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.35 });

  // ---- Build the robot as a hierarchy of groups ----------------------
  // robotRoot -> floats/rotates as a whole
  //   torso -> breathes (scale) + sways
  //     head -> looks at cursor
  //       eyes (accent, glow on hover)
  //     armL / armR -> idle sway, waves on click
  const robotRoot = new THREE.Group();
  scene.add(robotRoot);

  const torso = new THREE.Group();
  robotRoot.add(torso);

  // Chest
  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 0.7, 6, 16), bodyMat);
  chest.castShadow = true;
  chest.position.y = 0.35;
  torso.add(chest);

  // Chest core light (pulses)
  const core = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), accentMat);
  core.position.set(0, 0.45, 0.5);
  torso.add(core);

  // Pelvis
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.32, 0.4, 16), darkMat);
  pelvis.position.y = -0.35;
  pelvis.castShadow = true;
  torso.add(pelvis);

  // Legs (static, planted)
  [-0.22, 0.22].forEach((x) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.75, 4, 10), darkMat);
    leg.position.set(x, -0.95, 0);
    leg.castShadow = true;
    robotRoot.add(leg);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.42), jointMat);
    foot.position.set(x, -1.5, 0.08);
    foot.castShadow = true;
    robotRoot.add(foot);
  });

  // Neck + Head group (rotates to track cursor)
  const head = new THREE.Group();
  head.position.set(0, 0.98, 0);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.16, 12), jointMat);
  neck.position.y = -0.1;
  head.add(neck);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 24), bodyMat);
  skull.castShadow = true;
  head.add(skull);

  // Visor (dark band across the face)
  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.33, 24, 24, 0, Math.PI * 2, 1.15, 0.7),
    darkMat
  );
  visor.rotation.x = 0.1;
  head.add(visor);

  // Eyes
  const eyeGeo = new THREE.SphereGeometry(0.045, 12, 12);
  const eyeL = new THREE.Mesh(eyeGeo, accentMat);
  const eyeR = new THREE.Mesh(eyeGeo, accentMat);
  eyeL.position.set(-0.12, 0.02, 0.29);
  eyeR.position.set(0.12, 0.02, 0.29);
  head.add(eyeL, eyeR);

  // Antenna
  const antennaStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8), jointMat);
  antennaStem.position.set(0, 0.4, 0);
  const antennaTip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), accentMat);
  antennaTip.position.set(0, 0.5, 0);
  head.add(antennaStem, antennaTip);

  // Shoulders + Arms (groups so they can wave/rotate from the shoulder)
  function buildArm(side) {
    const shoulderGroup = new THREE.Group();
    shoulderGroup.position.set(side * 0.62, 0.55, 0);
    torso.add(shoulderGroup);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 16), jointMat);
    shoulderGroup.add(shoulder);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.4, 4, 10), bodyMat);
    upperArm.position.y = -0.26;
    upperArm.castShadow = true;
    shoulderGroup.add(upperArm);

    const elbowGroup = new THREE.Group();
    elbowGroup.position.y = -0.5;
    shoulderGroup.add(elbowGroup);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.36, 4, 10), darkMat);
    forearm.position.y = -0.22;
    forearm.castShadow = true;
    elbowGroup.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), jointMat);
    hand.position.y = -0.44;
    elbowGroup.add(hand);

    return { shoulderGroup, elbowGroup };
  }
  const armL = buildArm(-1);
  const armR = buildArm(1);

  robotRoot.scale.setScalar(1.05);
  robotRoot.position.y = -0.15;

  // ---- Resize handling ------------------------------------------------
  function resizeRenderer() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resizeRenderer, { passive: true });
  resizeRenderer();

  // ---- OrbitControls (subtle — mostly for accessibility / manual look-around) --
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minPolarAngle = Math.PI / 2 - 0.35;
  controls.maxPolarAngle = Math.PI / 2 + 0.2;
  controls.minAzimuthAngle = -0.5;
  controls.maxAzimuthAngle = 0.5;
  controls.target.set(0, 0.3, 0);
  controls.update();

  // ---- Mouse tracking (head + torso follow cursor slightly) -----------
  const pointer = { x: 0, y: 0, active: false };
  const hudBalance = document.getElementById("hud-balance");
  const hudTrack = document.getElementById("hud-track");

  container.addEventListener("pointermove", (e) => {
    const rect = container.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointer.active = true;
    if (hudTrack) hudTrack.textContent = "CURSOR";
  });
  container.addEventListener("pointerleave", () => {
    pointer.active = false;
    if (hudTrack) hudTrack.textContent = "IDLE";
  });

  // ---- Hover glow ------------------------------------------------------
  let hovered = false;
  container.addEventListener("pointerenter", () => { hovered = true; });
  container.addEventListener("pointerleave", () => { hovered = false; });

  // ---- Click = wave, Double-click = 360 spin ---------------------------
  let waveT = null;   // 0..1 progress of an active wave, or null
  let spinT = null;   // 0..1 progress of an active spin, or null

  canvas.addEventListener("click", () => {
    if (spinT === null) waveT = 0;
  });
  canvas.addEventListener("dblclick", () => {
    waveT = null;
    spinT = 0;
  });
  canvas.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (spinT === null) waveT = 0; }
  });

  // ---- Animation loop ----------------------------------------------
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    const dt = Math.min(clock.getDelta(), 0.05);

    if (!prefersReducedMotion) {
      // Idle: gentle float up/down for the whole robot
      robotRoot.position.y = -0.15 + Math.sin(t * 1.1) * 0.035;

      // Idle: slow whole-body rotation drift
      robotRoot.rotation.y = Math.sin(t * 0.25) * 0.06;

      // Breathing: torso scales subtly
      const breathe = 1 + Math.sin(t * 1.6) * 0.015;
      torso.scale.set(breathe, 1 + Math.sin(t * 1.6) * 0.02, breathe);

      // Idle arm sway
      armL.shoulderGroup.rotation.z = 0.15 + Math.sin(t * 1.2) * 0.05;
      armR.shoulderGroup.rotation.z = -0.15 - Math.sin(t * 1.2 + 0.5) * 0.05;
      armL.elbowGroup.rotation.x = Math.sin(t * 1.4) * 0.06;
      armR.elbowGroup.rotation.x = Math.sin(t * 1.4 + 0.4) * 0.06;

      // Blink: quick eye scale-down every ~4s
      const blinkPhase = (t % 4.2);
      const blinking = blinkPhase > 4.0 && blinkPhase < 4.12;
      const eyeScale = blinking ? 0.15 : 1;
      eyeL.scale.y = eyeR.scale.y = eyeScale;
    }

    // Head + torso follow cursor (always active, independent of reduced motion
    // toggle for scale/float — a small look-at is not considered "motion sickness" risk,
    // but we still soften it under reduced motion).
    const followStrength = prefersReducedMotion ? 0.05 : 0.28;
    const targetYaw = pointer.active ? pointer.x * followStrength : Math.sin(t * 0.3) * 0.08;
    const targetPitch = pointer.active ? -pointer.y * followStrength * 0.6 : 0;
    head.rotation.y += (targetYaw - head.rotation.y) * 0.08;
    head.rotation.x += (targetPitch - head.rotation.x) * 0.08;
    torso.rotation.y += (targetYaw * 0.3 - torso.rotation.y) * 0.05;

    // Hover glow: pulse the accent emissive + core light intensity
    const targetEmissive = hovered ? 1.6 : 0.9;
    accentMat.emissiveIntensity += (targetEmissive - accentMat.emissiveIntensity) * 0.1;
    rimLight.intensity = 6 + Math.sin(t * 2) * 0.6 + (hovered ? 2 : 0);
    glowRing.material.opacity = 0.2 + Math.sin(t * 1.5) * 0.05 + (hovered ? 0.15 : 0);

    // Click -> wave animation (right arm raises and waves side to side)
    if (waveT !== null) {
      waveT += dt / 1.1; // ~1.1s wave duration
      const p = Math.min(waveT, 1);
      const raise = Math.sin(p * Math.PI) * 1.9;      // raise then lower
      const wag = Math.sin(p * Math.PI * 6) * 0.35 * Math.sin(p * Math.PI); // wag while raised
      armR.shoulderGroup.rotation.z = -0.15 - raise;
      armR.shoulderGroup.rotation.x = wag;
      if (p >= 1) waveT = null;
    }

    // Double-click -> full 360 spin of the whole robot
    if (spinT !== null) {
      spinT += dt / 1.4; // ~1.4s spin duration
      const p = Math.min(spinT, 1);
      const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; // ease-in-out
      robotRoot.rotation.y = eased * Math.PI * 2;
      if (p >= 1) { spinT = null; robotRoot.rotation.y = 0; }
    }

    // Fake "balance" telemetry readout — small idle jitter around 99.8%
    if (hudBalance && Math.random() < 0.04) {
      hudBalance.textContent = (99.4 + Math.random() * 0.5).toFixed(1);
    }

    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  // ---- Camera parallax on page scroll (subtle) --------------------------
  window.addEventListener("scroll", () => {
    const heroHeight = document.getElementById("home").offsetHeight;
    const p = Math.min(window.scrollY / heroHeight, 1);
    camera.position.y = 1.4 - p * 0.4;
    camera.position.z = 6.2 + p * 0.8;
  }, { passive: true });

  /* =======================================================
     SWAPPING IN A REAL ROBOT MODEL
     ---------------------------------------------------------
     Everything above builds the robot out of primitives so the page
     works with zero external assets. To use a real .glb model instead:

       1. Put your file at models/robot.glb
       2. Replace the "robotRoot" contents with a GLTFLoader load, e.g.:

          const loader = new GLTFLoader();
          loader.load("models/robot.glb", (gltf) => {
            const model = gltf.scene;
            model.traverse((node) => { if (node.isMesh) node.castShadow = true; });
            robotRoot.add(model);

            // If the model ships an AnimationClip (e.g. an idle loop),
            // play it with THREE.AnimationMixer instead of the manual
            // sin()-based idle motion above:
            //   const mixer = new THREE.AnimationMixer(model);
            //   mixer.clipAction(gltf.animations[0]).play();
            //   // then call mixer.update(dt) inside animate()
          });

       3. Remove or comment out the primitive-building code (chest, head,
          arms, legs, etc.) above so you don't render both at once.
     ======================================================= */
})();

/* =========================================================
   7. CONTACT FORM VALIDATION
   ========================================================= */
(function initContactForm() {
  const form = document.getElementById("contact-form");
  const status = document.getElementById("form-status");

  const validators = {
    name: (v) => v.trim().length >= 2 || "Enter your full name.",
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || "Enter a valid email address.",
    subject: (v) => v.trim().length >= 3 || "Give this a short subject.",
    message: (v) => v.trim().length >= 10 || "Message should be at least 10 characters.",
  };

  function validateField(name) {
    const input = form.elements[name];
    const errorEl = document.getElementById(`err-${name}`);
    const result = validators[name](input.value);
    const field = input.closest(".field");
    if (result === true) {
      field.classList.remove("invalid");
      errorEl.textContent = "";
      return true;
    }
    field.classList.add("invalid");
    errorEl.textContent = result;
    return false;
  }

  Object.keys(validators).forEach((name) => {
    form.elements[name].addEventListener("blur", () => validateField(name));
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const results = Object.keys(validators).map(validateField);
    const allValid = results.every(Boolean);

    if (!allValid) {
      status.textContent = "Please fix the highlighted fields.";
      status.style.color = "#FB7185";
      return;
    }

    // No backend in this build — simulate a successful submission.
    // To wire this up for real, POST to your endpoint here instead.
    status.style.color = "var(--accent)";
    status.textContent = "Message sent — we'll be in touch shortly.";
    form.reset();
  });
})();

/* =========================================================
   8. MISC
   ========================================================= */
document.getElementById("year").textContent = String(new Date().getFullYear());