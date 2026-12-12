(() => {
  "use strict";

  const CFG = window.LOVE_LETTER_CONFIG;
  if (!CFG) return;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* =========================================================================
     1. AMBIENT STARLIGHT + WAX SEAL SPARKLE CANVAS
     ========================================================================= */
  const canvas = document.getElementById("sky-canvas");
  const ctx = canvas.getContext("2d");
  let stars = [];
  let sparkles = [];

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(85, Math.floor((window.innerWidth * window.innerHeight) / 16000));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 1.45 + 0.35,
      baseAlpha: Math.random() * 0.45 + 0.12,
      phase: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.008 + 0.003,
      rose: Math.random() < 0.28
    }));
  }

  function spawnSparkles(x, y, amount = 34) {
    if (prefersReducedMotion) return;
    for (let i = 0; i < amount; i++) {
      const angle = (Math.PI * 2 * i) / amount + (Math.random() - 0.5) * 0.35;
      const velocity = 1.6 + Math.random() * 4.4;
      sparkles.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - 0.8,
        life: 1,
        decay: 0.014 + Math.random() * 0.014,
        size: 1.5 + Math.random() * 2.6,
        color: Math.random() < 0.55 ? "#f497aa" : "#fbe6c6"
      });
    }
  }

  function renderSky() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (const s of stars) {
      s.phase += s.speed;
      const alpha = s.baseAlpha + Math.sin(s.phase) * 0.16;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = s.rose
        ? `rgba(232, 118, 144, ${Math.max(0.05, alpha)})`
        : `rgba(248, 238, 241, ${Math.max(0.05, alpha)})`;
      ctx.fill();
    }

    for (let i = sparkles.length - 1; i >= 0; i--) {
      const p = sparkles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.045;
      p.vx *= 0.985;
      p.life -= p.decay;

      if (p.life <= 0) {
        sparkles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (!prefersReducedMotion) {
      requestAnimationFrame(renderSky);
    }
  }

  resizeCanvas();
  renderSky();
  window.addEventListener("resize", resizeCanvas, { passive: true });

  /* =========================================================================
     2. POPULATE CONTENT FROM CONFIG
     ========================================================================= */
  document.getElementById("hero-headline-main").textContent = CFG.heroHeadline;
  document.getElementById("hero-headline-italic").textContent = CFG.heroHeadlineItalic;
  document.getElementById("hero-subtext").textContent = CFG.heroSubtext;

  document.getElementById("letter-date").textContent = CFG.letter.dateLine;
  document.getElementById("letter-salutation").textContent = CFG.letter.salutation;
  document.getElementById("letter-closing").textContent = CFG.letter.closing;
  document.getElementById("letter-signature").textContent = CFG.letter.signature;

  const letterBodyEl = document.getElementById("letter-body");
  CFG.letter.paragraphs.forEach((text) => {
    const p = document.createElement("p");
    p.textContent = text;
    letterBodyEl.appendChild(p);
  });

  /* =========================================================================
     3. LIVE COUNTER SINCE 24/09/2026
     ========================================================================= */
  const startDateMs = new Date(CFG.firstContactISO).getTime();
  const daysEl = document.getElementById("cnt-days");
  const hoursEl = document.getElementById("cnt-hours");
  const minsEl = document.getElementById("cnt-mins");
  const secsEl = document.getElementById("cnt-secs");

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function updateCounter() {
    const diffMs = Math.max(0, Date.now() - startDateMs);
    const totalSecs = Math.floor(diffMs / 1000);
    const days = Math.floor(totalSecs / 86400);
    const hours = Math.floor((totalSecs % 86400) / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;

    daysEl.textContent = String(days);
    hoursEl.textContent = pad2(hours);
    minsEl.textContent = pad2(mins);
    secsEl.textContent = pad2(secs);
  }

  updateCounter();
  setInterval(updateCounter, 1000);

  /* =========================================================================
     4. PHOTO POLAROID SPREAD + NATIVE <dialog> LIGHTBOX
     ========================================================================= */
  const photoSpreadEl = document.getElementById("photo-spread");
  const lightbox = document.getElementById("photo-lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxClose = document.getElementById("lightbox-close");

  CFG.photos.forEach((photo, idx) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "polaroid-card";
    card.style.setProperty("--tilt", photo.tilt || "0deg");
    card.setAttribute("aria-label", `عرض الصورة ${idx + 1}`);

    card.innerHTML = `
      <div class="polaroid-frame">
        <img src="${photo.src}" alt="${photo.alt}" loading="lazy" decoding="async" />
      </div>
    `;

    card.addEventListener("click", () => {
      lightboxImg.src = photo.src;
      lightboxImg.alt = photo.alt;
      if (typeof lightbox.showModal === "function") {
        lightbox.showModal();
      } else {
        lightbox.setAttribute("open", "");
      }
    });

    photoSpreadEl.appendChild(card);
  });

  lightboxClose.addEventListener("click", () => lightbox.close());
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) lightbox.close();
  });

  /* =========================================================================
     5. THREE-SONG YOUTUBE VINYL PLAYER
     ========================================================================= */
  let currentTrackIndex = 0;
  let isPlaying = false;
  let ytPlayer = null;
  let ytReady = false;
  let pendingPlayOnReady = false;

  const vinylDisc = document.getElementById("vinyl-disc");
  const miniDisc = document.getElementById("mini-disc");
  const tonearm = document.getElementById("tonearm");
  const eqBars = document.getElementById("eq-bars");
  const activeTitleEl = document.getElementById("active-track-title");
  const activeArtistEl = document.getElementById("active-track-artist");
  const activeNoteEl = document.getElementById("active-track-note");
  const playIcon = document.getElementById("play-icon");
  const pauseIcon = document.getElementById("pause-icon");
  const ytExternalLink = document.getElementById("yt-external-link");
  const statusMsgEl = document.getElementById("player-status-msg");
  const trackListEl = document.getElementById("track-list");
  const miniTitleEl = document.getElementById("mini-title");
  const miniArtistEl = document.getElementById("mini-artist");

  function syncPlayerUI() {
    const song = CFG.songs[currentTrackIndex];
    activeTitleEl.textContent = song.title;
    activeArtistEl.textContent = song.artist;
    activeNoteEl.textContent = song.note ? `"${song.note}"` : "";
    activeNoteEl.hidden = !song.note;
    ytExternalLink.href = `https://www.youtube.com/watch?v=${song.youtubeId}`;

    miniTitleEl.textContent = song.title;
    miniArtistEl.textContent = song.artist;

    vinylDisc.classList.toggle("is-spinning", isPlaying);
    miniDisc.classList.toggle("is-spinning", isPlaying);
    tonearm.classList.toggle("is-playing", isPlaying);
    eqBars.classList.toggle("is-playing", isPlaying);

    playIcon.toggleAttribute("hidden", isPlaying);
    pauseIcon.toggleAttribute("hidden", !isPlaying);

    Array.from(trackListEl.children).forEach((btn, idx) => {
      const active = idx === currentTrackIndex;
      btn.classList.toggle("is-active", active);
      const pill = btn.querySelector(".track-state-pill");
      if (pill) {
        pill.textContent = active ? (isPlaying ? "شغالة" : "مختارة") : "شغّليها";
      }
    });
  }

  function renderTrackList() {
    trackListEl.innerHTML = "";
    CFG.songs.forEach((song, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "track-item";
      btn.setAttribute("role", "listitem");

      btn.innerHTML = `
        <span class="track-num" dir="ltr">0${idx + 1}</span>
        <span class="track-titles">
          <span class="track-name">${song.title}</span>
          <span class="track-artist">${song.artist}</span>
        </span>
        <span class="track-state-pill">شغّليها</span>
      `;

      btn.addEventListener("click", () => selectTrack(idx, true));
      trackListEl.appendChild(btn);
    });
    syncPlayerUI();
  }

  function selectTrack(index, autoplay = true) {
    currentTrackIndex = (index + CFG.songs.length) % CFG.songs.length;
    const song = CFG.songs[currentTrackIndex];
    statusMsgEl.textContent = "";

    if (ytReady && ytPlayer && typeof ytPlayer.loadVideoById === "function") {
      if (autoplay) {
        ytPlayer.loadVideoById(song.youtubeId);
      } else {
        ytPlayer.cueVideoById(song.youtubeId);
      }
    } else if (autoplay) {
      pendingPlayOnReady = true;
    }

    syncPlayerUI();
  }

  function togglePlay() {
    if (!ytReady || !ytPlayer) {
      pendingPlayOnReady = true;
      statusMsgEl.textContent = "المشغّل بيحمّل.. أو دوسي افتحيها على يوتيوب ↗";
      return;
    }
    if (isPlaying) {
      ytPlayer.pauseVideo();
    } else {
      ytPlayer.playVideo();
    }
  }

  document.getElementById("play-pause-btn").addEventListener("click", togglePlay);
  document.getElementById("mini-play-btn").addEventListener("click", togglePlay);
  document.getElementById("prev-track-btn").addEventListener("click", () => selectTrack(currentTrackIndex - 1, true));
  document.getElementById("next-track-btn").addEventListener("click", () => selectTrack(currentTrackIndex + 1, true));
  document.getElementById("mini-next-btn").addEventListener("click", () => selectTrack(currentTrackIndex + 1, true));
  document.getElementById("hero-play-btn").addEventListener("click", () => {
    document.getElementById("soundtrack-section").scrollIntoView({ behavior: "smooth" });
    selectTrack(currentTrackIndex, true);
  });

  renderTrackList();

  function initYouTubeAPI() {
    if (window.location.protocol === "file:") {
      statusMsgEl.textContent =
        "ملاحظة: تشغيل يوتيوب جوه الصفحة بيشتغل أحسن على رابط أونلاين أو localhost — أو دوسي افتحيها على يوتيوب ↗.";
    }

    window.onYouTubeIframeAPIReady = () => {
      ytPlayer = new window.YT.Player("yt-player-host", {
        videoId: CFG.songs[0].youtubeId,
        playerVars: {
          rel: 0,
          modestbranding: 1,
          playsinline: 1
        },
        events: {
          onReady: () => {
            ytReady = true;
            if (pendingPlayOnReady) {
              pendingPlayOnReady = false;
              ytPlayer.playVideo();
            }
          },
          onStateChange: (event) => {
            const YTState = window.YT.PlayerState;
            if (event.data === YTState.PLAYING) {
              isPlaying = true;
              statusMsgEl.textContent = "";
            } else if (event.data === YTState.PAUSED) {
              isPlaying = false;
            } else if (event.data === YTState.ENDED) {
              isPlaying = false;
              selectTrack(currentTrackIndex + 1, true);
            }
            syncPlayerUI();
          },
          onError: () => {
            isPlaying = false;
            statusMsgEl.textContent =
              "الأغنية دي مش مسموح تشغيلها جوه المتصفح هنا — دوسي افتحيها على يوتيوب ↗.";
            syncPlayerUI();
          }
        }
      });
    };

    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    tag.async = true;
    document.head.appendChild(tag);
  }

  initYouTubeAPI();

  /* =========================================================================
     6. TWELVE INTERACTIVE NOTES FOR 12/12
     ========================================================================= */
  const twelveGridEl = document.getElementById("twelve-grid");
  const openedCountEl = document.getElementById("opened-count");
  const revealAllBtn = document.getElementById("reveal-all-btn");
  const secretPsEl = document.getElementById("secret-ps");
  const secretPsTextEl = document.getElementById("secret-ps-text");
  secretPsTextEl.textContent = CFG.secretPS;

  const openedSet = new Set();

  function updateTwelveProgress() {
    openedCountEl.textContent = `${openedSet.size} / ${CFG.twelveNotes.length} اتفتحوا`;
    if (openedSet.size === CFG.twelveNotes.length && secretPsEl.hidden) {
      secretPsEl.hidden = false;
      spawnSparkles(window.innerWidth / 2, window.innerHeight * 0.65, 42);
      revealAllBtn.textContent = "كلهم اتفتحوا";
      revealAllBtn.disabled = true;
    }
  }

  function openNoteCard(card, idx, noteText, emitBurst = true) {
    if (openedSet.has(idx)) return;
    openedSet.add(idx);
    card.classList.add("is-opened");
    card.setAttribute("aria-expanded", "true");
    card.innerHTML = `
      <div class="note-top">
        <span class="note-index" dir="ltr">${pad2(idx + 1)}</span>
        <span class="note-lock">اتفتحت</span>
      </div>
      <p class="note-content">${noteText}</p>
    `;

    if (emitBurst) {
      const rect = card.getBoundingClientRect();
      spawnSparkles(rect.left + rect.width / 2, rect.top + rect.height / 2, 14);
    }
    updateTwelveProgress();
  }

  CFG.twelveNotes.forEach((noteText, idx) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "note-card";
    card.setAttribute("aria-expanded", "false");
    card.innerHTML = `
      <div class="note-top">
        <span class="note-index" dir="ltr">${pad2(idx + 1)}</span>
        <span class="note-lock">مقفولة</span>
      </div>
      <span class="note-sealed-label">دوسي عشان تفتحيها</span>
    `;

    card.addEventListener("click", () => openNoteCard(card, idx, noteText, true));
    twelveGridEl.appendChild(card);
  });

  revealAllBtn.addEventListener("click", () => {
    Array.from(twelveGridEl.children).forEach((card, idx) => {
      openNoteCard(card, idx, CFG.twelveNotes[idx], false);
    });
  });

  /* =========================================================================
     7. ENVELOPE OPENING CHOREOGRAPHY & REPLAY
     ========================================================================= */
  const envelopeStage = document.getElementById("envelope-stage");
  const envelopeEl = document.getElementById("envelope");
  const waxSealBtn = document.getElementById("wax-seal");
  const openBtn = document.getElementById("open-btn");
  const experienceEl = document.getElementById("letter-experience");
  const miniPlayerEl = document.getElementById("mini-player");

  let isOpened = false;

  function openEnvelope() {
    if (isOpened) return;
    isOpened = true;

    const sealRect = waxSealBtn.getBoundingClientRect();
    spawnSparkles(sealRect.left + sealRect.width / 2, sealRect.top + sealRect.height / 2, 46);

    envelopeEl.classList.add("is-opening");

    if (ytReady && ytPlayer && typeof ytPlayer.playVideo === "function") {
      try {
        ytPlayer.playVideo();
      } catch (_) {
        // Ignore if browser restricts autoplay
      }
    } else {
      pendingPlayOnReady = true;
    }

    const revealDelay = prefersReducedMotion ? 100 : 1200;

    setTimeout(() => {
      envelopeStage.classList.add("is-leaving");
      experienceEl.hidden = false;
      miniPlayerEl.hidden = false;
      document.body.classList.remove("is-sealed");

      requestAnimationFrame(() => {
        experienceEl.classList.add("is-visible");
        observeReveals();
      });

      setTimeout(() => {
        envelopeStage.classList.add("is-gone");
      }, prefersReducedMotion ? 100 : 850);
    }, revealDelay);
  }

  function replayEnvelope() {
    isOpened = false;
    window.scrollTo({ top: 0, behavior: "instant" });
    document.body.classList.add("is-sealed");
    envelopeEl.classList.remove("is-opening");
    envelopeStage.classList.remove("is-gone", "is-leaving");
    experienceEl.classList.remove("is-visible");
    experienceEl.hidden = true;
    miniPlayerEl.hidden = true;
  }

  envelopeEl.addEventListener("click", openEnvelope);
  waxSealBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    openEnvelope();
  });
  openBtn.addEventListener("click", openEnvelope);
  document.getElementById("replay-envelope-btn").addEventListener("click", replayEnvelope);
  document.getElementById("print-letter-btn").addEventListener("click", () => {
    window.print();
  });

  /* =========================================================================
     8. SCROLL REVEAL & MINI-PLAYER AUTO-DOCK
     ========================================================================= */
  let observersInitialized = false;

  function observeReveals() {
    if (observersInitialized) return;
    observersInitialized = true;

    const items = document.querySelectorAll(".reveal");
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-inview"));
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
        { threshold: 0.14 }
      );
      items.forEach((el) => io.observe(el));
    }

    const soundtrackEl = document.getElementById("soundtrack-section");
    if (soundtrackEl && "IntersectionObserver" in window) {
      const miniIO = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            miniPlayerEl.classList.toggle("is-docked-away", entry.isIntersecting);
          });
        },
        { threshold: 0.18 }
      );
      miniIO.observe(soundtrackEl);
    }
  }
})();
