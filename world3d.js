import * as THREE from "three";

/**
 * Three.js 3D Celestial Armillary Observatory & Scroll-Driven Deep-Space World
 * - Locked mode: rotating 3D golden astronomical rings around a glowing starlight core,
 *   accelerating smoothly during the final 10 seconds before 00:00:00.
 * - Midnight burst: rings expand outward in a golden shockwave as the camera glides into space.
 * - Unlocked mode: scroll-linked 3D parallax fly-through with floating crystalline 3D hearts,
 *   layered deep-space starfields, golden dust rings, and responsive pointer tilt.
 */
const host = document.getElementById("webgl-host");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance"
  });
} catch (_) {
  // Graceful fallback: CSS midnight sapphire atmosphere still looks crisp without WebGL
  window.CELESTIAL_WORLD = {
    setMode() {},
    setFinalCountdown() {},
    setScrollProgress() {},
    triggerBurst() {}
  };
}

if (renderer && host) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050814, 0.022);

  const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 140);
  camera.position.set(0, 0.2, 11.5);

  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  host.appendChild(renderer.domElement);

  /* ---------- Lighting ---------- */
  const ambient = new THREE.AmbientLight(0x88a4e6, 0.55);
  scene.add(ambient);

  const keyLight = new THREE.PointLight(0xffd792, 14, 38, 1.4);
  keyLight.position.set(4.5, 5.5, 8);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(0x5278e8, 9, 40, 1.5);
  rimLight.position.set(-7, -3, -6);
  scene.add(rimLight);

  const coreLight = new THREE.PointLight(0xf6cf86, 6.5, 22, 1.6);
  coreLight.position.set(0, 0, 0);
  scene.add(coreLight);

  /* ---------- 3D Golden Armillary Sphere (Hero Centerpiece) ---------- */
  const armillary = new THREE.Group();
  scene.add(armillary);

  const brushedGoldMat = new THREE.MeshStandardMaterial({
    color: 0xe6bf74,
    metalness: 0.88,
    roughness: 0.24,
    emissive: 0x5c3c0d,
    emissiveIntensity: 0.28
  });

  const thinGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf7dca0,
    metalness: 0.9,
    roughness: 0.18,
    emissive: 0x734e14,
    emissiveIntensity: 0.35
  });

  // 3 nested astronomical rings with tick markers
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.036, 16, 110), brushedGoldMat);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.028, 16, 100), thinGoldMat);
  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(2.02, 0.022, 14, 88), brushedGoldMat);

  ring1.rotation.set(0.45, 0.25, 0.1);
  ring2.rotation.set(-0.55, 0.7, 0.4);
  ring3.rotation.set(0.85, -0.45, -0.35);

  // Subtle golden beads along outer ring (like hours on a celestial clock)
  const beadGeo = new THREE.SphereGeometry(0.068, 12, 12);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const bead = new THREE.Mesh(beadGeo, thinGoldMat);
    bead.position.set(Math.cos(a) * 3.25, Math.sin(a) * 3.25, 0);
    ring1.add(bead);
  }

  // Glowing faceted diamond-star core
  const coreMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.48, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfff0cc,
      emissive: 0xe6b965,
      emissiveIntensity: 0.95,
      metalness: 0.4,
      roughness: 0.15
    })
  );
  const coreHalo = new THREE.Mesh(
    new THREE.SphereGeometry(0.92, 24, 24),
    new THREE.MeshBasicMaterial({
      color: 0xf6d590,
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );

  armillary.add(ring1, ring2, ring3, coreMesh, coreHalo);

  /* ---------- 3D Crystalline Floating Hearts Along the Scroll Journey ---------- */
  function make3DHeartGeo(scale = 0.26) {
    const s = new THREE.Shape();
    s.moveTo(0, 0.25);
    s.bezierCurveTo(0, 0.55, -0.5, 0.55, -0.5, 0.15);
    s.bezierCurveTo(-0.5, -0.2, 0, -0.45, 0, -0.7);
    s.bezierCurveTo(0, -0.45, 0.5, -0.2, 0.5, 0.15);
    s.bezierCurveTo(0.5, 0.55, 0, 0.55, 0, 0.25);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.18,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: 0.06,
      bevelThickness: 0.06
    });
    geo.center();
    geo.scale(scale, scale, scale);
    return geo;
  }

  const heartGeo = make3DHeartGeo(0.32);
  const crystalHeartMat = new THREE.MeshStandardMaterial({
    color: 0xf4cf84,
    metalness: 0.78,
    roughness: 0.18,
    emissive: 0x8f5b18,
    emissiveIntensity: 0.42
  });

  const scrollObjects = new THREE.Group();
  scene.add(scrollObjects);

  const floatingRelics = [];
  const relicCoords = [
    [-5.8, -4.5, -4.5, "heart"],
    [6.1, -9.2, -6.5, "ring"],
    [-6.2, -14.8, -7.2, "heart"],
    [5.6, -20.5, -5.8, "heart"],
    [-5.4, -26.4, -6.8, "ring"],
    [5.8, -32.0, -5.5, "heart"]
  ];

  relicCoords.forEach(([x, y, z, kind], idx) => {
    const mesh =
      kind === "heart"
        ? new THREE.Mesh(heartGeo, crystalHeartMat)
        : new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.022, 12, 64), thinGoldMat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(idx * 0.5, idx * 0.8, idx * 0.3);
    mesh.userData = { baseY: y, phase: idx * 1.1 };
    scrollObjects.add(mesh);
    floatingRelics.push(mesh);
  });

  /* ---------- Layered Deep-Space Starfield (Parallax Depth) ---------- */
  function createStarLayer(count, spreadX, spreadY, zMin, zMax, colorHex, size) {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * spreadX;
      positions[i * 3 + 1] = Math.random() * spreadY - spreadY * 0.75;
      positions[i * 3 + 2] = zMin - Math.random() * (zMax - zMin);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: colorHex,
      size,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    return new THREE.Points(geo, mat);
  }

  const goldStars = createStarLayer(420, 44, 72, -2, 34, 0xf6d99a, 0.14);
  const coolStars = createStarLayer(640, 56, 84, 4, 52, 0xcbd8ff, 0.09);
  scene.add(goldStars, coolStars);

  /* ---------- Interactive State & Smooth Dampers ---------- */
  let mode = "locked"; // 'locked' | 'midnight' | 'unlocked'
  let isFinalTen = false;
  let scrollProgress = 0;
  let smoothedScroll = 0;
  let pointerX = 0;
  let pointerY = 0;
  let burstEnergy = 0;

  window.addEventListener(
    "pointermove",
    (e) => {
      pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      pointerY = (e.clientY / window.innerHeight) * 2 - 1;
    },
    { passive: true }
  );

  window.CELESTIAL_WORLD = {
    setMode(nextMode) {
      mode = nextMode;
      if (nextMode === "midnight") burstEnergy = 1.4;
    },
    setFinalCountdown(active) {
      isFinalTen = Boolean(active);
    },
    setScrollProgress(p) {
      scrollProgress = Math.max(0, Math.min(1, p));
    },
    triggerBurst() {
      burstEnergy = 1.0;
    }
  };

  /* ---------- Main 60fps Animation Loop (Pauses when tab hidden) ---------- */
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    if (document.hidden) return;

    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const motionScale = prefersReducedMotion ? 0.15 : 1;

    smoothedScroll += (scrollProgress - smoothedScroll) * (1 - Math.exp(-5.5 * dt));
    burstEnergy = Math.max(0, burstEnergy - dt * 0.75);

    // Armillary rotation accelerates during final 10s countdown & midnight burst!
    const spinBoost = (isFinalTen ? 3.8 : 1) + burstEnergy * 3.5;
    ring1.rotation.z += 0.22 * spinBoost * dt * motionScale;
    ring1.rotation.y += 0.14 * spinBoost * dt * motionScale;
    ring2.rotation.x -= 0.28 * spinBoost * dt * motionScale;
    ring2.rotation.z += 0.16 * spinBoost * dt * motionScale;
    ring3.rotation.y -= 0.36 * spinBoost * dt * motionScale;
    ring3.rotation.x += 0.24 * spinBoost * dt * motionScale;

    coreMesh.rotation.y += 0.85 * spinBoost * dt * motionScale;
    coreMesh.rotation.x += 0.45 * dt * motionScale;
    const corePulse = 1 + Math.sin(t * (isFinalTen ? 7 : 2.2)) * (isFinalTen ? 0.14 : 0.06) + burstEnergy * 0.45;
    coreMesh.scale.setScalar(corePulse);
    coreLight.intensity = 6.5 + burstEnergy * 10 + (isFinalTen ? 3 : 0);

    // Position the Armillary gracefully based on mode & mobile aspect
    const isMobile = window.innerWidth < 768;
    const targetArmX = mode === "unlocked" ? (isMobile ? 0 : -3.4) : 0;
    const targetArmY = mode === "unlocked" ? 0.4 + smoothedScroll * 8.5 : isMobile ? 2.15 : 1.75;
    const targetArmZ = mode === "unlocked" ? -1.8 - smoothedScroll * 4 : -1.2;
    const targetArmScale =
      mode === "midnight"
        ? 1.45
        : mode === "unlocked"
          ? isMobile
            ? 0.72
            : 0.92
          : isMobile
            ? 0.68
            : 0.9;

    armillary.position.x += (targetArmX - armillary.position.x) * (1 - Math.exp(-3.5 * dt));
    armillary.position.y += (targetArmY - armillary.position.y) * (1 - Math.exp(-3.5 * dt));
    armillary.position.z += (targetArmZ - armillary.position.z) * (1 - Math.exp(-3.5 * dt));
    const s = armillary.scale.x + (targetArmScale - armillary.scale.x) * (1 - Math.exp(-3.5 * dt));
    armillary.scale.setScalar(s);

    // Scroll-linked 3D camera journey through deep space!
    const targetCamX = pointerX * 0.75 * motionScale + Math.sin(smoothedScroll * Math.PI * 2) * 1.1;
    const targetCamY = -pointerY * 0.45 * motionScale - smoothedScroll * 28.0;
    const targetCamZ = (isMobile ? 12.8 : 11.2) - Math.sin(smoothedScroll * Math.PI) * 1.8;

    camera.position.x += (targetCamX - camera.position.x) * (1 - Math.exp(-4.2 * dt));
    camera.position.y += (targetCamY - camera.position.y) * (1 - Math.exp(-5.0 * dt));
    camera.position.z += (targetCamZ - camera.position.z) * (1 - Math.exp(-4.2 * dt));
    camera.lookAt(0, camera.position.y - 0.35, -8);

    // Gentle drift of deep-space starfields & 3D floating hearts
    goldStars.rotation.y += 0.014 * dt * motionScale;
    coolStars.rotation.y -= 0.008 * dt * motionScale;

    for (const relic of floatingRelics) {
      relic.rotation.y += 0.55 * dt * motionScale;
      relic.rotation.x += 0.25 * dt * motionScale;
      relic.position.y = relic.userData.baseY + Math.sin(t * 1.3 + relic.userData.phase) * 0.38;
    }

    renderer.render(scene, camera);
  }

  animate();

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}
