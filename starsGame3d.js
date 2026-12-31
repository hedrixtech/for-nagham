import * as THREE from "three";

/**
 * Borderless 3D Interactive Star-Catching Galaxy Game (Three.js)
 * - Renders transparently (alpha: true, ZERO box background) directly in open space.
 * - 6 sculpted 3D faceted crystalline stars orbiting in 3D space with generous mobile hit-spheres.
 * - Interactive scroll-linked camera zoom/orbit + touch-drag inertia rotation + direct 3D raycast tap-to-catch!
 * - Auto-pauses rendering whenever scrolled off-screen for locked 60fps mobile performance.
 */
window.mountStarsGame3D = function mountStarsGame3D({ container, items, onCatchStar, onAllCaught }) {
  if (!container || !Array.isArray(items) || !items.length) return null;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
  } catch (_) {
    return null;
  }

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || 380;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 60);
  const baseZ = width < 640 ? 8.2 : 7.0;
  camera.position.set(0, 0.15, baseZ);

  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  /* ---------- Lights ---------- */
  scene.add(new THREE.AmbientLight(0xaec4ff, 0.7));
  const goldLight = new THREE.PointLight(0xffdca0, 14, 24, 1.3);
  goldLight.position.set(3.5, 4, 5.5);
  scene.add(goldLight);

  const rimLight = new THREE.PointLight(0x6e95ff, 8, 22, 1.5);
  rimLight.position.set(-4.5, -3, -3);
  scene.add(rimLight);

  /* ---------- Main Rotatable 3D Galaxy Group ---------- */
  const galaxy = new THREE.Group();
  scene.add(galaxy);

  // Subtle translucent golden orbital equator guide ring floating in open space
  const orbitGuide = new THREE.Mesh(
    new THREE.TorusGeometry(2.55, 0.012, 10, 96),
    new THREE.MeshBasicMaterial({ color: 0xf6d99a, transparent: true, opacity: 0.24 })
  );
  orbitGuide.rotation.x = Math.PI * 0.42;
  orbitGuide.rotation.y = 0.22;
  galaxy.add(orbitGuide);

  const orbitGuide2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.95, 0.01, 10, 84),
    new THREE.MeshBasicMaterial({ color: 0x99b8ff, transparent: true, opacity: 0.18 })
  );
  orbitGuide2.rotation.x = -Math.PI * 0.36;
  orbitGuide2.rotation.z = 0.4;
  galaxy.add(orbitGuide2);

  // Ambient tiny floating micro-stars inside the 3D sphere
  const microCount = 130;
  const microPos = new Float32Array(microCount * 3);
  for (let i = 0; i < microCount; i++) {
    const r = 1.6 + Math.random() * 2.9;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    microPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    microPos[i * 3 + 1] = r * Math.cos(ph) * 0.72;
    microPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  const microGeo = new THREE.BufferGeometry();
  microGeo.setAttribute("position", new THREE.BufferAttribute(microPos, 3));
  galaxy.add(
    new THREE.Points(
      microGeo,
      new THREE.PointsMaterial({ color: 0xf8e7be, size: 0.055, transparent: true, opacity: 0.72 })
    )
  );

  /* ---------- 6 Catchable Sculpted 3D Stars ---------- */
  // Well-distributed 3D Fibonacci-like orbital coordinates so all 6 are distinct from every angle
  const starPositions = [
    new THREE.Vector3(2.15, 0.95, 0.85),
    new THREE.Vector3(-0.35, 1.48, 1.55),
    new THREE.Vector3(-2.15, 0.55, 0.75),
    new THREE.Vector3(1.7, -0.95, 1.15),
    new THREE.Vector3(-0.85, -1.25, 1.35),
    new THREE.Vector3(0.15, 0.15, -2.05)
  ];

  const starGeo = new THREE.OctahedronGeometry(0.32, 0);
  const innerStarGeo = new THREE.OctahedronGeometry(0.32, 0);
  innerStarGeo.rotateY(Math.PI / 4);
  innerStarGeo.rotateX(Math.PI / 4);

  const ringGeo = new THREE.TorusGeometry(0.48, 0.016, 10, 48);
  const haloGeo = new THREE.SphereGeometry(0.62, 16, 16);
  const hitGeo = new THREE.SphereGeometry(0.76, 10, 10); // Generous invisible mobile tap target!
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  const starNodes = [];
  const hitMeshes = [];
  const caughtSet = new Set();
  const caughtOrder = [];
  let activeIdx = -1;

  items.forEach((item, idx) => {
    const pos = starPositions[idx] || new THREE.Vector3(0, 0, 0);
    const group = new THREE.Group();
    group.position.copy(pos);

    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xc2d4ff,
      emissive: 0x3b5998,
      emissiveIntensity: 0.55,
      metalness: 0.65,
      roughness: 0.22
    });

    const coreA = new THREE.Mesh(starGeo, crystalMat);
    const coreB = new THREE.Mesh(innerStarGeo, crystalMat);
    coreB.scale.setScalar(0.84);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xd5e3ff,
      transparent: true,
      opacity: 0.55
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2.6;

    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x8bb0ff,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);

    const hitSphere = new THREE.Mesh(hitGeo, hitMat);
    hitSphere.userData.starIndex = idx;
    hitMeshes.push(hitSphere);

    group.add(coreA, coreB, ring, halo, hitSphere);
    galaxy.add(group);

    starNodes.push({
      idx,
      group,
      basePos: pos.clone(),
      coreA,
      coreB,
      ring,
      halo,
      crystalMat,
      ringMat,
      haloMat,
      popEnergy: 0
    });
  });

  // Dynamic 3D Golden Constellation Beam connecting caught stars in order!
  const beamPositions = new Float32Array(items.length * 3);
  const beamGeo = new THREE.BufferGeometry();
  beamGeo.setAttribute("position", new THREE.BufferAttribute(beamPositions, 3));
  beamGeo.setDrawRange(0, 0);
  const beamLine = new THREE.Line(
    beamGeo,
    new THREE.LineBasicMaterial({
      color: 0xf7dca0,
      transparent: true,
      opacity: 0.85
    })
  );
  galaxy.add(beamLine);

  // 3D Spark burst pool inside the mini-world
  const sparks = [];
  const sparkGeo = new THREE.SphereGeometry(0.04, 6, 6);

  function spawn3DSparks(localPos, count = 22) {
    if (prefersReducedMotion) return;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfff0c4 : 0xf6c970,
        transparent: true,
        opacity: 1
      });
      const m = new THREE.Mesh(sparkGeo, mat);
      m.position.copy(localPos);
      const a = Math.random() * Math.PI * 2;
      const b = (Math.random() - 0.5) * Math.PI;
      const spd = 1.4 + Math.random() * 2.4;
      m.userData = {
        vx: Math.cos(a) * Math.cos(b) * spd,
        vy: Math.sin(b) * spd,
        vz: Math.sin(a) * Math.cos(b) * spd,
        life: 1
      };
      galaxy.add(m);
      sparks.push(m);
    }
  }

  function updateBeamGeometry() {
    const arr = beamGeo.attributes.position.array;
    for (let i = 0; i < caughtOrder.length; i++) {
      const node = starNodes[caughtOrder[i]];
      arr[i * 3] = node.group.position.x;
      arr[i * 3 + 1] = node.group.position.y;
      arr[i * 3 + 2] = node.group.position.z;
    }
    beamGeo.attributes.position.needsUpdate = true;
    beamGeo.setDrawRange(0, caughtOrder.length);
  }

  let celebrationSpin = 0;

  function catchStar(idx, screenPoint) {
    const node = starNodes[idx];
    if (!node) return;
    activeIdx = idx;

    const isNew = !caughtSet.has(idx);
    if (isNew) {
      caughtSet.add(idx);
      caughtOrder.push(idx);
      node.crystalMat.color.setHex(0xfff1c7);
      node.crystalMat.emissive.setHex(0xe4a83b);
      node.crystalMat.emissiveIntensity = 1.05;
      node.ringMat.color.setHex(0xf7dca0);
      node.ringMat.opacity = 0.92;
      node.haloMat.color.setHex(0xf6c970);
      node.haloMat.opacity = 0.28;
      updateBeamGeometry();
    }

    node.popEnergy = 1;
    spawn3DSparks(node.group.position, isNew ? 26 : 14);

    // Compute screen coordinates for foreground fx-canvas sparks too
    let sx = screenPoint?.x;
    let sy = screenPoint?.y;
    if (sx === undefined || sy === undefined) {
      const worldVec = new THREE.Vector3();
      node.group.getWorldPosition(worldVec);
      worldVec.project(camera);
      const rect = renderer.domElement.getBoundingClientRect();
      sx = rect.left + (worldVec.x * 0.5 + 0.5) * rect.width;
      sy = rect.top + (-worldVec.y * 0.5 + 0.5) * rect.height;
    }

    if (typeof onCatchStar === "function") {
      onCatchStar({
        index: idx,
        item: items[idx],
        caughtCount: caughtSet.size,
        total: items.length,
        isNew,
        screenX: sx,
        screenY: sy
      });
    }

    if (isNew && caughtSet.size === items.length) {
      celebrationSpin = 1.8;
      starNodes.forEach((n) => spawn3DSparks(n.group.position, 14));
      if (typeof onAllCaught === "function") onAllCaught();
    }
  }

  /* ---------- Direct Touch Drag + Raycast Tap Interaction ---------- */
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();

  let isDragging = false;
  let dragMoved = 0;
  let lastX = 0;
  let lastY = 0;
  let rotVelY = 0.28;
  let rotVelX = 0;
  let targetRotY = 0;
  let targetRotX = 0.14;

  const dom = renderer.domElement;
  dom.style.touchAction = "pan-y";
  dom.style.cursor = "grab";

  dom.addEventListener("pointerdown", (e) => {
    isDragging = true;
    dragMoved = 0;
    lastX = e.clientX;
    lastY = e.clientY;
    dom.style.cursor = "grabbing";
  });

  window.addEventListener(
    "pointermove",
    (e) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      dragMoved += Math.hypot(dx, dy);
      lastX = e.clientX;
      lastY = e.clientY;
      targetRotY += dx * 0.0085;
      targetRotX = Math.max(-0.55, Math.min(0.65, targetRotX + dy * 0.005));
      rotVelY = dx * 0.025;
      rotVelX = dy * 0.012;
    },
    { passive: true }
  );

  function finishPointer(e) {
    if (!isDragging) return;
    isDragging = false;
    dom.style.cursor = "grab";

    // Treat short touch/click (< 12px movement) as a 3D star tap!
    if (dragMoved < 12 && e && typeof e.clientX === "number") {
      const rect = dom.getBoundingClientRect();
      pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const hitIdx = hits[0].object.userData.starIndex;
        catchStar(hitIdx, { x: e.clientX, y: e.clientY });
      }
    }
  }

  window.addEventListener("pointerup", finishPointer, { passive: true });
  window.addEventListener("pointercancel", finishPointer, { passive: true });

  /* ---------- Interactive Scroll-Driven Rotation & Depth Zoom ---------- */
  let isVisible = true;
  let scrollFactor = 0;

  function updateSectionScroll() {
    const rect = container.getBoundingClientRect();
    const vh = window.innerHeight;
    // -1 when below screen, 0 when centered, +1 when scrolled above
    const raw = (vh / 2 - (rect.top + rect.height / 2)) / vh;
    scrollFactor = Math.max(-1.2, Math.min(1.2, raw));
  }

  window.addEventListener("scroll", updateSectionScroll, { passive: true });
  updateSectionScroll();

  if ("IntersectionObserver" in window) {
    const visIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isVisible = entry.isIntersecting;
        });
      },
      { threshold: 0.02 }
    );
    visIO.observe(container);
  }

  /* ---------- 60fps Render Loop ---------- */
  const clock = new THREE.Clock();
  let rafId = null;

  function animate() {
    rafId = requestAnimationFrame(animate);
    if (document.hidden || !isVisible) return;

    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const motion = prefersReducedMotion ? 0.15 : 1;

    if (!isDragging) {
      targetRotY += (0.24 + celebrationSpin) * dt * motion + rotVelY * dt;
      rotVelY *= Math.pow(0.08, dt);
      rotVelX *= Math.pow(0.08, dt);
      targetRotX = THREE.MathUtils.lerp(targetRotX, 0.12 + scrollFactor * 0.25, 1 - Math.exp(-3 * dt));
    }
    celebrationSpin = Math.max(0, celebrationSpin - dt * 0.85);

    // Combine drag rotation + scroll-driven parallax twist & depth zoom
    const desiredY = targetRotY + scrollFactor * 0.95;
    galaxy.rotation.y += (desiredY - galaxy.rotation.y) * (1 - Math.exp(-7 * dt));
    galaxy.rotation.x += (targetRotX - galaxy.rotation.x) * (1 - Math.exp(-7 * dt));

    const targetCamZ = baseZ - (1 - Math.min(1, Math.abs(scrollFactor))) * 0.85;
    camera.position.z += (targetCamZ - camera.position.z) * (1 - Math.exp(-4.5 * dt));

    orbitGuide.rotation.z += 0.14 * dt * motion;
    orbitGuide2.rotation.z -= 0.18 * dt * motion;

    // Animate each 3D star
    for (const n of starNodes) {
      const caught = caughtSet.has(n.idx);
      const selected = n.idx === activeIdx;
      n.popEnergy = Math.max(0, n.popEnergy - dt * 2.2);

      n.group.position.y = n.basePos.y + Math.sin(t * 1.8 + n.idx * 1.1) * 0.14;
      n.coreA.rotation.y += (caught ? 1.5 : 0.7) * dt * motion;
      n.coreB.rotation.x -= (caught ? 1.3 : 0.5) * dt * motion;
      n.ring.rotation.z += (caught ? 1.8 : 0.65) * dt * motion;

      const baseScale = selected ? 1.24 : caught ? 1.08 : 0.92 + Math.sin(t * 2.6 + n.idx) * 0.08;
      const s = baseScale + n.popEnergy * 0.42;
      n.group.scale.setScalar(THREE.MathUtils.lerp(n.group.scale.x, s, 1 - Math.exp(-10 * dt)));
    }

    if (caughtOrder.length > 1) updateBeamGeometry();

    // Update 3D spark bursts
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.position.x += sp.userData.vx * dt;
      sp.position.y += sp.userData.vy * dt;
      sp.position.z += sp.userData.vz * dt;
      sp.userData.life -= dt * 1.45;
      sp.material.opacity = Math.max(0, sp.userData.life);
      sp.scale.setScalar(Math.max(0.01, sp.userData.life));
      if (sp.userData.life <= 0) {
        galaxy.remove(sp);
        sp.material.dispose();
        sparks.splice(i, 1);
      }
    }

    renderer.render(scene, camera);
  }

  animate();

  const onResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || 360;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener("resize", onResize, { passive: true });

  // Public controller for the one-thumb fallback button ("صيدي النجمة الجاية")
  return {
    catchNextUncaught() {
      let nextIdx = starNodes.findIndex((n) => !caughtSet.has(n.idx));
      if (nextIdx === -1) {
        nextIdx = (activeIdx + 1) % items.length;
      }
      // Smoothly rotate the galaxy so the caught star faces the viewer!
      const pos = starNodes[nextIdx].basePos;
      targetRotY = -Math.atan2(pos.x, pos.z);
      catchStar(nextIdx);
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", updateSectionScroll);
      renderer.dispose();
    }
  };
};
