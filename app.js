(() => {
  "use strict";

  const CFG = window.NEW_YEAR_CONFIG;
  if (!CFG) return;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const params = new URLSearchParams(window.location.search);
  const isPreviewMode = params.get("preview") === CFG.previewSecretParam;

  /* =========================================================================
     0. REAL RECORDED FIREWORKS AUDIO (assets/fireworks.mp3)
     ========================================================================= */
  let sfxEnabled = true;
  const fireworksAudio = new Audio("assets/fireworks.mp3");
  fireworksAudio.preload = "auto";
  fireworksAudio.volume = 0.44;

  function playRealFireworksSound() {
    if (!sfxEnabled) return;
    try {
      fireworksAudio.currentTime = 0;
      const p = fireworksAudio.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch (_) {}
  }

  function stopFireworksSound() {
    try {
      fireworksAudio.pause();
      fireworksAudio.currentTime = 0;
    } catch (_) {}
  }

  // Preload YouTube IFrame API early so Track 1 (تسمحلي أهاديك) is ready immediately at 00:00:00
  let ytApiLoaded = false;
  let onYtApiReadyCallback = null;
  window.onYouTubeIframeAPIReady = () => {
    ytApiLoaded = true;
    if (typeof onYtApiReadyCallback === "function") onYtApiReadyCallback();
  };
  if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.async = true;
    document.head.appendChild(s);
  }

  /* =========================================================================
     1. FOREGROUND FX CANVAS (z-index 95 — Fireworks, Sparks, Lanterns ON TOP)
     ========================================================================= */
  const fxCanvas = document.getElementById("fx-canvas");
  const fxCtx = fxCanvas.getContext("2d");

  let floatingDust = [];
  let fireworks = [];
  let particles = [];
  let lanterns = [];
  let fireworksAutoTimer = null;

  function resizeFxCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fxCanvas.width = window.innerWidth * dpr;
    fxCanvas.height = window.innerHeight * dpr;
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const dustCount = Math.min(26, Math.floor(window.innerWidth / 54));
    floatingDust = Array.from({ length: dustCount }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 1.55 + 0.65,
      vy: -(0.16 + Math.random() * 0.28),
      sway: Math.random() * Math.PI * 2,
      alpha: 0.14 + Math.random() * 0.22
    }));
  }

  function launchFirework(targetX, targetY) {
    if (prefersReducedMotion) return;
    const x = targetX ?? window.innerWidth * (0.16 + Math.random() * 0.68);
    const ty = targetY ?? window.innerHeight * (0.14 + Math.random() * 0.36);
    fireworks.push({
      x,
      y: window.innerHeight + 10,
      ty,
      vy: -(9.5 + Math.random() * 3.5),
      vx: (Math.random() - 0.5) * 1.1
    });
  }

  function explodeAt(x, y, count = 58) {
    if (prefersReducedMotion) return;
    const palette = ["#fff4d4", "#f7dca0", "#dfb568", "#f4b97c", "#ffffff"];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const speed = 1.4 + Math.random() * 4.9;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: 0.011 + Math.random() * 0.012,
        size: 1.3 + Math.random() * 2.3,
        color: palette[Math.floor(Math.random() * palette.length)]
      });
    }
  }

  function burstCelebration(waves = 6, withAudio = true) {
    if (withAudio) playRealFireworksSound();
    if (window.CELESTIAL_WORLD) window.CELESTIAL_WORLD.triggerBurst();
    if (prefersReducedMotion) return;
    for (let i = 0; i < waves; i++) {
      setTimeout(() => launchFirework(), i * 310);
    }
  }

  function launchLantern() {
    if (prefersReducedMotion) return;
    const startX = window.innerWidth * (0.26 + Math.random() * 0.48);
    lanterns.push({
      x: startX,
      y: window.innerHeight + 30,
      vy: -(0.78 + Math.random() * 0.45),
      swayPhase: Math.random() * Math.PI * 2,
      scale: 0.88 + Math.random() * 0.32
    });
    explodeAt(startX, window.innerHeight * 0.44, 34);
  }

  function animateFx() {
    requestAnimationFrame(animateFx);
    if (document.hidden) return;

    fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (const d of floatingDust) {
      d.sway += 0.014;
      d.x += Math.sin(d.sway) * 0.26;
      d.y += d.vy;
      if (d.y < -12) {
        d.y = window.innerHeight + 12;
        d.x = Math.random() * window.innerWidth;
      }
      fxCtx.beginPath();
      fxCtx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      fxCtx.fillStyle = `rgba(247, 220, 160, ${d.alpha})`;
      fxCtx.fill();
    }

    for (let i = fireworks.length - 1; i >= 0; i--) {
      const f = fireworks[i];
      f.x += f.vx;
      f.y += f.vy;
      f.vy *= 0.985;
      fxCtx.beginPath();
      fxCtx.arc(f.x, f.y, 2.4, 0, Math.PI * 2);
      fxCtx.fillStyle = "#fff4d4";
      fxCtx.fill();
      if (f.y <= f.ty || f.vy > -1.4) {
        explodeAt(f.x, f.y, 60);
        fireworks.splice(i, 1);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.055;
      p.vx *= 0.985;
      p.life -= p.decay;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      fxCtx.save();
      fxCtx.globalAlpha = p.life;
      fxCtx.fillStyle = p.color;
      fxCtx.beginPath();
      fxCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.restore();
    }

    for (let i = lanterns.length - 1; i >= 0; i--) {
      const l = lanterns[i];
      l.swayPhase += 0.018;
      l.x += Math.sin(l.swayPhase) * 0.45;
      l.y += l.vy;
      if (l.y < -90) {
        lanterns.splice(i, 1);
        continue;
      }
      fxCtx.save();
      fxCtx.translate(l.x, l.y);
      fxCtx.scale(l.scale, l.scale);
      const glow = fxCtx.createRadialGradient(0, 0, 2, 0, 0, 42);
      glow.addColorStop(0, "rgba(255, 224, 150, 0.85)");
      glow.addColorStop(0.5, "rgba(223, 181, 104, 0.28)");
      glow.addColorStop(1, "rgba(223, 181, 104, 0)");
      fxCtx.fillStyle = glow;
      fxCtx.beginPath();
      fxCtx.arc(0, 0, 42, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.fillStyle = "rgba(248, 206, 126, 0.94)";
      fxCtx.beginPath();
      fxCtx.roundRect(-11, -15, 22, 28, 7);
      fxCtx.fill();
      fxCtx.fillStyle = "#fff8e4";
      fxCtx.beginPath();
      fxCtx.arc(0, 6, 4.5, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.restore();
    }
  }

  resizeFxCanvas();
  if (!prefersReducedMotion) animateFx();
  window.addEventListener("resize", resizeFxCanvas, { passive: true });

  /* =========================================================================
     2. TAMPER-PROOF REAL SERVER-TIME SYNC ENGINE (Ignores local device clock!)
     ========================================================================= */
  let serverAnchorMs = null;
  let perfAnchorMs = 0;
  let isTimeVerified = false;
  let isSimulatingPreview = false;

  function fetchWithTimeout(url, options = {}, timeoutMs = 4500) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timer));
  }

  async function syncAuthoritativeServerTime() {
    const sources = [
      async () => {
        const res = await fetchWithTimeout("https://timeapi.io/api/time/current/zone?timeZone=Africa/Cairo", {
          cache: "no-store"
        });
        if (!res.ok) throw new Error("timeapi failed");
        const data = await res.json();
        const ms = Date.parse(`${data.dateTime}+02:00`);
        if (!Number.isFinite(ms)) throw new Error("invalid timeapi");
        return ms;
      },
      async () => {
        const res = await fetchWithTimeout("https://worldtimeapi.org/api/timezone/Africa/Cairo", {
          cache: "no-store"
        });
        if (!res.ok) throw new Error("worldtimeapi failed");
        const data = await res.json();
        const ms = typeof data.unixtime === "number" ? data.unixtime * 1000 : Date.parse(data.datetime);
        if (!Number.isFinite(ms)) throw new Error("invalid worldtimeapi");
        return ms;
      },
      async () => {
        if (window.location.protocol === "file:") throw new Error("file protocol");
        const bustUrl = `${window.location.pathname}?_t=${Math.random().toString(36).slice(2)}`;
        const res = await fetchWithTimeout(bustUrl, { method: "HEAD", cache: "no-store" });
        const dateHeader = res.headers.get("Date");
        if (!dateHeader) throw new Error("no Date header");
        const ms = Date.parse(dateHeader);
        if (!Number.isFinite(ms)) throw new Error("invalid Date header");
        return ms;
      }
    ];

    for (const source of sources) {
      try {
        const t0 = performance.now();
        const serverMs = await source();
        const rttHalf = (performance.now() - t0) / 2;
        serverAnchorMs = serverMs + rttHalf;
        perfAnchorMs = performance.now();
        isTimeVerified = true;
        return serverAnchorMs;
      } catch (_) {}
    }
    return null;
  }

  function getVerifiedNowMs() {
    if (!isTimeVerified || serverAnchorMs === null) return null;
    return serverAnchorMs + (performance.now() - perfAnchorMs);
  }

  /* =========================================================================
     3. STRICT MIDNIGHT LOCKDOWN + POST-NEW-YEAR 5-SECOND DRAMATIC COUNTDOWN
     ========================================================================= */
  const lockStage = document.getElementById("lock-stage");
  const midnightOverlay = document.getElementById("midnight-overlay");
  const unlockedRoot = document.getElementById("unlocked-root");
  const scrollProgressEl = document.getElementById("scroll-progress");

  const lockSubtitleEl = document.getElementById("lock-subtitle");
  document.getElementById("lock-date-tag").textContent = CFG.lockScreen.topLabel;
  document.getElementById("lock-sub-tag").textContent = CFG.lockScreen.topSubtitle;
  document.getElementById("lock-title-before").textContent = CFG.lockScreen.titleBefore;
  document.getElementById("lock-title-accent").textContent = CFG.lockScreen.titleAccent;

  const cdDays = document.getElementById("cd-days");
  const cdHours = document.getElementById("cd-hours");
  const cdMins = document.getElementById("cd-mins");
  const cdSecs = document.getElementById("cd-secs");
  const lockedTryBtn = document.getElementById("locked-try-btn");
  const earlyTapMsg = document.getElementById("early-tap-msg");

  const realUnlockMs = new Date(CFG.unlockISO).getTime();
  let targetTimestampMs = realUnlockMs;
  let isUnlocked = false;
  let isVerifyingUnlock = false;
  let earlyTapIdx = 0;

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  lockedTryBtn.addEventListener("click", async () => {
    if (!isTimeVerified) {
      earlyTapMsg.textContent = "جاري الاتصال للتحقق من التوقيت الحقيقي...";
      const ok = await syncAuthoritativeServerTime();
      if (ok !== null) {
        initializeAfterTimeSync();
        earlyTapMsg.textContent = "";
      } else {
        earlyTapMsg.textContent = "لازم يكون في إنترنت عشان نتأكد من التوقيت الحقيقي.";
      }
      return;
    }

    const msgs = CFG.lockScreen.earlyTapMessages;
    earlyTapMsg.textContent = msgs[earlyTapIdx % msgs.length];
    earlyTapIdx++;
    lockedTryBtn.classList.remove("is-shaking");
    void lockedTryBtn.offsetWidth;
    lockedTryBtn.classList.add("is-shaking");
  });

  function initializeAfterTimeSync() {
    const verifiedNow = getVerifiedNowMs();
    if (verifiedNow === null) return;

    if (verifiedNow >= realUnlockMs) {
      const dramaSecs = CFG.postNewYearDramaSeconds || 5;
      targetTimestampMs = verifiedNow + dramaSecs * 1000 + 300;
      lockSubtitleEl.textContent = CFG.lockScreen.postNewYearSubtitle;
    } else {
      targetTimestampMs = realUnlockMs;
      lockSubtitleEl.textContent = CFG.lockScreen.subtitle;
    }
    updateCountdown();
  }

  async function updateCountdown() {
    if (isUnlocked || isVerifyingUnlock) return;

    const now = getVerifiedNowMs();
    if (now === null) return;

    const diffMs = targetTimestampMs - now;

    if (diffMs <= 0) {
      if (!isSimulatingPreview) {
        isVerifyingUnlock = true;
        const freshServerMs = await syncAuthoritativeServerTime();
        isVerifyingUnlock = false;
        if (freshServerMs === null || freshServerMs < realUnlockMs) {
          targetTimestampMs = realUnlockMs;
          return;
        }
      }

      cdDays.textContent = "00";
      cdHours.textContent = "00";
      cdMins.textContent = "00";
      cdSecs.textContent = "00";
      triggerMidnightUnlock(false);
      return;
    }

    const totalSecs = Math.ceil(diffMs / 1000);
    cdDays.textContent = pad2(Math.floor(totalSecs / 86400));
    cdHours.textContent = pad2(Math.floor((totalSecs % 86400) / 3600));
    cdMins.textContent = pad2(Math.floor((totalSecs % 3600) / 60));
    cdSecs.textContent = pad2(totalSecs % 60);

    const isFinalTen = totalSecs <= 10;
    lockStage.classList.toggle("is-final-ten", isFinalTen);
    if (window.CELESTIAL_WORLD) window.CELESTIAL_WORLD.setFinalCountdown(isFinalTen);
  }

  syncAuthoritativeServerTime().then((serverMs) => {
    if (serverMs !== null) {
      initializeAfterTimeSync();
    } else {
      lockSubtitleEl.textContent =
        "لازم يكون في إنترنت عشان نتأكد من التوقيت الحقيقي — دوسي على الزرار تحت لإعادة المحاولة.";
    }
  });

  setInterval(() => {
    if (!isUnlocked && !isSimulatingPreview) syncAuthoritativeServerTime();
  }, 60000);

  setInterval(updateCountdown, 200);

  /* =========================================================================
     4. MIDNIGHT CELEBRATION & DYNAMIC UNLOCK
     ========================================================================= */
  function triggerMidnightUnlock(instant = false) {
    if (isUnlocked) return;
    isUnlocked = true;

    burstCelebration(instant ? 5 : 9, true);

    if (instant) {
      lockStage.hidden = true;
      midnightOverlay.hidden = true;
      if (window.CELESTIAL_WORLD) window.CELESTIAL_WORLD.setMode("unlocked");
      mountUnlockedExperience();
      return;
    }

    if (window.CELESTIAL_WORLD) window.CELESTIAL_WORLD.setMode("midnight");
    lockStage.classList.add("is-leaving");
    midnightOverlay.hidden = false;
    requestAnimationFrame(() => midnightOverlay.classList.add("is-active"));

    setTimeout(() => {
      lockStage.hidden = true;
      if (window.CELESTIAL_WORLD) window.CELESTIAL_WORLD.setMode("unlocked");
      mountUnlockedExperience();
      midnightOverlay.classList.remove("is-active");
      setTimeout(() => {
        midnightOverlay.hidden = true;
      }, 900);
    }, prefersReducedMotion ? 200 : 2800);
  }

  function resetToRealLock() {
    isUnlocked = false;
    isSimulatingPreview = false;
    stopFireworksSound();
    if (ytPlayer && typeof ytPlayer.stopVideo === "function") {
      try {
        ytPlayer.stopVideo();
      } catch (_) {}
    }
    if (fireworksAutoTimer) {
      clearInterval(fireworksAutoTimer);
      fireworksAutoTimer = null;
    }
    unlockedRoot.innerHTML = "";
    unlockedRoot.hidden = true;
    scrollProgressEl.hidden = true;
    midnightOverlay.hidden = true;
    midnightOverlay.classList.remove("is-active");
    lockStage.hidden = false;
    lockStage.classList.remove("is-leaving", "is-final-ten");
    document.body.classList.add("is-locked");
    window.scrollTo({ top: 0, behavior: "instant" });
    if (window.CELESTIAL_WORLD) {
      window.CELESTIAL_WORLD.setMode("locked");
      window.CELESTIAL_WORLD.setFinalCountdown(false);
      window.CELESTIAL_WORLD.setScrollProgress(0);
    }
    initializeAfterTimeSync();
  }

  if (isPreviewMode) {
    const previewBar = document.getElementById("preview-bar");
    previewBar.hidden = false;

    document.getElementById("preview-5s-btn").addEventListener("click", () => {
      resetToRealLock();
      isSimulatingPreview = true;
      const now = getVerifiedNowMs();
      if (now !== null) {
        targetTimestampMs = now + 5400;
      } else {
        serverAnchorMs = Date.now();
        perfAnchorMs = performance.now();
        isTimeVerified = true;
        targetTimestampMs = serverAnchorMs + 5400;
      }
      earlyTapMsg.textContent = "معاينة آخر 5 ثواني قبل منتصف ليل 2027...";
      updateCountdown();
    });

    document.getElementById("preview-unlock-btn").addEventListener("click", () => {
      isSimulatingPreview = true;
      triggerMidnightUnlock(true);
    });

    document.getElementById("preview-lock-btn").addEventListener("click", resetToRealLock);
  }

  /* =========================================================================
     5. PARALLAX SCROLL ENGINE (Drives 3D Camera + DOM Depth Layers at 60fps)
     ========================================================================= */
  let parallaxEls = [];
  let scrollTicking = false;

  function updateParallaxOnScroll() {
    scrollTicking = false;
    if (!isUnlocked) return;

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));

    if (scrollProgressEl) {
      scrollProgressEl.style.transform = `scaleX(${progress})`;
    }
    if (window.CELESTIAL_WORLD) {
      window.CELESTIAL_WORLD.setScrollProgress(progress);
    }

    if (prefersReducedMotion || window.innerWidth < 720) return;

    const vh = window.innerHeight;
    for (const el of parallaxEls) {
      const speed = parseFloat(el.dataset.parallax || "0");
      if (!speed) continue;
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > vh + 120) continue;
      const centerOffset = (rect.top + rect.height / 2 - vh / 2) / vh;
      const shiftY = Math.max(-42, Math.min(42, centerOffset * speed * 110));
      el.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0)`;
    }
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(updateParallaxOnScroll);
      }
    },
    { passive: true }
  );

  /* =========================================================================
     6. UNLOCKED 2027 EXPERIENCE (Zero eyebrows, Constellation Map, Parallax Gallery)
     ========================================================================= */
  let ytPlayer = null;
  let ytReady = false;
  let currentTrack = 0;
  let isPlaying = false;
  let pendingPlay = true;

  const lightbox = document.getElementById("photo-lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxClose = document.getElementById("lightbox-close");
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");
  const lightboxMeta = document.getElementById("lightbox-meta");

  const allFlatPhotos = [];
  if (Array.isArray(CFG.photoMonths)) {
    CFG.photoMonths.forEach((group) => {
      (group.items || []).forEach((item) => {
        allFlatPhotos.push({ ...item, monthLabel: `${group.month} ${group.year}` });
      });
    });
  }
  let lightboxIndex = 0;

  function showLightboxAt(idx) {
    if (!allFlatPhotos.length) return;
    lightboxIndex = (idx + allFlatPhotos.length) % allFlatPhotos.length;
    const item = allFlatPhotos[lightboxIndex];
    lightboxImg.src = item.src;
    lightboxImg.alt = item.alt || item.monthLabel;
    if (lightboxMeta) lightboxMeta.textContent = `${lightboxIndex + 1} / ${allFlatPhotos.length}`;
    if (!lightbox.open) {
      if (typeof lightbox.showModal === "function") lightbox.showModal();
      else lightbox.setAttribute("open", "");
    }
  }

  if (lightboxClose && lightbox) {
    lightboxClose.addEventListener("click", () => lightbox.close());
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) lightbox.close();
    });
    if (lightboxPrev) lightboxPrev.addEventListener("click", () => showLightboxAt(lightboxIndex - 1));
    if (lightboxNext) lightboxNext.addEventListener("click", () => showLightboxAt(lightboxIndex + 1));
    window.addEventListener("keydown", (e) => {
      if (!lightbox.open) return;
      if (e.key === "ArrowLeft") showLightboxAt(lightboxIndex - 1);
      else if (e.key === "ArrowRight") showLightboxAt(lightboxIndex + 1);
    });
  }

  function mountUnlockedExperience() {
    document.body.classList.remove("is-locked");
    unlockedRoot.hidden = false;
    scrollProgressEl.hidden = false;
    currentTrack = 0;
    isPlaying = false;
    pendingPlay = true;

    const hasPhotos = allFlatPhotos.length > 0;

    unlockedRoot.innerHTML = `
      <button id="autoplay-toast" type="button" class="autoplay-toast" hidden>
        <span>اضغطي هنا لتشغيل "${CFG.songs[0].title}"</span>
      </button>

      <main class="experience-shell" id="experience-shell">
        <header class="site-header">
          <div class="header-inner">
            <span class="brand-mark" dir="ltr"><span>A</span><span class="brand-dot">·</span><span>N</span></span>
            <nav class="header-nav" aria-label="أقسام الصفحة">
              <a href="#letter-section">الرسالة</a>
              ${hasPhotos ? '<a href="#photos-section">الصور</a>' : ""}
              <a href="#story-section">حكايتنا</a>
              <a href="#proud-section">فخور بيكي</a>
              <a href="#music-section">الأغاني</a>
              <a href="#wish-section">أمنيتك</a>
            </nav>
            <button id="sfx-toggle-btn" type="button" class="sfx-toggle-btn" aria-pressed="true">صوت الألعاب النارية: شغال</button>
          </div>
        </header>

        <!-- 1. CINEMATIC HERO (Zero eyebrow — headline carries full weight!) -->
        <section class="hero-section">
          <div class="container hero-grid">
            <div data-parallax="-0.14">
              <h1 class="hero-title">
                <span>${CFG.hero.headlineBefore}</span>
                <em class="gold-italic">${CFG.hero.headlineAccent}</em>
              </h1>
              <p class="hero-subtext">${CFG.hero.subtext}</p>
              <div class="hero-actions">
                <a href="#letter-section" class="btn-gold">اقري رسالتي ليكي</a>
                <button id="hero-music-btn" type="button" class="btn-outline">اسمعي الأغاني</button>
                <button id="hero-fireworks-btn" type="button" class="btn-subtle">ألعاب نارية</button>
              </div>
            </div>

            <div class="hero-crest-wrap" data-parallax="0.16">
              <aside id="hero-tilt-card" class="hero-crest-card" aria-label="بداية سنة 2027">
                <span class="mono-tag" dir="ltr">01 · 01 · 2027</span>
                <span class="crest-year" dir="ltr">2027</span>
                <span class="crest-line" aria-hidden="true"></span>
                <p class="crest-caption">كل سنة وانتي أجمل ما في حياتي يا نغم</p>
                <span class="mono-tag" dir="ltr">24 · 09 · 2026 &nbsp;→&nbsp; 2027</span>
              </aside>
            </div>
          </div>
        </section>

        <!-- 2. PURE ARABIC LETTER SHEET + EGYPTIAN NOTE AT TOP -->
        <section id="letter-section" class="letter-section reveal">
          <div class="container">
            <article class="letter-sheet" data-parallax="-0.06" aria-label="رسالة رأس السنة من أحمد لنغم">
              <div class="sheet-head">
                <span class="mono-tag" dir="ltr">01 / 01 / 2027</span>
                <span class="ar-tag">${CFG.letter.dateLabel}</span>
              </div>
              <p class="letter-fusha-note">${CFG.letter.arabicStyleNote}</p>
              <h2 class="letter-salutation">${CFG.letter.salutation}</h2>
              <div class="letter-body" id="letter-body-host"></div>
              <footer class="letter-signoff">
                <div class="signoff-stack">
                  <span class="signoff-closing">${CFG.letter.closing}</span>
                  <span class="signoff-name">${CFG.letter.signature}</span>
                </div>
                <div class="gold-medallion" dir="ltr" aria-hidden="true">A·N</div>
              </footer>
            </article>
          </div>
        </section>

        <!-- 3. MONTHLY PARALLAX PHOTOS GALLERY (Oct · Nov · Dec 2026) -->
        <section id="photos-section" class="section-block reveal" ${hasPhotos ? "" : "hidden"}>
          <div class="container">
            <div class="months-gallery" id="photos-host"></div>
          </div>
        </section>

        <!-- 4. OUR 2026 -> 2027 STORY TIMELINE -->
        <section id="story-section" class="section-block reveal">
          <div class="container">
            <div class="section-heading">
              <h2 class="section-title">إزاي 2026 بقت أحلى سنة بوجودك.</h2>
              <p class="section-lead">أربع محطات عمرهم ما هيتنسوا.</p>
            </div>
            <div class="timeline-track" id="timeline-host"></div>
          </div>
        </section>

        <!-- 5. INTERACTIVE CELESTIAL CONSTELLATION ("فخور بيكي") -->
        <section id="proud-section" class="section-block reveal">
          <div class="container">
            <div class="section-heading">
              <h2 class="section-title">6 نجوم مخلياني فخور بيكي أوي.</h2>
              <p class="section-lead">دوسي على أي نجمة في السما عشان تنور وتقريها.</p>
            </div>
            <div class="constellation-layout">
              <div id="constellation-stage" class="constellation-stage">
                <svg id="constellation-svg" class="constellation-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg>
              </div>
              <aside class="constellation-spotlight" aria-live="polite">
                <div>
                  <div class="spotlight-progress">
                    <span id="star-counter" class="mono-tag" dir="ltr">1 / 6</span>
                    <span id="star-lit-status" class="ar-tag">اختاري نجمة</span>
                  </div>
                  <h3 id="spotlight-title" class="spotlight-title">${CFG.proudReasons[0].title}</h3>
                  <p id="spotlight-text" class="spotlight-text">${CFG.proudReasons[0].text}</p>
                </div>
                <div class="spotlight-nav">
                  <button id="star-next-btn" type="button" class="btn-subtle">النجمة اللي بعدها</button>
                  <button id="star-all-btn" type="button" class="btn-subtle">نوّريهم كلهم</button>
                </div>
              </aside>
            </div>
          </div>
        </section>

        <!-- 6. THREE SONGS SOUNDTRACK -->
        <section id="music-section" class="section-block reveal">
          <div class="container">
            <div class="music-shell">
              <div class="music-left">
                <div>
                  <h2 class="section-title">3 أغاني لأول ليلة في 2027.</h2>
                  <p class="section-lead">اختاري أي أغنية وهتشتغل على طول.</p>
                </div>
                <div class="track-list" id="track-list-host" role="list"></div>
                <div class="music-controls-row" dir="ltr">
                  <button id="m-prev" type="button" class="ctrl-circle" aria-label="الأغنية السابقة">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 6h2v12H6zm3.5 6 8.5 6V6z"></path></svg>
                  </button>
                  <button id="m-toggle" type="button" class="ctrl-circle ctrl-circle-gold" aria-label="تشغيل أو إيقاف">
                    <svg id="m-play-svg" width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>
                    <svg id="m-pause-svg" width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" hidden><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>
                  </button>
                  <button id="m-next" type="button" class="ctrl-circle" aria-label="الأغنية التالية">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16 6h2v12h-2zM6 18l8.5-6L6 6z"></path></svg>
                  </button>
                  <a id="m-yt-link" class="yt-out-link" dir="rtl" href="https://www.youtube.com/watch?v=${CFG.songs[0].youtubeId}" target="_blank" rel="noopener noreferrer">افتحيها على يوتيوب ↗</a>
                </div>
                <p id="m-status" class="player-status" role="status" aria-live="polite"></p>
              </div>
              <div class="yt-stage">
                <div id="yt-player-host"></div>
              </div>
            </div>
          </div>
        </section>

        <!-- 7. SKY LANTERN WISH LAUNCHER -->
        <section id="wish-section" class="section-block reveal">
          <div class="container">
            <div class="wish-box">
              <h2 class="section-title">اكتبي أمنية ليكي في 2027.</h2>
              <p class="section-lead">ابعتيها في السما.. وأنا بدعي ربنا يحققهالك كلها.</p>
              <div class="wish-presets" id="wish-presets-host"></div>
              <form id="wish-form" class="wish-form">
                <label class="sr-only" for="wish-input" style="position:absolute;width:1px;height:1px;overflow:hidden;">أمنيتك لـ 2027</label>
                <input id="wish-input" class="wish-input" type="text" maxlength="120" placeholder="اكتبي أمنيتك هنا يا نغم..." />
                <button type="submit" class="btn-gold">أطلقيها في السما</button>
              </form>
              <p id="wish-sent-msg" class="wish-sent-msg" role="status" aria-live="polite"></p>
            </div>
          </div>
        </section>

        <!-- FOOTER -->
        <footer class="site-footer">
          <div class="container footer-inner">
            <p class="mono-tag" dir="ltr">24 · 09 · 2026 &nbsp;—&nbsp; 01 · 01 · 2027 &nbsp;—&nbsp; ∞</p>
            <p class="footer-dedication">كل سنة وانتي أغلى ما في حياتي يا نغم — أحمد.</p>
            <div class="footer-actions">
              <button id="footer-fireworks-btn" type="button" class="btn-subtle">ألعاب نارية تاني</button>
              <button id="footer-pdf-btn" type="button" class="btn-subtle">احفظي الرسالة كـ PDF</button>
            </div>
          </div>
        </footer>
      </main>

      <!-- Floating Mini Music Bar -->
      <div id="mini-bar" class="mini-bar" aria-label="التحكم السريع في الأغاني">
        <button id="mini-toggle" type="button" class="mini-dot" aria-label="تشغيل أو إيقاف">
          <svg id="mini-play-svg" width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>
          <svg id="mini-pause-svg" width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" hidden><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>
        </button>
        <a href="#music-section" class="mini-info">
          <span id="mini-title" class="mini-title">${CFG.songs[0].title}</span>
          <span id="mini-artist" class="mini-artist">${CFG.songs[0].artist}</span>
        </a>
        <button id="mini-next" type="button" class="mini-next" aria-label="الأغنية التالية">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16 6h2v12h-2zM6 18l8.5-6L6 6z"></path></svg>
        </button>
      </div>
    `;

    hydrateUnlockedContent();

    requestAnimationFrame(() => {
      const shell = document.getElementById("experience-shell");
      if (shell) shell.classList.add("is-visible");
      parallaxEls = Array.from(document.querySelectorAll("[data-parallax]"));
      updateParallaxOnScroll();
    });

    if (!prefersReducedMotion) {
      let rounds = 0;
      fireworksAutoTimer = setInterval(() => {
        rounds++;
        if (rounds > 4) {
          clearInterval(fireworksAutoTimer);
          fireworksAutoTimer = null;
          return;
        }
        launchFirework();
      }, 2400);
    }
  }

  function hydrateUnlockedContent() {
    // 3D Interactive Pointer Tilt on Hero Crest Card
    const tiltCard = document.getElementById("hero-tilt-card");
    if (tiltCard && !prefersReducedMotion) {
      tiltCard.addEventListener("pointermove", (e) => {
        const r = tiltCard.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        const rx = (0.5 - py) * 14;
        const ry = (px - 0.5) * 16;
        tiltCard.style.transform = `rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg)`;
        tiltCard.style.setProperty("--mx", `${(px * 100).toFixed(0)}%`);
        tiltCard.style.setProperty("--my", `${(py * 100).toFixed(0)}%`);
      });
      tiltCard.addEventListener("pointerleave", () => {
        tiltCard.style.transform = "rotateX(0deg) rotateY(0deg)";
      });
    }

    // SFX Toggle
    const sfxBtn = document.getElementById("sfx-toggle-btn");
    sfxBtn.addEventListener("click", () => {
      sfxEnabled = !sfxEnabled;
      sfxBtn.setAttribute("aria-pressed", String(sfxEnabled));
      sfxBtn.textContent = sfxEnabled ? "صوت الألعاب النارية: شغال" : "صوت الألعاب النارية: مكتوم";
      if (!sfxEnabled) stopFireworksSound();
    });

    // Letter paragraphs
    const letterHost = document.getElementById("letter-body-host");
    CFG.letter.paragraphs.forEach((txt) => {
      const p = document.createElement("p");
      p.textContent = txt;
      letterHost.appendChild(p);
    });

    // Monthly Parallax Photos Gallery
    if (Array.isArray(CFG.photoMonths) && allFlatPhotos.length > 0) {
      const photosHost = document.getElementById("photos-host");
      let flatCursor = 0;

      CFG.photoMonths.forEach((group) => {
        const groupEl = document.createElement("div");
        groupEl.className = "month-group";
        groupEl.innerHTML = `
          <div class="month-divider">
            <h3 class="month-heading">${group.month}</h3>
            <span class="mono-tag" dir="ltr">${group.year}</span>
            <span class="month-rule" aria-hidden="true"></span>
          </div>
        `;

        const gridEl = document.createElement("div");
        if (group.layout === "wide") gridEl.className = "month-grid-wide";
        else if (group.layout === "december-showcase") gridEl.className = "month-grid-december";
        else gridEl.className = "month-grid-pair";

        (group.items || []).forEach((photo, idxInMonth) => {
          const myIndex = flatCursor++;
          const card = document.createElement("button");
          card.type = "button";
          card.className = `gallery-photo-card${photo.featured ? " is-featured" : ""}`;
          card.setAttribute("aria-label", `عرض صورة ${group.month} ${group.year}`);
          // Layered differential parallax speed between left & right columns
          card.dataset.parallax = photo.featured ? "-0.08" : idxInMonth % 2 === 0 ? "-0.12" : "0.14";

          const frameClass =
            group.layout === "wide"
              ? "gallery-photo-frame is-wide"
              : photo.featured
                ? "gallery-photo-frame is-featured-frame"
                : "gallery-photo-frame";

          card.innerHTML = `
            <div class="${frameClass}">
              <img
                src="${photo.src}"
                alt="${photo.alt || group.month}"
                style="object-position: ${photo.position || "center center"};"
                loading="lazy"
                decoding="async"
              />
            </div>
          `;

          card.addEventListener("click", () => showLightboxAt(myIndex));
          gridEl.appendChild(card);
        });

        groupEl.appendChild(gridEl);
        photosHost.appendChild(groupEl);
      });
    }

    // Story Timeline
    const timelineHost = document.getElementById("timeline-host");
    CFG.timeline.forEach((step) => {
      const el = document.createElement("div");
      el.className = "timeline-step";
      el.innerHTML = `
        <span class="timeline-node" aria-hidden="true"></span>
        <span class="mono-tag timeline-date" dir="ltr">${step.date}</span>
        <h3 class="timeline-title">${step.title}</h3>
        <p class="timeline-body">${step.body}</p>
      `;
      timelineHost.appendChild(el);
    });

    // Interactive Celestial Constellation (6 Proud-of-You Stars)
    initConstellation();

    // Wish Launcher
    const presetsHost = document.getElementById("wish-presets-host");
    const wishInput = document.getElementById("wish-input");
    const wishSentMsg = document.getElementById("wish-sent-msg");

    CFG.presetWishes.forEach((preset) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "wish-chip";
      chip.textContent = preset;
      chip.addEventListener("click", () => {
        wishInput.value = preset;
        wishInput.focus();
      });
      presetsHost.appendChild(chip);
    });

    document.getElementById("wish-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const val = wishInput.value.trim();
      launchLantern();
      launchLantern();
      if (window.CELESTIAL_WORLD) window.CELESTIAL_WORLD.triggerBurst();
      wishInput.value = "";
      wishSentMsg.textContent = val
        ? `أمنيتك ("${val}") طلعت للسما.. وأنا بدعي ربنا يحققهالك كلها في 2027.`
        : "فانوس أمنيتك طلع للسما.. يارب 2027 تكون سنة حنينة عليكي قد طيبة قلبك.";
    });

    // Fireworks & PDF
    document.getElementById("hero-fireworks-btn").addEventListener("click", () => burstCelebration(5, true));
    document.getElementById("footer-fireworks-btn").addEventListener("click", () => burstCelebration(6, true));
    document.getElementById("footer-pdf-btn").addEventListener("click", () => window.print());

    initMusicSection();

    // Scroll Reveals & Mini-bar Auto-Dock
    const reveals = document.querySelectorAll(".reveal");
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      reveals.forEach((el) => el.classList.add("is-inview"));
    } else {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-inview");
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1 }
      );
      reveals.forEach((el) => io.observe(el));

      const musicEl = document.getElementById("music-section");
      const miniBar = document.getElementById("mini-bar");
      if (musicEl && miniBar) {
        const miniIO = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              miniBar.classList.toggle("is-docked-away", entry.isIntersecting);
            });
          },
          { threshold: 0.16 }
        );
        miniIO.observe(musicEl);
      }
    }
  }

  function initConstellation() {
    const stage = document.getElementById("constellation-stage");
    const svg = document.getElementById("constellation-svg");
    const titleEl = document.getElementById("spotlight-title");
    const textEl = document.getElementById("spotlight-text");
    const counterEl = document.getElementById("star-counter");
    const statusEl = document.getElementById("star-lit-status");

    // Organic constellation coordinates (% inside stage) — clean separation on both desktop & 390px mobile
    const coords =
      window.innerWidth < 720
        ? [
            [74, 15],
            [26, 20],
            [75, 48],
            [25, 53],
            [74, 80],
            [26, 84]
          ]
        : [
            [82, 22],
            [52, 16],
            [20, 26],
            [78, 68],
            [48, 76],
            [18, 66]
          ];
    const edges = [
      [0, 1],
      [1, 2],
      [1, 3],
      [3, 4],
      [2, 4],
      [4, 5]
    ];

    const litSet = new Set([0]);
    let selectedIdx = 0;

    // Draw SVG constellation lines
    const lineEls = edges.map(([a, b]) => {
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", String(coords[a][0]));
      line.setAttribute("y1", String(coords[a][1]));
      line.setAttribute("x2", String(coords[b][0]));
      line.setAttribute("y2", String(coords[b][1]));
      svg.appendChild(line);
      return { line, a, b };
    });

    const nodeEls = CFG.proudReasons.map((item, idx) => {
      const [x, y] = coords[idx] || [50, 50];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "star-node";
      btn.style.left = `${x}%`;
      btn.style.top = `${y}%`;
      btn.setAttribute("aria-label", item.title);
      btn.innerHTML = `
        <span class="star-orb" aria-hidden="true">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
        </span>
        <span class="star-node-label">${item.title}</span>
      `;
      btn.addEventListener("click", () => selectStar(idx, true));
      stage.appendChild(btn);
      return btn;
    });

    function selectStar(idx, spark = false) {
      selectedIdx = (idx + CFG.proudReasons.length) % CFG.proudReasons.length;
      litSet.add(selectedIdx);

      const item = CFG.proudReasons[selectedIdx];
      titleEl.textContent = item.title;
      textEl.textContent = item.text;
      counterEl.textContent = `${selectedIdx + 1} / ${CFG.proudReasons.length}`;
      statusEl.textContent =
        litSet.size === CFG.proudReasons.length
          ? "السما كلها نورت بيكي"
          : `${litSet.size} من ${CFG.proudReasons.length} نجوم منورة`;

      nodeEls.forEach((btn, i) => {
        btn.classList.toggle("is-lit", litSet.has(i));
        btn.classList.toggle("is-selected", i === selectedIdx);
      });

      lineEls.forEach(({ line, a, b }) => {
        line.classList.toggle("is-connected", litSet.has(a) && litSet.has(b));
      });

      if (spark) {
        const r = nodeEls[selectedIdx].getBoundingClientRect();
        explodeAt(r.left + r.width / 2, r.top + r.height / 2, 24);
      }
    }

    document.getElementById("star-next-btn").addEventListener("click", () => selectStar(selectedIdx + 1, true));
    document.getElementById("star-all-btn").addEventListener("click", () => {
      CFG.proudReasons.forEach((_, i) => litSet.add(i));
      selectStar(selectedIdx, true);
      burstCelebration(3, false);
    });

    selectStar(0, false);
  }

  /* =========================================================================
     7. YOUTUBE 3-SONG PLAYER (Autoplays Track 1: تسمحلي أهاديك!)
     ========================================================================= */
  function initMusicSection() {
    const trackListHost = document.getElementById("track-list-host");
    const statusEl = document.getElementById("m-status");
    const ytLink = document.getElementById("m-yt-link");
    const playSvg = document.getElementById("m-play-svg");
    const pauseSvg = document.getElementById("m-pause-svg");
    const miniPlaySvg = document.getElementById("mini-play-svg");
    const miniPauseSvg = document.getElementById("mini-pause-svg");
    const miniTitle = document.getElementById("mini-title");
    const miniArtist = document.getElementById("mini-artist");
    const autoplayToast = document.getElementById("autoplay-toast");

    function syncUI() {
      const song = CFG.songs[currentTrack];
      ytLink.href = `https://www.youtube.com/watch?v=${song.youtubeId}`;
      miniTitle.textContent = song.title;
      miniArtist.textContent = song.artist;

      playSvg.toggleAttribute("hidden", isPlaying);
      pauseSvg.toggleAttribute("hidden", !isPlaying);
      miniPlaySvg.toggleAttribute("hidden", isPlaying);
      miniPauseSvg.toggleAttribute("hidden", !isPlaying);

      if (isPlaying && autoplayToast) autoplayToast.hidden = true;

      Array.from(trackListHost.children).forEach((btn, idx) => {
        const active = idx === currentTrack;
        btn.classList.toggle("is-active", active);
        const pill = btn.querySelector(".track-pill");
        if (pill) pill.textContent = active ? (isPlaying ? "شغالة" : "مختارة") : "شغّليها";
      });
    }

    function selectTrack(idx, autoplay = true) {
      currentTrack = (idx + CFG.songs.length) % CFG.songs.length;
      const song = CFG.songs[currentTrack];
      statusEl.textContent = "";
      if (ytReady && ytPlayer && typeof ytPlayer.loadVideoById === "function") {
        if (autoplay) ytPlayer.loadVideoById(song.youtubeId);
        else ytPlayer.cueVideoById(song.youtubeId);
      } else if (autoplay) {
        pendingPlay = true;
      }
      syncUI();
    }

    function startAutoplayTrack1() {
      if (!ytReady || !ytPlayer) return;
      try {
        ytPlayer.unMute();
        ytPlayer.playVideo();
      } catch (_) {}
    }

    function togglePlay() {
      if (!ytReady || !ytPlayer) {
        pendingPlay = true;
        statusEl.textContent = "المشغّل بيحمّل.. أو دوسي افتحيها على يوتيوب ↗";
        return;
      }
      if (isPlaying) ytPlayer.pauseVideo();
      else ytPlayer.playVideo();
    }

    CFG.songs.forEach((song, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "track-btn";
      btn.setAttribute("role", "listitem");
      btn.innerHTML = `
        <span class="track-num" dir="ltr">0${idx + 1}</span>
        <span class="track-meta">
          <span class="track-name">${song.title}</span>
          <span class="track-artist">${song.artist}</span>
        </span>
        <span class="track-pill">شغّليها</span>
      `;
      btn.addEventListener("click", () => selectTrack(idx, true));
      trackListHost.appendChild(btn);
    });

    document.getElementById("m-toggle").addEventListener("click", togglePlay);
    document.getElementById("mini-toggle").addEventListener("click", togglePlay);
    document.getElementById("m-prev").addEventListener("click", () => selectTrack(currentTrack - 1, true));
    document.getElementById("m-next").addEventListener("click", () => selectTrack(currentTrack + 1, true));
    document.getElementById("mini-next").addEventListener("click", () => selectTrack(currentTrack + 1, true));
    document.getElementById("hero-music-btn").addEventListener("click", () => {
      document.getElementById("music-section").scrollIntoView({ behavior: "smooth" });
      selectTrack(currentTrack, true);
    });

    if (autoplayToast) {
      autoplayToast.addEventListener("click", () => {
        autoplayToast.hidden = true;
        startAutoplayTrack1();
      });
    }

    const gestureResumeHandler = () => {
      if (!isPlaying && ytReady && ytPlayer) startAutoplayTrack1();
      window.removeEventListener("pointerdown", gestureResumeHandler);
    };
    window.addEventListener("pointerdown", gestureResumeHandler, { passive: true });

    syncUI();

    const mountPlayer = () => {
      ytReady = false;
      ytPlayer = new window.YT.Player("yt-player-host", {
        videoId: CFG.songs[0].youtubeId,
        playerVars: { autoplay: 1, rel: 0, modestbranding: 1, playsinline: 1 },
        events: {
          onReady: () => {
            ytReady = true;
            if (pendingPlay) {
              pendingPlay = false;
              startAutoplayTrack1();
              setTimeout(() => {
                if (!isPlaying && isUnlocked && autoplayToast) autoplayToast.hidden = false;
              }, 1600);
            }
          },
          onStateChange: (ev) => {
            const S = window.YT.PlayerState;
            if (ev.data === S.PLAYING) {
              isPlaying = true;
              statusEl.textContent = "";
              if (autoplayToast) autoplayToast.hidden = true;
            } else if (ev.data === S.PAUSED) {
              isPlaying = false;
            } else if (ev.data === S.ENDED) {
              isPlaying = false;
              selectTrack(currentTrack + 1, true);
            }
            syncUI();
          },
          onError: () => {
            isPlaying = false;
            statusEl.textContent = "ملاحظة: الأغنية دي مش شغالة جوه المتصفح هنا — دوسي افتحيها على يوتيوب ↗.";
            syncUI();
          }
        }
      });
    };

    if (ytApiLoaded && window.YT && window.YT.Player) {
      mountPlayer();
    } else {
      onYtApiReadyCallback = mountPlayer;
    }
  }
})();
